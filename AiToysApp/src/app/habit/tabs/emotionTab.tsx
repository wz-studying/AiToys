/**
 * EmotionTab
 *
 * 情绪 Tab
 * - 顶部：今日情绪卡片（如有），否则空态
 * - 中部：记录今日情绪 按钮
 * - 底部：历史情绪记录列表
 *
 * 数据源：useEmotion（emotionApi + AsyncStorage fallback）
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { habitStyles } from '../styles';
import { useEmotion } from '../hooks/useEmotion';
import { EmotionCard, EmotionEmpty } from '../components/emotionCard';
import { EmotionHistoryItem } from '../components/emotionHistoryItem';
import { EmotionRecordModal } from '../components/emotionRecordModal';
import { EmotionTrendChart } from '../components/emotionTrendChart';
import { ScenarioEmpty } from '@/components/common/scenarioEmpty';
import { SkeletonList } from '@/components/common/skeleton';
import { HABIT, MSG } from '@/constants/messages';
import { toast } from '@/store/useToastStore';
import { useChildStore } from '@/store/useChildStore';
import type { EmotionType } from '@/api/habitApi';

export interface EmotionTabProps {
  childId?: number | null;
}

export function EmotionTab({ childId }: EmotionTabProps) {
  const { today, history, loading, refreshing, refresh, submit } = useEmotion(childId);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { currentChild } = useChildStore();

  const handleSubmit = useCallback(
    async (payload: { emotionType?: EmotionType | null; eventText?: string }) => {
      if (!childId) return;
      // 防护：两者均为空时不让提交（理论上 Modal 已校验，这里兜底）
      if (!payload.emotionType && !payload.eventText?.trim()) {
        toast.warning('请选择情绪或描述一下今天');
        return;
      }
      setSubmitting(true);
      try {
        await submit(payload);
        setModalOpen(false);
        toast.success(HABIT.EmotionSubmitSuccess);
      } catch {
        toast.error(MSG.SaveFailed);
      } finally {
        setSubmitting(false);
      }
    },
    [childId, submit],
  );

  if (loading) {
    return (
      <View style={habitStyles.container}>
        <View style={{ padding: 16 }}>
          <SkeletonList rows={3} />
        </View>
      </View>
    );
  }

  return (
    <View style={habitStyles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        {today ? <EmotionCard record={today} /> : <EmotionEmpty />}

        {/* 记录按钮：今天已记录时显示"更新情绪" */}
        <RecordEmotionButton
          label={today ? '✏️ 更新今日情绪' : `📝 ${HABIT.RecordEmotion}`}
          onPress={() => setModalOpen(true)}
        />

        {/* 本周情绪趋势图（任务规范：习惯 Tab → 情绪记录区域 → 📈 本周情绪趋势） */}
        <EmotionTrendChart
          history={history.map((h) => ({
            emotionType: h.emotionType,
            recordedAt: h.recordedAt,
          }))}
          childName={currentChild?.name ?? '孩子'}
        />

        {/* 历史 */}
        <Text
          style={[
            habitStyles.sectionTitle,
            { marginHorizontal: 16, marginTop: 8, marginBottom: 8 },
          ]}
        >
          {HABIT.EmotionHistoryTitle}
        </Text>

        {history.length === 0 ? (
          <ScenarioEmpty
            icon="📖"
            iconBg="#FFB74D"
            title={HABIT.NoEmotionHistory}
            description="记录情绪后，会在这里看到历史记录"
          />
        ) : (
          history
            // 注意：今天这条记录也保留在历史列表中（用户期望能看到完整叙述）
            // 顶部 EmotionCard 单独作为"今日"高亮卡，与历史不冲突
            .map((item, idx, arr) => (
              <EmotionHistoryItem
                key={String(item.id)}
                item={item}
                isFirst={idx === 0}
                isLast={idx === arr.length - 1}
                isToday={today?.id === item.id}
              />
            ))
        )}
      </ScrollView>

      {/* Modal */}
      <EmotionRecordModal
        visible={modalOpen}
        submitting={submitting}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      />
    </View>
  );
}

// 记录按钮：单独提出，避免内联样式混乱
function RecordEmotionButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  // label 可能以 emoji 开头，拆分显示
  const emoji = label.startsWith('📝') ? '📝' : label.startsWith('✏️') ? '✏️' : null;
  const text = emoji ? label.slice(emoji.length + 1) : label;
  return (
    <TouchableOpacity
      style={habitStyles.recordEmotionBtn}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {emoji && <Text style={{ fontSize: 18, marginRight: 6 }}>{emoji}</Text>}
      <Text style={habitStyles.recordEmotionBtnText}>{text}</Text>
    </TouchableOpacity>
  );
}
