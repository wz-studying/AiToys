const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;

const config = getDefaultConfig(projectRoot);
config.projectRoot = projectRoot;

// 任务规范：物理排除前端源码目录下的备份文件，防止 Metro bundler
// 误加载 .backup / .bak / .refactor-backup / .tiny.bak 等历史快照。
// 注意：blockList 是 regex 数组，匹配的是相对 projectRoot 的路径。
const backupBlockList = [
  /\.\/src\/.*\.(backup|bak|refactor-backup|tiny\.bak)$/,
  /\.\/src\/.*\.(backup|bak|refactor-backup|tiny\.bak)\//,
];
config.resolver = config.resolver || {};
config.resolver.blockList = [
  ...(config.resolver.blockList || []),
  ...backupBlockList,
];

module.exports = config;