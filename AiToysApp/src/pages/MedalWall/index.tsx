/**
 * 勋章墙页面
 * 路由：/pages/MedalWall 或 /medals
 *
 * 交互逻辑：
 * 1. 首次进入：自动检测 isNew=true 的勋章，弹出解锁庆祝弹窗
 * 2. 标记已查看：弹窗关闭时调用 markViewed API
 * 3. 分类筛选：点击标签切换显示对应分类
 * 4. 刷新：下拉刷新重新拉取数据
 * 5. 空状态：如果没有任何勋章，显示 ScenarioEmpty
 *
 * 数据流程：
 * 1. achievementApi.getAllAchievements() → 获取全部勋章定义
 * 2. achievementApi.getChildAchievements(childId) → 获取已解锁勋章
 * 3. 合并计算 isUnlocked/unlockDate/isViewed/isNew
 * 4. 按分类分组展示
 */

import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  Modal,
  Pressable,
  Dimensions,
  Platform,
  ScrollView,
  RefreshControl,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  FadeIn,
  FadeOut,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { ScenarioEmpty, EMPTY_SCENARIOS } from '@/components/common/ScenarioEmpty';
import {
  achievementApi,
  type MedalItem,
} from '@/api/achievement';
import {
  CATEGORY_THEME,
  type AchievementCategory,
} from '@/types/achievement';
import { PAGE_TITLE } from '@/copy/messages';
import { useChildStore, usePointsStore } from '@/store';
import { PageHeader } from '@/components/ui';

// 分类配置
const CATEGORIES: { key: AchievementCategory | 'all'; label: string; emoji: string }[] = [
  { key: 'all', label: '全部', emoji: '🏆' },
  { key: 'habit', label: '习惯', emoji: '🌱' },
  { key: 'chat', label: '对话', emoji: '💬' },
  { key: 'emotion', label: '情绪', emoji: '❤️' },
  { key: 'milestone', label: '里程碑', emoji: '🏆' },
  { key: 'special', label: '特殊', emoji: '⭐' },
];

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_GAP = 12;
const CARDS_PER_ROW = 2;
const CARD_WIDTH = (SCREEN_W - 32 - CARD_GAP * (CARDS_PER_ROW - 1)) / CARDS_PER_ROW;

