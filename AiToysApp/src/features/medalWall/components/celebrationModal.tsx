import React from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import type { MedalItem } from '@/api/achievementApi';
import { CATEGORY_THEME } from '@/types/achievement';
import { useMedalWallStyles } from '../styles';

interface CelebrationModalProps {
  visible: boolean;
  medal: MedalItem | null;
  onClose: () => void;
}

export function CelebrationModal({ visible, medal, onClose }: CelebrationModalProps) {
  const styles = useMedalWallStyles();

  if (!medal) return null;
  const theme = CATEGORY_THEME[medal.category];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.celebrationMask} onPress={onClose}>
        <Animated.View
          entering={FadeIn.duration(400)}
          exiting={FadeOut.duration(300)}
          style={styles.celebrationContent}
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            <Text style={styles.celebrationEmoji}>🎊</Text>
            <Text style={styles.celebrationTitle}>新勋章解锁!</Text>

            <View style={[styles.celebrationMedal, { backgroundColor: theme.bg }]}>
              <View style={[styles.celebrationMedalInner, { backgroundColor: theme.accent }]}>
                <Text style={styles.celebrationMedalIcon}>{medal.icon}</Text>
              </View>
            </View>

            <Text style={styles.celebrationName}>{medal.name}</Text>
            <Text style={styles.celebrationDesc}>{medal.description}</Text>

            <TouchableOpacity style={styles.celebrationBtn} onPress={onClose}>
              <Text style={styles.celebrationBtnText}>太棒了!</Text>
            </TouchableOpacity>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
