import { defineConfig } from 'vitest/config';
import path from 'node:path';

// 单测配置：与 tsc 的 @ 别名保持一致，只跑 node 环境下的纯逻辑
export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    globals: true,
  },
  define: {
    __DEV__: 'false',
  },
});