export default function MedalWallPage() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const { addPoints } = usePointsStore();

  // 状态
  const [medals, setMedals] = useState<MedalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState<AchievementCategory | 'all'>('all');

  // 详情弹窗
  const [selectedMedal, setSelectedMedal] = useState<MedalItem | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  // 庆祝弹窗
  const [celebrationMedal, setCelebrationMedal] = useState<MedalItem | null>(null);

  // 标记是否已处理过首次进入的弹窗（避免重复弹出）
  const hasShownCelebration = useRef(false);

  // 加载数据
  const load = useCallback(async () => {
    if (!currentChild?.id) return;

    try {
      // 使用新的合并数据方法
      const data = await achievementApi.getMedalList(currentChild.id);
      setMedals(data);

      // 首次进入：自动检测 isNew=true 的勋章，弹出庆祝弹窗
      if (!hasShownCelebration.current) {
        const newUnlocked = data.find(m => m.isNew && m.isUnlocked);
        if (newUnlocked) {
          setCelebrationMedal(newUnlocked);
          hasShownCelebration.current = true;
        }
      }
    } catch (error) {
      console.error('[MedalWall] load error:', error);
    }
  }, [currentChild?.id]);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  // 分类筛选切换
  const handleCategoryChange = useCallback((category: AchievementCategory | 'all') => {
    setActiveCategory(category);
  }, []);

  // 下拉刷新
  const onRefresh = useCallback(async () => {
    // 重置首次进入标记，下次进入时重新检测新解锁
    hasShownCelebration.current = false;
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  // 按分类过滤
  const filteredMedals = useMemo(() => {
    if (activeCategory === 'all') return medals;
    return medals.filter(m => m.category === activeCategory);
  }, [medals, activeCategory]);

  // 统计数据
  const stats = useMemo(() => {
    const total = medals.length;
    const unlocked = medals.filter(m => m.isUnlocked).length;
    const percent = total > 0 ? Math.round((unlocked / total) * 100) : 0;
    return { total, unlocked, percent };
  }, [medals]);

  // 点击勋章卡片
  const handlePressMedal = useCallback((medal: MedalItem) => {
    setSelectedMedal(medal);
    setDetailModalVisible(true);

    // 如果是新解锁且未查看，标记为已查看
    if (medal.isNew && medal.isUnlocked) {
      const userAchievement = medals.find(
        m => m.id === medal.id && m.isUnlocked
      );
      if (userAchievement?.unlockDate) {
        achievementApi.markViewed(userAchievement.unlockDate);
        // 立即更新本地状态
        setMedals(prev =>
          prev.map(m => (m.id === medal.id ? { ...m, isNew: false, isViewed: true } : m))
        );
      }
    }
  }, [medals]);

  // 关闭详情弹窗
  const closeDetail = useCallback(() => {
    setDetailModalVisible(false);
    setSelectedMedal(null);
  }, []);

  // 关闭庆祝弹窗
  const closeCelebration = useCallback(() => {
    if (celebrationMedal?.unlockDate) {
      // 标记已查看
      achievementApi.markViewed(celebrationMedal.unlockDate);
      // 立即更新本地状态
      setMedals(prev =>
        prev.map(m =>
          m.id === celebrationMedal.id ? { ...m, isNew: false, isViewed: true } : m
        )
      );
      // 解锁勋章奖励积分 +30
      if (currentChild) {
        addPoints(currentChild.id, 30, `解锁勋章：${celebrationMedal.name}`);
      }
    }
    setCelebrationMedal(null);
  }, [celebrationMedal, currentChild, addPoints]);

  // 渲染卡片
  const renderItem = useCallback(({ item }: { item: MedalItem }) => (
    <TouchableOpacity
      style={styles.cardWrap}
      onPress={() => handlePressMedal(item)}
      activeOpacity={0.8}
    >
      <MedalCardItem medal={item} />
    </TouchableOpacity>
  ), [handlePressMedal]);

  // 空状态判断
  const showEmpty = !loading && medals.length === 0;
  const showCategoryEmpty = !loading && medals.length > 0 && filteredMedals.length === 0;

  return (
    <SafeAreaView style={styles.container}>
      {/* 顶部导航 */}
      <PageHeader
        title={PAGE_TITLE.MedalWall}
        onBack={() => router.back()}
      />

      {/* 分类筛选标签 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={styles.categoryContainer}
      >
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat.key}
            style={[
              styles.categoryChip,
              activeCategory === cat.key && styles.categoryChipActive,
            ]}
            onPress={() => handleCategoryChange(cat.key)}
          >
            <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
            <Text
              style={[
                styles.categoryLabel,
                activeCategory === cat.key && styles.categoryLabelActive,
              ]}
            >
              {cat.label}
            </Text>
            {/* 显示分类数量 */}
            {cat.key !== 'all' && (
              <View style={[
                styles.categoryCount,
                activeCategory === cat.key && styles.categoryCountActive
              ]}>
                <Text style={[
                  styles.categoryCountText,
                  activeCategory === cat.key && styles.categoryCountTextActive
                ]}>
                  {medals.filter(m => m.category === cat.key).length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* 统计概览 */}
      {!showEmpty && medals.length > 0 && (
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.unlocked}</Text>
            <Text style={styles.statLabel}>已解锁</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>总计</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, styles.statPercent]}>
              {stats.percent}%
            </Text>
            <Text style={styles.statLabel}>完成度</Text>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, { width: `${stats.percent}%` }]}
            />
          </View>
        </View>
      )}

      {/* 内容区域 */}
      {loading ? (
        // 加载骨架屏
        <View style={styles.loadingGrid}>
          {Array.from({ length: 9 }).map((_, i) => (
            <View key={i} style={styles.skeletonCard} />
          ))}
        </View>
      ) : showEmpty ? (
        // 完全无勋章
        <View style={styles.emptyWrap}>
          <ScenarioEmpty
            {...EMPTY_SCENARIOS.medals}
            onAction={() => router.push('/(tabs)/habits' as any)}
          />
        </View>
      ) : showCategoryEmpty ? (
        // 分类下无勋章
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyEmoji}>🏅</Text>
          <Text style={styles.emptyText}>
            暂无{CATEGORIES.find(c => c.key === activeCategory)?.label}类勋章
          </Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => setActiveCategory('all')}
          >
            <Text style={styles.emptyBtnText}>查看全部勋章</Text>
          </TouchableOpacity>
        </View>
      ) : (
        // 勋章网格
        <FlatList
          data={filteredMedals}
          keyExtractor={i => String(i.id)}
          renderItem={renderItem}
          numColumns={CARDS_PER_ROW}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#007AFF"
            />
          }
        />
      )}

      {/* 详情弹窗 */}
      <MedalDetailModal
        visible={detailModalVisible}
        medal={selectedMedal}
        onClose={closeDetail}
      />

      {/* 解锁庆祝弹窗 */}
      <CelebrationModal
        visible={!!celebrationMedal}
        medal={celebrationMedal}
        onClose={closeCelebration}
      />
    </SafeAreaView>
  );
}

