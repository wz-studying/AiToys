
const IS_CHINESE_REGEX = /[\u4e00-\u9fff]/;

function getAvatarChar(name: string): string {
  if (!name) return '?';
  return name[0] ?? '?';
}

export function getAvatarInitial(name?: string | null): string {
  if (!name) return '?';
  return getAvatarChar(name);
}
