#!/usr/bin/env bash
# ============================================================================
# audit-handlers.sh — 扫描"后端 handler 写好但未在 main.go 注册"的情况
#
# 用途：
#   防止新增 handler.go 时漏掉 main.go 注册（项目已发生过该 bug）。
#   仅扫描 + 输出报告，不修改任何代码，不替调用方做决定。
#
# 使用：
#   ./scripts/audit-handlers.sh                # 扫描 AiToysApi/
#   ./scripts/audit-handlers.sh --root <DIR>   # 自定义根目录
#   ./scripts/audit-handlers.sh --strict       # 有未注册时退出码 1（CI 用）
#   ./scripts/audit-handlers.sh --quiet        # 只输出未注册项
#
# 退出码：
#   0  没有未注册 handler
#   1  有未注册 handler（仅 --strict 模式）
# ============================================================================

set -u

# ---------- 默认参数 ----------
ROOT_DIR=""
STRICT=0
QUIET=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --root)  ROOT_DIR="$2"; shift 2 ;;
    --strict) STRICT=1; shift ;;
    --quiet)  QUIET=1; shift ;;
    -h|--help)
      sed -n '3,25p' "$0"
      exit 0 ;;
    *) echo "[audit] 未知参数: $1" >&2; exit 2 ;;
  esac
done

# ---------- 定位根目录 ----------
if [[ -z "$ROOT_DIR" ]]; then
  # 脚本所在目录的上一级就是项目根（脚本在 scripts/）
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
else
  PROJECT_ROOT="$ROOT_DIR"
fi

# 后端目录名约定：第一个 *_Api 后缀，或固定的 AiToysApi
BACKEND_DIR="$PROJECT_ROOT/AiToysApi"
if [[ ! -d "$BACKEND_DIR" ]]; then
  # 兜底：找任何 *_Api 子目录
  BACKEND_DIR=$(find "$PROJECT_ROOT" -maxdepth 2 -type d -name "*[Aa]pi" -not -path "*/node_modules/*" | head -1)
fi

if [[ ! -d "$BACKEND_DIR" ]]; then
  echo "[audit] 找不到后端目录（尝试过 $PROJECT_ROOT/AiToysApi）" >&2
  exit 2
fi

HANDLER_DIR="$BACKEND_DIR/handler"
MAIN_GO="$BACKEND_DIR/main.go"

if [[ ! -d "$HANDLER_DIR" ]]; then
  echo "[audit] handler 目录不存在: $HANDLER_DIR" >&2
  exit 2
fi
if [[ ! -f "$MAIN_GO" ]]; then
  echo "[audit] main.go 不存在: $MAIN_GO" >&2
  exit 2
fi

# ---------- 工具检测 ----------
need_tool() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "[audit] 需要工具: $1" >&2
    exit 2
  fi
}
need_tool grep
need_tool awk

# ---------- 主逻辑 ----------
if [[ $QUIET -eq 0 ]]; then
  echo "============================================================"
  echo " Handler 未注册扫描"
  echo " 后端目录: $BACKEND_DIR"
  echo " 扫描时间: $(date '+%Y-%m-%d %H:%M:%S')"
  echo "============================================================"
fi

# 1) 找出 handler/ 下所有 Handler 类型
#    匹配: type XxxHandler struct
#    注意 CRLF：用 tr 去 \r 后再 grep
TYPES_FILE=$(mktemp)
METHODS_FILE=$(mktemp)
trap "rm -f $TYPES_FILE $METHODS_FILE" EXIT

