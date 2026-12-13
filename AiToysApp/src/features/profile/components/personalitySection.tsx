import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Text, TouchableOpacity, View } from 'react-native';
import { useSettingStore } from '@/store/useSettingStore';
import { toast } from '@/store/useToastStore';
import { useProfileStyles } from '../styles';
import { PERSONALITIES, type Personality, type PersonalityOption } from '../constants/personality';

/** 3 条竖线错峰起伏，模拟语音播放指示 */
function WaveAnimation() {
  const styles = useProfileStyles();
  const a1 = useRef(new Animated.Value(0.3)).current;
  const a2 = useRef(new Animated.Value(0.3)).current;
  const a3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const makeAnim = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 350,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(val, {
            toValue: 0.3,
            duration: 350,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
      );
    const loops = [makeAnim(a1, 0), makeAnim(a2, 150), makeAnim(a3, 300)];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [a1, a2, a3]);

  return (
    <View style={styles.waveRow}>
      {[a1, a2, a3].map((v, i) => (
        <Animated.View
          key={i}
          style={[styles.waveBar, { opacity: v, transform: [{ scaleY: v }] }]}
        />
      ))}
    </View>
  );
}

interface CardProps {
  option: PersonalityOption;
  selected: boolean;
  isPlaying: boolean;
  onSelect: () => void;
  onPlayPreview: () => void;
}

function PersonalityCard({ option, selected, isPlaying, onSelect, onPlayPreview }: CardProps) {
  const styles = useProfileStyles();

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onSelect}
      style={selected ? styles.personalityCardSelected : styles.personalityCard}
    >
      {selected && (
        <View style={styles.personalityCheck}>
          <Text style={styles.personalityCheckText}>✓</Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.speakerBtn}
        onPress={(e) => {
          e.stopPropagation();
          onPlayPreview();
        }}
        activeOpacity={0.7}
        hitSlop={8}
      >
        {isPlaying ? <WaveAnimation /> : <Text style={styles.speakerIcon}>🎵</Text>}
      </TouchableOpacity>

      <Text style={styles.personalityEmoji}>{option.emoji}</Text>
      <Text style={selected ? styles.personalityTitleSelected : styles.personalityTitle}>
        {option.title}
      </Text>
      <Text style={styles.personalityDesc} numberOfLines={3}>
        {option.desc}
      </Text>
    </TouchableOpacity>
  );
}

export function PersonalitySection() {
  const styles = useProfileStyles();
  const { aiPersonality, setPersonality } = useSettingStore();
  const [selected, setSelected] = useState<Personality>(aiPersonality);
  const [playingKey, setPlayingKey] = useState<Personality | null>(null);
  const playTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSelect = useCallback(
    (key: Personality) => {
      if (key === selected) return;
      setSelected(key);
      setPersonality(key);
      const opt = PERSONALITIES.find((p) => p.key === key);
      toast.success(`已切换为${opt?.title ?? '新性格'} ✨`);
    },
    [selected, setPersonality],
  );

  const handlePlayPreview = useCallback((key: Personality) => {
    const opt = PERSONALITIES.find((p) => p.key === key);
    if (!opt) return;

    if (playTimerRef.current) {
      clearTimeout(playTimerRef.current);
      playTimerRef.current = null;
    }

    // 按文案长度估算播放时长（中文约 4 字/秒）
    const charCount = [...opt.previewText].length;
    const durationMs = Math.min(8000, Math.max(1800, charCount * 280));

    setPlayingKey(key);
    playTimerRef.current = setTimeout(() => {
      setPlayingKey((prev) => (prev === key ? null : prev));
      playTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(
    () => () => {
      if (playTimerRef.current) clearTimeout(playTimerRef.current);
    },
    [],
  );

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>🎭 小智的性格</Text>
      </View>

      <View style={styles.personalityGrid}>
        {PERSONALITIES.map((opt) => (
          <PersonalityCard
            key={opt.key}
            option={opt}
            selected={selected === opt.key}
            isPlaying={playingKey === opt.key}
            onSelect={() => handleSelect(opt.key)}
            onPlayPreview={() => handlePlayPreview(opt.key)}
          />
        ))}
      </View>
    </View>
  );
}
