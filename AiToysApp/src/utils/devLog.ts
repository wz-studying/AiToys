/**
 * 开发期日志：生产构建下不输出，避免调试信息进入发布包。
 */
export function devLog(...args: unknown[]): void {
  if (__DEV__) {
    console.log(...args);
  }
}
