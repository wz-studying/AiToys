
import { useCallback, useEffect, useRef, useState } from 'react';

interface Options {
  /** 默认 10000 */
  timeoutMs?: number;
  /** 超时回调 */
  onTimeout?: () => void;
  /** 错误回调 */
  onError?: (e: unknown) => void;
}

export function useAsyncAction(options: Options = {}) {
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const optsRef = useRef(options);
  optsRef.current = options;

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // 卸载时清理
  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  const run = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T | null> => {
      clearTimer();
      setLoading(true);
      const ms = optsRef.current.timeoutMs ?? 10000;
      timerRef.current = setTimeout(() => {
        optsRef.current.onTimeout?.();
      }, ms);

      try {
        const res = await fn();
        return res;
      } catch (e) {
        optsRef.current.onError?.(e);
        console.error('[useAsyncAction] error', e);
        return null;
      } finally {
        clearTimer();
        setLoading(false);
      }
    },
    [clearTimer],
  );

  return { run, loading };
}