/**
 * ScrollList - 统一的滚动列表封装
 *
 * 内置：
 *   - 下拉刷新（RefreshControl）
 *   - 滚动惯性（iOS normal / Android normal）
 *   - 空状态（SkeletonList / EmptyState / ErrorState 三态）
 *   - 性能优化（removeClippedSubviews / windowSize）
 *
 * 用法：
 *   <ScrollList
 *     data={items}
 *     renderItem={({ item }) => <Row item={item} />}
 *     isLoading={loading}
 *     isError={!!error}
 *     onRefresh={refresh}
 *     emptyState={<HabitEmpty onAction={...} />}
 *     skeleton={<SkeletonList rows={5} />}
 *   />
 */

import React from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  Platform,
  FlatListProps,
} from 'react-native';
import { palette, spacing } from '@/styles/designTokens';

type ListProps<T> = Omit<
  FlatListProps<T>,
  'refreshControl' | 'ListEmptyComponent' | 'data' | 'renderItem'
>;

export interface ScrollListProps<T> extends ListProps<T> {
  data: T[];
  renderItem: ({ item, index }: { item: T; index: number }) => React.ReactNode;
  /** 是否正在加载（首屏） */
  isLoading?: boolean;
  /** 是否加载失败 */
  isError?: boolean;
  /** 下拉刷新回调 */
  onRefresh?: () => void;
  /** 正在刷新（下拉刷新中） */
  isRefreshing?: boolean;
  /** 自定义空状态组件 */
  emptyState?: React.ReactNode;
  /** 自定义骨架屏 */
  skeleton?: React.ReactNode;
  /** 自定义错误状态 */
  errorState?: React.ReactNode;
  /** 列表 key 提取 */
  keyExtractor?: (item: T, index: number) => string;
  /** 列表为空时是否仍然渲染下拉刷新手势（默认 true）*/
  refreshingWhenEmpty?: boolean;
}

export function ScrollList<T>({
  data,
  renderItem,
  isLoading = false,
  isError = false,
  onRefresh,
  isRefreshing = false,
  emptyState,
  skeleton,
  errorState,
  keyExtractor,
  refreshingWhenEmpty = true,
  contentContainerStyle,
  ...rest
}: ScrollListProps<T>) {
  const refreshControl = onRefresh ? (
    <RefreshControl
      refreshing={isRefreshing}
      onRefresh={onRefresh}
      tintColor={palette.primary}
      colors={[palette.primary]}
      progressBackgroundColor={palette.bg.card}
      title="下拉刷新..."
      titleColor={palette.text.secondary}
    />
  ) : undefined;

  // 错误状态
  if (isError && errorState) {
    return <View style={styles.fullFill}>{errorState}</View>;
  }

  // 加载状态
  if (isLoading) {
    if (skeleton) {
      return (
        <View style={[styles.skeletonWrap, contentContainerStyle as any]}>
          {skeleton}
        </View>
      );
    }
    return null;
  }

  // 数据为空
  if (data.length === 0) {
    if (!refreshingWhenEmpty) {
      return <View style={styles.fullFill}>{emptyState}</View>;
    }
    return (
      <FlatList
        data={[]}
        renderItem={() => null}
        refreshControl={refreshControl}
        contentContainerStyle={[
          styles.emptyContent,
          contentContainerStyle,
        ]}
        keyExtractor={keyExtractor as any}
      >
        {emptyState}
      </FlatList>
    );
  }

  // 正常列表
  return (
    <FlatList
      data={data}
      renderItem={renderItem as any}
      keyExtractor={keyExtractor as ((item: T, index: number) => string) as any}
      refreshControl={refreshControl}
      decelerationRate={Platform.OS === 'ios' ? 'normal' : 0.998}
      showsVerticalScrollIndicator={false}
      removeClippedSubviews={Platform.OS === 'android'}
      windowSize={10}
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      updateCellsBatchingPeriod={50}
      contentContainerStyle={[
        styles.content,
        contentContainerStyle,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
  },
  emptyContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  fullFill: { flex: 1 },
  skeletonWrap: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
});

export default ScrollList;
