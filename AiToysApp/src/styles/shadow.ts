type ShadowInput = {
  x?: number;
  y?: number;
  blur?: number;
  color: string;
  opacity?: number;
  inset?: boolean;
};

// 把 shadow* 四件套合成 boxShadow 字符串
export function boxShadowOf({ x = 0, y = 0, blur = 0, color, opacity, inset = false }: ShadowInput): string {
  const prefix = inset ? 'inset ' : '';
  return `${prefix}${x}px ${y}px ${blur}px ${withOpacity(color, opacity)}`;
}

// 仅对 hex 与 rgba 做透明度处理，其余颜色原样返回
function withOpacity(color: string, opacity?: number): string {
  if (opacity == null || opacity === 1) return color;
  const hex = color.match(/^#([0-9a-fA-F]{3,8})$/);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split('').map((c) => c + c).join('') : hex[1];
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  }
  const rgba = color.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) {
    const parts = rgba[1].split(',').map((s) => s.trim());
    return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${opacity})`;
  }
  return color;
}
