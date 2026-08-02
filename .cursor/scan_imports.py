"""扫描 backup 首页与当前首页的 import 路径，并校验本地模块是否还在。"""
import os
import re
import sys


def extract_imports(text: str):
    results = set()
    for m in re.finditer(r"from\s+[`'\"]+([^`'\"]+)[`'\"]+", text):
        results.add(m.group(1))
    for m in re.finditer(r"\bimport\s+[`'\"]+([^`'\"]+)[`'\"]+", text):
        results.add(m.group(1))
    return sorted(results)


def resolve_path(imp: str, project_root: str):
    if not imp.startswith("@/"):
        return ("NPM_OR_REL", imp)
    rel = imp[2:].replace("/", os.sep)
    abs_path = os.path.join(project_root, "src", rel)
    candidates = [abs_path + ext for ext in (".tsx", ".ts", ".jsx", ".js")]
    candidates += [
        os.path.join(abs_path, "index" + ext) for ext in ("", ".tsx", ".ts", ".jsx", ".js")
    ]
    for c in candidates:
        if os.path.exists(c):
            return ("OK", c)
    return ("MISSING", abs_path)


def main():
    root = "d:/project/AiToys/AiToysApp"
    backup_path = os.path.join(root, "src/app/(tabs)/index.tsx.backup")
    tiny_path = os.path.join(root, "src/app/index.tsx")

    backup = open(backup_path, "r", encoding="utf-8").read()
    tiny = open(tiny_path, "r", encoding="utf-8").read()

    print("===== BACKUP 版首页所有 import =====")
    bi = extract_imports(backup)
    print(f"共 {len(bi)} 条\n")

    ok_n = miss_n = npm_n = 0
    for imp in bi:
        if imp.startswith("@/"):
            status, target = resolve_path(imp, root)
            if status == "OK":
                ok_n += 1
                rel = os.path.relpath(target, root)
                print(f"  OK     {imp}  ->  {rel}")
            else:
                miss_n += 1
                print(f"  ??     {imp}  (尝试: {target}*)")
        elif imp and (imp[0].isalpha() or imp[0] == "@"):
            npm_n += 1
            print(f"  NPM    {imp}")
        else:
            print(f"  ??     {imp}")

    print(f"\n汇总: OK {ok_n}, MISSING {miss_n}, NPM {npm_n}\n")

    print("===== 当前 719 字节版首页所有 import =====")
    for imp in extract_imports(tiny):
        print(f"  {imp}")

    print()
    print("===== 两个版本 import 差集 (备份有, 当前无) =====")
    bi_set = set(bi)
    ti_set = set(extract_imports(tiny))
    only_backup = sorted(bi_set - ti_set)
    print(f"共 {len(only_backup)} 个")
    for imp in only_backup:
        print(f"  +{imp}")


if __name__ == "__main__":
    main()
