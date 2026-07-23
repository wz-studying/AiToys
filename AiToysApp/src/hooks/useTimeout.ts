/**
 * useTimeout — 通用超时检测 hook
 *
 * 用法（直接使用）：
 *   const timedOut = useTimeout(loading, 10000);
 *   if (timedOut) showError('请求超时，请重试');
 *
 * 用法（withError 自动处理）：
 *   const { loading, withError, timedOut } = useLoadingTimeout();
 *   const run = async () => {
 *     setLoading(true);
 *     await withError(api.getXxx());
 *   };
 */

import { useEffect, useRef, useState, useCallback } from 'react';

export function useTimeout(active: boolean, ms = 10000): boolean {
  const [timedOut, setTimedOut] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!active) {
      setTimedOut(false);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    setTimedOut(false);
    timerRef.current = setTimeout(() => {
      setTimedOut(true);
    }, ms);
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [active, ms]);

  return timedOut;
}

/**
 * 带超时的 Promise 包装
 *
 *  const data = await withTimeout(api.getList(), 10000, '加载超时');
 *
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  ms = 10000,
  message = '请求超时，请重试',
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(message)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export class TimeoutError extends Error {
  constructor(message = '请求超时') {
    super(message);
    this.name = 'TimeoutError';
  }
}

/**
 * 组合 hook：loading + timeout + 错误处理
 */
export function useLoadingTimeout(timeoutMs = 10000) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timedOut = useTimeout(loading, timeoutMs);

  const reset = useCallback(() => {
    setError(null);
    setLoading(false);
  }, []);

  const withError = useCallback(async <T,>(promise: Promise<T>) => {
    setLoading(true);
    setError(null);
    try {
      const result = await promise;
      setLoading(false);
      return result;
    } catch (e: any) {
      const msg = e?.message || '操作失败，请重试';
      setError(msg);
      setLoading(false);
      throw e;
    }
  }, []);

  return {
    loading,
    error,
    timedOut,
    setLoading,
    setError,
    reset,
    withError,
  };
}