// ============== 勋章卡片组件 ==============
interface MedalCardItemProps {
  medal: MedalItem;
}

function MedalCardItem({ medal }: MedalCardItemProps) {
  const { isUnlocked, isNew, category } = medal;
  const theme = CATEGORY_THEME[category];
  const glow = useSharedValue(0);

  // 呼吸光效动画
  useEffect(() => {
    if (isNew) {
      glow.value = withRepeat(
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.cubic) }),
        -1,
        true,
      );
    } else {
      glow.value = 0;
    }
  }, [isNew, glow]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: 0.85 + glow.value * 0.15,
    transform: [{ scale: 0.95 + glow.value * 0.12 }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.15 + glow.value * 0.25,
    transform: [{ scale: 1 + glow.value * 0.06 }],
  }));

  const formatDate = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} 获得`;
    } catch {
      return '';
    }
  };

  return (
    <View style={styles.card}>
      {/* 呼吸光晕（已解锁的新勋章） */}
      {isNew && isUnlocked && (
        <Animated.View
          style={[styles.glowRing, { backgroundColor: theme.accent }, glowStyle]}
        />
      )}

      {/* 圆形图标 */}
      <View
        style={[
          styles.medalCircle,
          { backgroundColor: isUnlocked ? theme.bg : '#E5E7EB' },
        ]}
      >
        <View
          style={[
            styles.medalInner,
            { backgroundColor: isUnlocked ? theme.accent : '#9CA3AF' },
          ]}
        >
          <Text style={styles.medalIcon}>
            {isUnlocked ? medal.icon : '🔒'}
          </Text>
        </View>
      </View>

      {/* 名称 */}
      <Text
        style={[styles.medalName, !isUnlocked && styles.medalNameLocked]}
        numberOfLines={2}
      >
        {medal.name}
      </Text>

      {/* 解锁日期 / 解锁条件 */}
      {isUnlocked ? (
        <Text style={styles.unlockDate} numberOfLines={1}>
          {formatDate(medal.unlockDate)}
        </Text>
      ) : (
        <Text style={styles.lockHint} numberOfLines={1}>
          {medal.unlockCondition || '继续努力'}
        </Text>
      )}

      {/* 分类标签 */}
      <View style={[styles.categoryTag, { backgroundColor: theme.bg + '88' }]}>
        <Text style={[styles.categoryTagText, { color: theme.accent }]}>
          {theme.label}
        </Text>
      </View>

      {/* NEW 角标 */}
      {isNew && isUnlocked && (
        <Animated.View style={[styles.newBadge, badgeStyle]}>
          <Text style={styles.newText}>NEW</Text>
        </Animated.View>
      )}
    </View>
  );
}

// ============== 详情弹窗 ==============
interface MedalDetailModalProps {
  visible: boolean;
  medal: MedalItem | null;
  onClose: () => void;
}

function MedalDetailModal({ visible, medal, onClose }: MedalDetailModalProps) {
  if (!medal) return null;

  const { isUnlocked, category } = medal;
  const theme = CATEGORY_THEME[category];

  const formatDate = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
    } catch {
      return isoString;
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalMask} onPress={onClose}>
        <View style={styles.modalContent}>
          {/* 右上角关闭按钮 - 作为 modalContent 直接子级，确保绝对定位锚定 */}
          <TouchableOpacity
            style={styles.modalClose}
            onPress={onClose}
            hitSlop={10}
          >
            <Text style={styles.modalCloseText}>✕</Text>
          </TouchableOpacity>

          {/* 内容容器 - 拦截点击防止冒泡到遮罩关闭 */}
          <Pressable onPress={() => {}}>
            {/* 大图标 */}
            <View style={[styles.detailMedalCircle, { backgroundColor: theme.bg }]}>
              <View
                style={[styles.detailMedalInner, { backgroundColor: theme.accent }]}
              >
                <Text style={styles.detailMedalIcon}>
                  {isUnlocked ? medal.icon : '🔒'}
                </Text>
              </View>
            </View>

            {/* 名称 */}
            <Text style={styles.detailName}>{medal.name}</Text>

            {/* 分类 */}
            <View
              style={[styles.detailCategoryTag, { backgroundColor: theme.bg }]}
            >
              <Text style={[styles.detailCategoryText, { color: theme.accent }]}>
                {theme.label}
              </Text>
            </View>

            {/* 描述 */}
            <Text style={styles.detailDesc}>{medal.description}</Text>

            {/* 状态信息 */}
            {isUnlocked ? (
              <View style={styles.unlockedInfo}>
                <Text style={styles.unlockedText}>
                  🎉 已解锁 · {formatDate(medal.unlockDate)}
                </Text>
              </View>
            ) : (
              <View style={styles.lockedInfo}>
                <Text style={styles.lockedText}>
                  🔒 {medal.unlockCondition || '继续努力解锁此勋章'}
                </Text>
                {medal.targetProgress && (
                  <Text style={styles.progressHint}>
                    目标：{medal.targetProgress}
                  </Text>
                )}
              </View>
            )}
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

// ============== 庆祝弹窗 ==============
interface CelebrationModalProps {
  visible: boolean;
  medal: MedalItem | null;
  onClose: () => void;
}

function CelebrationModal({ visible, medal, onClose }: CelebrationModalProps) {
  if (!medal) return null;

  const theme = CATEGORY_THEME[medal.category];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.celebrationMask} onPress={onClose}>
        <Animated.View
          entering={FadeIn.duration(400)}
          exiting={FadeOut.duration(300)}
          style={styles.celebrationContent}
        >
          {/* 右上角关闭按钮 - 与详情弹窗保持一致 */}
          <TouchableOpacity
            style={styles.celebrationClose}
            onPress={onClose}
            hitSlop={10}
          >
            <Text style={styles.celebrationCloseText}>✕</Text>
          </TouchableOpacity>

          <Text style={styles.celebrationEmoji}>🎊</Text>
          <Text style={styles.celebrationTitle}>新勋章解锁!</Text>

          <View style={[styles.celebrationMedal, { backgroundColor: theme.bg }]}>
            <View
              style={[styles.celebrationMedalInner, { backgroundColor: theme.accent }]}
            >
              <Text style={styles.celebrationMedalIcon}>{medal.icon}</Text>
            </View>
          </View>

          <Text style={styles.celebrationName}>{medal.name}</Text>
          <Text style={styles.celebrationDesc}>{medal.description}</Text>

          <TouchableOpacity style={styles.celebrationBtn} onPress={onClose}>
            <Text style={styles.celebrationBtnText}>太棒了!</Text>
          </TouchableOpacity>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

// ============== 样式 ==============
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F4F7',
  },

  // 分类筛选
  headerRight: {
    width: 28,
  },

  // 分类筛选
  categoryScroll: {
    maxHeight: 50,
  },
  categoryContainer: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    flexDirection: 'row',
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#fff',
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: '#007AFF',
  },
  categoryEmoji: {
    fontSize: 14,
    marginRight: 4,
  },
  categoryLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  categoryLabelActive: {
    color: '#fff',
    fontWeight: '600',
  },
  categoryCount: {
    marginLeft: 4,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  categoryCountActive: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  categoryCountText: {
    fontSize: 11,
    color: '#9CA3B2',
  },
  categoryCountTextActive: {
    color: '#fff',
  },

  // 统计卡片
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginVertical: 12,
    padding: 16,
    borderRadius: 16,
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      },
    }),
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },
  statPercent: {
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#9CA3B2',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#E5E7EB',
  },
  progressBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#F3F4F6',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
  },

  // 勋章网格
  list: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  row: {
    justifyContent: 'flex-start',
    gap: CARD_GAP,
    marginBottom: CARD_GAP,
  },
  cardWrap: {
    width: CARD_WIDTH,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    position: 'relative',
    ...Platform.select({
      web: { boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
      },
    }),
  },
  glowRing: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 18,
    opacity: 0.3,
  },
  medalCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  medalInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalIcon: {
    fontSize: 28,
  },
  medalName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 6,
  },
  medalNameLocked: {
    color: '#9CA3B2',
  },
  unlockDate: {
    fontSize: 11,
    color: '#9CA3B2',
    marginBottom: 6,
  },
  lockHint: {
    fontSize: 11,
    color: '#9CA3AF',
    fontStyle: 'italic',
    marginBottom: 6,
  },
  categoryTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  categoryTagText: {
    fontSize: 9,
    fontWeight: '600',
  },
  newBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#FF3B30',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  newText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
  },

  // 加载骨架
  loadingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: CARD_GAP,
  },
  skeletonCard: {
    width: CARD_WIDTH,
    height: 160,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
  },

  // 空状态
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  emptyBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // 详情弹窗
  modalMask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    width: '85%',
    maxWidth: 340,
    alignItems: 'center',
    // 显式声明相对定位，确保内部绝对定位的关闭按钮锚定到弹窗本身
    position: 'relative',
  },
  modalClose: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    // 提升层级，避免被其他内容遮挡
    zIndex: 10,
    // 轻微阴影让按钮更清晰
    ...Platform.select({
      web: { boxShadow: '0 1px 3px rgba(15, 23, 42, 0.12)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
      },
    }),
  },
  modalCloseText: {
    fontSize: 16,
    color: '#4B5563',
    fontWeight: '600',
    lineHeight: 18,
  },
  detailMedalCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  detailMedalInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailMedalIcon: {
    fontSize: 40,
  },
  detailName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  detailCategoryTag: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  detailCategoryText: {
    fontSize: 13,
    fontWeight: '600',
  },
  detailDesc: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 16,
  },
  unlockedInfo: {
    backgroundColor: '#F0FFF4',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    width: '100%',
  },
  unlockedText: {
    fontSize: 13,
    color: '#16A34A',
    textAlign: 'center',
    fontWeight: '500',
  },
  lockedInfo: {
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  lockedText: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },
  progressHint: {
    fontSize: 12,
    color: '#9CA3B2',
    marginTop: 4,
  },

  // 庆祝弹窗
  celebrationMask: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  celebrationContent: {
    backgroundColor: '#fff',
    borderRadius: 28,
    padding: 32,
    width: '85%',
    maxWidth: 320,
    alignItems: 'center',
    // 显式声明相对定位，锚定右上角关闭按钮
    position: 'relative',
  },
  celebrationClose: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    ...Platform.select({
      web: { boxShadow: '0 1px 3px rgba(15, 23, 42, 0.12)' },
      default: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
      },
    }),
  },
  celebrationCloseText: {
    fontSize: 16,
    color: '#4B5563',
    fontWeight: '600',
    lineHeight: 18,
  },
  celebrationEmoji: {
    fontSize: 56,
    marginBottom: 8,
  },
  celebrationTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 20,
  },
  celebrationMedal: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  celebrationMedalInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  celebrationMedalIcon: {
    fontSize: 40,
  },
  celebrationName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  celebrationDesc: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  celebrationBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 24,
    ...Platform.select({
      web: { boxShadow: '0 4px 12px rgba(0, 122, 255, 0.3)' },
      default: {
        shadowColor: '#007AFF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
      },
    }),
  },
  celebrationBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
