/**
 * 通用 Loading 组件聚合导出
 *
 * 兼容老组件 Loading，未做破坏性改动。
 * 新代码建议使用：
 *   import { PageLoading, Skeleton } from '@/components/common/loadingKit';
 */

export { Loading } from './loading';
export { PageLoading } from './pageLoading';
export {
  Skeleton,
  SkeletonCircle,
  SkeletonList,
  SkeletonCard,
  SkeletonText,
} from './skeleton';