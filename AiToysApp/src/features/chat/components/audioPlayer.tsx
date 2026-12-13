
import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useAudioStyles } from '../styles';
import { useAudioPlayer } from '../hooks/useAudioPlayer';

interface Props {
  audioUrl?: string | null;
  audioDuration?: number | null;
  isUser?: boolean;
}

export const AudioPlayer = React.memo(function AudioPlayer({
  audioUrl,
  audioDuration,
  isUser,
}: Props) {
  const audioStyles = useAudioStyles();
  const src = audioUrl ?? null;
  const { playing, toggle } = useAudioPlayer(src);

  if (!src) return null;

  return (
    <TouchableOpacity
      style={audioStyles.row}
      activeOpacity={0.7}
      onPress={toggle}
    >
      <View
        style={[
          audioStyles.playBtn,
          isUser ? audioStyles.playBtnUser : audioStyles.playBtnAi,
        ]}
      >
        <Text
          style={[
            audioStyles.playIcon,
            !isUser && audioStyles.playIconAi,
          ]}
        >
          {playing ? '⏸' : '▶'}
        </Text>
      </View>
      <View
        style={[audioStyles.bar, !isUser && audioStyles.barAi]}
      >
        <View
          style={[
            audioStyles.barFill,
            !isUser && audioStyles.barFillAi,
            { width: playing ? '60%' : '20%' },
          ]}
        />
      </View>
      <Text
        style={[
          audioStyles.duration,
          !isUser && audioStyles.durationAi,
        ]}
      >
        {audioDuration ? `${audioDuration}"` : '🎵'}
      </Text>
    </TouchableOpacity>
  );
});
