/**
 * 会话重置广播。
 * 各 store 注册自己的清理逻辑，登录态变化时统一触发，避免 store 之间互相 require。
 */

type ResetHandler = () => void;

const handlers = new Set<ResetHandler>();

/** 注册一个重置回调，返回注销函数。 */
export function onSessionReset(handler: ResetHandler): () => void {
  handlers.add(handler);
  return () => handlers.delete(handler);
}

/** 触发所有已注册的会话重置回调。 */
export function emitSessionReset(): void {
  handlers.forEach((handler) => {
    try {
      handler();
    } catch (e) {
      console.warn('[sessionReset] handler failed:', e);
    }
  });
}
