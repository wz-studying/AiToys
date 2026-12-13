import React from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';

import type { MedalItem } from '@/api/achievementApi';
import { CATEGORY_THEME } from '@/types/achievement';
import { useMedalWallStyles } from '../styles';

function formatFullDate(isoString?: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

interface MedalDetailModalProps {
  visible: boolean;
  medal: MedalItem | null;
  onClose: () => void;
}

export function MedalDetailModal({ visible, medal, onClose }: MedalDetailModalProps) {
  const styles = useMedalWallStyles();

  if (!medal) return null;

  const { isUnlocked, category } = medal;
  const theme = CATEGORY_THEME[category];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalMask} onPress={onClose}>
        <View style={styles.modalContent}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <TouchableOpacity style={styles.modalClose} onPress={onClose}>
              <Text style={styles.modalCloseText}>✕</Text>
            </TouchableOpacity>

            <View style={[styles.detailMedalCircle, { backgroundColor: theme.bg }]}>
              <View style={[styles.detailMedalInner, { backgroundColor: theme.accent }]}>
                <Text style={styles.detailMedalIcon}>{isUnlocked ? medal.icon : '🔒'}</Text>
              </View>
            </View>

            <Text style={styles.detailName}>{medal.name}</Text>

            <View style={[styles.detailCategoryTag, { backgroundColor: theme.bg }]}>
              <Text style={[styles.detailCategoryText, { color: theme.accent }]}>
                {theme.label}
              </Text>
            </View>

            <Text style={styles.detailDesc}>{medal.description}</Text>

            {isUnlocked ? (
              <View style={styles.unlockedInfo}>
                <Text style={styles.unlockedText}>
                  🎉 已解锁 · {formatFullDate(medal.unlockDate)}
                </Text>
              </View>
            ) : (
              <View style={styles.lockedInfo}>
                <Text style={styles.lockedText}>
                  🔒 {medal.unlockCondition || '继续努力解锁此勋章'}
                </Text>
                {medal.targetProgress ? (
                  <Text style={styles.progressHint}>目标：{medal.targetProgress}</Text>
                ) : null}
              </View>
            )}
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}
