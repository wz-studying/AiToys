/**
 * 注销账户时重置所有业务 Store 的导出集合
 * 单独抽出来便于 useAuthStore 安全地动态导入（任意一个 import 失败不影响整体）
 */

export { useChildStore } from './useChildStore';
export { useDeviceStore } from './useDeviceStore';
// 注意：V2 store 内部导出名也叫 useDeviceStore/useHabitStore
// 为了避免同模块重复 import 报错，在 V2 内部已经把 reset 方法暴露过
// 这里用 alias 仅做 re-export
import { useDeviceStore as useDeviceStoreV2 } from './useDeviceStoreV2';
import { useHabitStore as useHabitStoreV2 } from './useHabitStoreV2';
export { useDeviceStoreV2, useHabitStoreV2 };

export { useHabitStore } from './useHabitStore';
export { usePointsStore } from './usePointsStore';
export { useAlertStore } from './useAlertStore';
export { usePostureStore } from './usePostureStore';
export { useNoticeStore } from './useNoticeStore';
export { useFavoriteQuoteStore } from './useFavoriteQuoteStore';
export { useSyncStore } from './useSyncStore';
export { useChatStore } from './useChatStore';
