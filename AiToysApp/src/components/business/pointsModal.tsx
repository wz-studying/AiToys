/**
 * 积分弹窗组件
 */

import React from 'react';
import { View, Text, StyleSheet, Modal } from 'react-native';
import { Button } from '../common';
import type { TaskCompletionResult } from '@/types';


import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';
interface PointsModalProps {
  visible: boolean;
  onClose: () => void;
  taskCompletion?: TaskCompletionResult | null;
  bonusPoints?: number;
  postureBonus?: boolean;
  childName?: string;
}

export const PointsModal: React.FC<PointsModalProps> = ({
  visible,
  onClose,
  taskCompletion,
  bonusPoints = 0,
  postureBonus = false,
  childName = '小朋友',
}) => {
  const styles = useStyles();

  const totalPoints = (taskCompletion?.points || 0) + 
    (taskCompletion?.bonusPoints || 0) + 
    (postureBonus ? 3 : 0);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.content}>
          <Text style={styles.emoji}>🎉</Text>
          <Text style={styles.title}>太棒了！</Text>
          <Text style={styles.subtitle}>
            {childName}完成了{taskCompletion?.taskName || '任务'}！
          </Text>
          
          <View style={styles.pointsContainer}>
            <View style={styles.pointsRow}>
              <Text style={styles.pointsLabel}>基础积分</Text>
              <Text style={styles.pointsValue}>+{taskCompletion?.points || 0}</Text>
            </View>
            
            {taskCompletion?.bonusPoints && taskCompletion.bonusPoints > 0 && (
              <View style={styles.pointsRow}>
                <Text style={styles.pointsLabel}>连续打卡奖励</Text>
                <Text style={styles.pointsValue}>+{taskCompletion.bonusPoints}</Text>
              </View>
            )}
            
            {postureBonus && (
              <View style={styles.pointsRow}>
                <Text style={styles.pointsLabel}>坐姿保持奖励</Text>
                <Text style={styles.pointsValue}>+3</Text>
              </View>
            )}
            
            <View style={styles.divider} />
            
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>本次获得</Text>
              <Text style={styles.totalValue}>+{totalPoints}</Text>
            </View>
            
            {taskCompletion?.streakDays && taskCompletion.streakDays > 1 && (
              <View style={styles.streakBadge}>
                <Text style={styles.streakText}>
                  🔥 已连续打卡 {taskCompletion.streakDays} 天
                </Text>
              </View>
            )}
          </View>
          
          <Button
            title="太棒了！"
            onPress={onClose}
            variant="primary"
            style={styles.button}
          />
        </View>
      </View>
    </Modal>
  );
};

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    backgroundColor: c.card,
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 64,
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: c.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: c.textSecondary,
    marginBottom: 20,
    textAlign: 'center',
  },
  pointsContainer: {
    width: '100%',
    backgroundColor: c.cardAlt,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  pointsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  pointsLabel: {
    fontSize: 14,
    color: c.textSecondary,
  },
  pointsValue: {
    fontSize: 14,
    color: c.success,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: c.segmentBg,
    marginVertical: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: c.textPrimary,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: c.warning,
  },
  streakBadge: {
    marginTop: 10,
    alignItems: 'center',
  },
  streakText: {
    fontSize: 14,
    color: c.warning,
    fontWeight: '500',
  },
  button: {
    width: '100%',
  },
});

const useStyles = createThemedStyles(makeStyles);
