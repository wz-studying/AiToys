import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useHomeStyles } from '../styles';

interface Props {
  childName: string;
  allDone: boolean;
}

export function AiGreetingCard({ childName, allDone }: Props) {
  const styles = useHomeStyles();
  return (
    <View style={styles.aiGreetingCard}>
      <Text style={styles.aiGreetingIcon}>💬</Text>
      <View style={styles.aiGreetingContent}>
        <Text style={styles.aiGreetingTitle}>小智今日寄语</Text>
        <Text style={styles.aiGreetingText}>
          {allDone
            ? `今天太棒了，${childName} 把所有小目标都完成了！继续保持这份热情，明天小智会带给你更多惊喜哦 🌟`
            : `别着急，慢慢来。${childName} 每做好一件小事，都是了不起的进步 ✨`}
        </Text>
      </View>
    </View>
  );
}