> "$TYPES_FILE"
for f in "$HANDLER_DIR"/*.go; do
  tr -d '\r' < "$f" | grep -E '^type[[:space:]]+[A-Z][A-Za-z]*Handler[[:space:]]+struct' \
    | awk '{print $2}' >> "$TYPES_FILE"
done
sort -u "$TYPES_FILE" -o "$TYPES_FILE"

if [[ ! -s "$TYPES_FILE" ]]; then
  echo "[audit] 未发现任何 *Handler 类型定义" >&2
  exit 2
fi

if [[ $QUIET -eq 0 ]]; then
  echo
  echo "[1/4] 发现 $(wc -l < "$TYPES_FILE") 个 Handler 类型"
fi

# 2) 建立 "Handler类型 → main.go 中的实例变量名" 映射
#    方法：在 main.go 里搜 "变量名 := handler.NewXxxHandler("
#    命中的左侧就是真实实例名（不等同于 XxxHandler 的简单小写）
> "$METHODS_FILE"

if [[ $QUIET -eq 0 ]]; then
  echo
  echo "[2/4] 建立 handler 类型 → 实例名映射..."
fi

# 临时文件：存 映射
MAP_FILE=$(mktemp)
trap "rm -f $TYPES_FILE $METHODS_FILE $MAP_FILE" EXIT

# 把 main.go 的 CRLF 也去了，然后取所有形如 "xxxHandler := handler.NewXxxHandler("
tr -d '\r' < "$MAIN_GO" | grep -E '^[[:space:]]*[a-zA-Z]+Handler[[:space:]]*:=.*handler\.New[A-Z][A-Za-z]*Handler' \
  | sed -E 's/^[[:space:]]*([a-zA-Z]+Handler)[[:space:]]*:=.*New([A-Z][A-Za-z]*)Handler.*/\1 \2Handler/' \
  > "$MAP_FILE"

if [[ $QUIET -eq 0 ]]; then
  echo "       $(wc -l < "$MAP_FILE") 个 handler 实例在 main.go 中创建"
fi

# 3) 对每个 Handler，提取其公开方法，并写出 完整描述 "实例名.方法名 @ 类型"
> "$METHODS_FILE"

# 性能优化：预先把每个 handler 文件去掉 CRLF + 解析方法，写到 CLEAN_DIR
# 避免 90 个方法 × 17 个文件 × tr 反复 IO
CLEAN_DIR=$(mktemp -d)
SRC_CACHE_FILE=$(mktemp)
touch "$SRC_CACHE_FILE"
trap "rm -f $TYPES_FILE $METHODS_FILE $MAP_FILE $SRC_CACHE_FILE; rm -rf $CLEAN_DIR" EXIT
for f in "$HANDLER_DIR"/*.go; do
  base=$(basename "$f")
  tr -d '\r' < "$f" > "$CLEAN_DIR/$base"
done

while IFS= read -r handler_type; do
  # 从映射里找这个类型的实例名（取最后匹配 — main.go 通常只有一个）
  instance_name=$(awk -v ht="$handler_type" '$2 == ht {print $1}' "$MAP_FILE" | tail -1)
  if [[ -z "$instance_name" ]]; then
    # 兜底：按 XxxHandler → xxxHandler 转换
    instance_name="$(echo "$handler_type" | awk '{print tolower(substr($0,1,1)) substr($0,2)}')"
  fi

  # 提取方法：用 awk 精确切分"func (h *HandlerType) MethodName(..."
  # 从所有已清理的 handler 文件里扫
  # 注意：使用 POSIX awk 兼容写法，避免依赖 gawk 的数组捕获参数
  awk -v ht="$handler_type" -v inst="$instance_name" '
    /func[[:space:]]*\([[:space:]]*h[[:space:]]*\*[[:space:]]*[A-Za-z]+\)[[:space:]]+[A-Z][A-Za-z0-9]*\(/ {
      # 检查接收者类型是否是我们要找的 ht
      # 用 index + 切片提取 *Ht
      i = index($0, "*")
      if (i == 0) next
      # 找 * 后到 ) 之间的标识符
      rest = substr($0, i + 1)
      j = index(rest, ")")
      if (j == 0) next
      recv = substr(rest, 1, j - 1)
      if (recv != ht) next
      # 现在 rest2 = " MethodName(..." (去掉 *Ht) 之后的部分
      rest2 = substr(rest, j + 1)
      # 去掉前导空白
      sub(/^[[:space:]]+/, "", rest2)
      # 取首个大写开头的标识符
      if (match(rest2, /^[A-Z][A-Za-z0-9]*/) > 0) {
        method = substr(rest2, RSTART, RLENGTH)
        print inst "." method "|" ht
      }
    }
  ' "$CLEAN_DIR"/*.go >> "$METHODS_FILE"
done < "$TYPES_FILE"

