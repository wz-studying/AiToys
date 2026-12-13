import React from 'react';
import { Platform, Text, View } from 'react-native';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { useWeeklyReportStyles } from '../styles';

interface MetricCardProps {
  icon: string;
  label: string;
  value: string;
  color: string;
  renderRight?: React.ReactNode;
}

export function MetricCard({ icon, label, value, color, renderRight }: MetricCardProps) {
  const styles = useWeeklyReportStyles();

  return (
    <View style={styles.metricCard}>
      <View style={[styles.metricIconWrap, { backgroundColor: color + '22' }]}>
        <Text style={styles.metricIcon}>{icon}</Text>
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      {renderRight ? <View style={{ marginTop: 4 }}>{renderRight}</View> : null}
    </View>
  );
}

interface RingProgressProps {
  value: number;
  color: string;
  size?: number;
  stroke?: number;
}

/** 环形进度：web 用 svg，原生用边框圆 */
export function RingProgress({ value, color, size = 56, stroke = 6 }: RingProgressProps) {
  const styles = useWeeklyReportStyles();
  const tint = useSemanticColors();

  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(1, value)));

  if (Platform.OS === 'web') {
    return (
      <View style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={tint.border}
            strokeWidth={stroke}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <View style={[styles.ringCenter, { width: size, height: size }]}>
          <Text style={[styles.ringText, { color }]}>{Math.round(value * 100)}%</Text>
        </View>
      </View>
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: stroke,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={[styles.ringText, { color, fontSize: size / 3.5 }]}>
        {Math.round(value * 100)}%
      </Text>
    </View>
  );
}
