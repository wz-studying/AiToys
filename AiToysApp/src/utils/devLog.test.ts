import { describe, expect, it, vi } from 'vitest';
import { devLog } from '@/utils/devLog';

describe('devLog', () => {
  it('生产构建不输出日志', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    devLog('hello');
    // __DEV__ 由 vitest.config.ts 固定为 false
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
