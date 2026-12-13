import React, { useCallback } from 'react';
import {
  FlatList,
  RefreshControl,
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { ScenarioEmpty, EMPTY_SCENARIOS } from '@/components/common/scenarioEmpty';
import { PageHeader } from '@/components/common';
import { PAGE_TITLE } from '@/constants/messages';
import { useSemanticColors } from '@/styles/useThemedStyles';
import { useMedalWall } from '@/features/medalWall/useMedalWall';
import { useMedalWallStyles, CARDS_PER_ROW } from '@/features/medalWall/styles';
import { MedalCategoryBar, MEDAL_CATEGORIES } from '@/features/medalWall/components/medalCategoryBar';
import { MedalStatsCard } from '@/features/medalWall/components/medalStatsCard';
import { MedalCardItem } from '@/features/medalWall/components/medalCardItem';
import { MedalDetailModal } from '@/features/medalWall/components/medalDetailModal';
import { CelebrationModal } from '@/features/medalWall/components/celebrationModal';

export default function MedalWallPage() {
  const styles = useMedalWallStyles();
  const c = useSemanticColors();
  const router = useRouter();

  const m = useMedalWall();
  const { medals, filteredMedals, loading, activeCategory } = m;

  const renderItem = useCallback(
    ({ item }: { item: (typeof filteredMedals)[number] }) => (
      <TouchableOpacity
        style={styles.cardWrap}
        onPress={() => m.openMedal(item)}
        activeOpacity={0.8}
      >
        <MedalCardItem medal={item} />
      </TouchableOpacity>
    ),
    [m, styles.cardWrap],
  );

  const showEmpty = !loading && medals.length === 0;
  const showCategoryEmpty = !loading && medals.length > 0 && filteredMedals.length === 0;
  const activeLabel = MEDAL_CATEGORIES.find((cat) => cat.key === activeCategory)?.label ?? '';

  return (
    <SafeAreaView style={styles.container}>
      <PageHeader title={PAGE_TITLE.MedalWall} onBack={() => router.back()} />

      <MedalCategoryBar active={activeCategory} medals={medals} onChange={m.setActiveCategory} />

      {!showEmpty && medals.length > 0 ? (
        <MedalStatsCard
          unlocked={m.stats.unlocked}
          total={m.stats.total}
          percent={m.stats.percent}
        />
      ) : null}

      {loading ? (
        <View style={styles.loadingGrid}>
          {Array.from({ length: 9 }).map((_, i) => (
            <View key={i} style={styles.skeletonCard} />
          ))}
        </View>
      ) : showEmpty ? (
        <View style={styles.emptyWrap}>
          <ScenarioEmpty {...EMPTY_SCENARIOS.medals} onAction={() => router.push('/habit')} />
        </View>
      ) : showCategoryEmpty ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyEmoji}>🏅</Text>
          <Text style={styles.emptyText}>暂无{activeLabel}类勋章</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => m.setActiveCategory('all')}>
            <Text style={styles.emptyBtnText}>查看全部勋章</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredMedals}
          keyExtractor={(i) => String(i.id)}
          renderItem={renderItem}
          numColumns={CARDS_PER_ROW}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={m.refreshing} onRefresh={m.refresh} tintColor={c.info} />
          }
        />
      )}

      <MedalDetailModal
        visible={m.detailModalVisible}
        medal={m.selectedMedal}
        onClose={m.closeDetail}
      />

      <CelebrationModal
        visible={!!m.celebrationMedal}
        medal={m.celebrationMedal}
        onClose={m.closeCelebration}
      />
    </SafeAreaView>
  );
}
