/**
 * 打卡确认弹窗
 * 展示奖励积分 + 飘字动画效果
 */

import React, { useEffect, useRef } from 'react';

import { View, Text, StyleSheet, Modal, TouchableOpacity, Animated, Easing, Platform } from 'react-native';
import { type SemanticColors } from '@/styles/semanticTokens';
import { createThemedStyles } from '@/styles/useThemedStyles';

interface CheckInConfirmModalProps {
  visible: boolean;
  taskName: string;
  rewardPoints: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function CheckInConfirmModal({
  visible,
  taskName,
  rewardPoints,
  onConfirm,
  onCancel,
}: CheckInConfirmModalProps) {
  const styles = useStyles();

  const floatAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      // 重置动画
      floatAnim.setValue(0);
      scaleAnim.setValue(0.8);
      opacityAnim.setValue(0);

      // 弹窗入场
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 100,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start(() => {
        // 飘字动画
        Animated.loop(
          Animated.sequence([
            Animated.timing(floatAnim, {
              toValue: 1,
              duration: 1200,
              easing: Easing.out(Easing.quad),
              useNativeDriver: Platform.OS !== 'web',
            }),
          ]),
          { iterations: 1 }
        );
        // 只在首次入场触发一次飘字
      });
    }
  }, [visible]);

  const floatTranslateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -80],
  });

  const floatOpacity = floatAnim.interpolate({
    inputRange: [0, 0.3, 0.8, 1],
    outputRange: [0, 1, 1, 0],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onCancel}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onCancel}
      >
        <Animated.View
          style={[
            styles.dialog,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* 成功图标 */}
          <View style={styles.iconContainer}>
            <Text style={styles.successIcon}>🎉</Text>
          </View>

          {/* 任务名 */}
          <Text style={styles.taskName} numberOfLines={2}>
            {taskName}
          </Text>
          <Text style={styles.subtitle}>确认完成打卡？</Text>

          {/* 积分容器（飘字叠加在此） */}
          <View style={styles.pointsContainer}>
            <Text style={styles.pointsLabel}>奖励</Text>
            <Text style={styles.pointsValue}>+{rewardPoints}</Text>
            <Text style={styles.pointsUnit}>积分</Text>

            {/* 飘字动画 */}
            <Animated.View
              style={[
                styles.floatBadge,
                {
                  opacity: floatOpacity,
                  transform: [{ translateY: floatTranslateY }],
                },
              ]}
            >
              <Text style={styles.floatText}>+{rewardPoints}</Text>
            </Animated.View>
          </View>

          {/* 按钮 */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
              <Text style={styles.cancelBtnText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.confirmBtn} onPress={onConfirm}>
              <Text style={styles.confirmBtnText}>确认打卡</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

const makeStyles = (c: SemanticColors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: c.overlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialog: {
    backgroundColor: c.card,
    borderRadius: 20,
    padding: 24,
    width: 300,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 12,
  },
  successIcon: {
    fontSize: 48,
  },
  taskName: {
    fontSize: 17,
    fontWeight: '600',
    color: c.textPrimary,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: c.textTertiary,
    marginBottom: 20,
  },
  pointsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 80,
    marginBottom: 20,
    position: 'relative',
  },
  pointsLabel: {
    fontSize: 13,
    color: c.textTertiary,
    marginBottom: 4,
  },
  pointsValue: {
    fontSize: 36,
    fontWeight: '700',
    color: c.warning,
  },
  pointsUnit: {
    fontSize: 14,
    color: c.warning,
    marginTop: 2,
  },
  floatBadge: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: -30,
  },
  floatText: {
    fontSize: 22,
    fontWeight: '700',
    color: c.warning,
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: c.cardAlt,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 15,
    color: c.textSecondary,
    fontWeight: '500',
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: c.success,
    alignItems: 'center',
  },
  confirmBtnText: {
    fontSize: 15,
    color: c.textInverse,
    fontWeight: '600',
  },
});

const useStyles = createThemedStyles(makeStyles);