TOTAL_METHODS=$(wc -l < "$METHODS_FILE")
if [[ $QUIET -eq 0 ]]; then
  echo "[2/4] 共提取 $TOTAL_METHODS 个方法"
fi

# ---------- 性能优化：预先做 main.go + handler 文件的清理 + 索引 ----------
# 一次性把 main.go 去掉 CRLF（18 个 handler × 90 个方法 = 1620 次 tr 太慢）
MAIN_CLEAN=$(tr -d '\r' < "$MAIN_GO")

# 给每个 handler 文件做"行号 → 第一个匹配方法名"的索引（用于 src_file 定位）
# 用临时文件代替 bash 关联数组（Windows Git Bash 的 bash 3.x 不支持 declare -A）
# 注：SRC_CACHE_FILE 已在前面初始化

UNUSED_COUNT=0
if [[ $QUIET -eq 0 ]]; then
  echo
  echo "[3/4] 检查每个方法是否被 main.go 引用..."
  echo
fi

# 输出表头
if [[ $QUIET -eq 0 ]]; then
  printf "%-8s %-35s %-35s %-15s\n" "状态" "main.go 引用" "Handler 方法" "源文件"
  printf "%-8s %-35s %-35s %-15s\n" "--------" "-----------------------------------" "-----------------------------------" "---------------"
fi

while IFS='|' read -r full_ref handler_type; do
  [[ -z "$full_ref" ]] && continue

  instance_name="${full_ref%.*}"
  method_part="${full_ref#*.}"

  # 找源文件（用临时文件做缓存）
  cache_key="${handler_type}.${method_part}"
  cached_src=$(grep -F "${cache_key}|" "$SRC_CACHE_FILE" 2>/dev/null | head -1 | cut -d'|' -f2)
  if [[ -z "$cached_src" ]]; then
    src_file=""
    # 用已清理的文件（CLEAN_DIR）做查找，避免每次 tr
    for f in "$CLEAN_DIR"/*.go; do
      if grep -qE "^func[[:space:]]*\(h[[:space:]]*\*[[:space:]]*${handler_type}\)([[:space:]]|)+${method_part}\(" "$f"; then
        src_file="$(basename "$f" .go)"
        break
      fi
    done
    # 缓存（即便没找到也缓存一个 "?" 标记，避免重复扫）
    echo "${cache_key}|${src_file:-?}" >> "$SRC_CACHE_FILE"
    cached_src="$src_file"
  fi
  src_file="$cached_src"

  # 在已清理的 main.go 中查找：xxxHandler.MethodName(
  if echo "$MAIN_CLEAN" | grep -qE "${instance_name}\\.${method_part}[[:space:]]*\\("; then
    status="✓"
  elif echo "$MAIN_CLEAN" | grep -qE "${instance_name}\\.${method_part}\\b"; then
    status="✓"
  else
    status="✗ 未注册"
    UNUSED_COUNT=$((UNUSED_COUNT + 1))
  fi

  if [[ $QUIET -eq 0 || "$status" != "✓" ]]; then
    printf "%-8s %-35s %-35s %-15s\n" "$status" "$full_ref" "${handler_type}.${method_part}" "${src_file:-?}"
  fi
done < "$METHODS_FILE"

# ---------- 汇总 ----------
echo
echo "============================================================"
echo " 扫描结果汇总"
echo "============================================================"
echo " Handler 类型总数: $(wc -l < "$TYPES_FILE")"
echo " 方法总数:         $(wc -l < "$METHODS_FILE")"
echo " 未注册方法数:     $UNUSED_COUNT"
echo "============================================================"

if [[ $UNUSED_COUNT -gt 0 ]]; then
  if [[ $STRICT -eq 1 ]]; then
    echo "[audit] --strict 模式下，有未注册 handler，退出码 1" >&2
    exit 1
  fi
  if [[ $QUIET -eq 0 ]]; then
    echo
    echo "提示：上述 ✗ 标记的方法可能未在 $MAIN_GO 注册。"
    echo "      也可能通过匿名函数、service 直调等方式间接调用，"
    echo "      请人工确认后再决定（删除 / 注册 / 忽略）。"
  fi
  exit 0
else
  echo "✓ 全部方法均已在 main.go 注册"
  exit 0
fi
