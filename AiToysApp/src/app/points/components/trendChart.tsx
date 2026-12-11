
import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import { commonStyles } from '../styles';
import type { PointsTrendPoint } from '../api';

interface Props {
  data: PointsTrendPoint[];
  /** 图高度（含值标签 / 柱子 / 日期标签），默认 140 */
  height?: number;
}

export const TrendChart = React.memo(function TrendChart({
  data,
  height = 140,
}: Props) {
  const maxPoints = useMemo(
    () => Math.max(10, ...data.map((d) => d.points)),
    [data],
  );

  if (data.length === 0) {
    return (
      <View
        style={[
          commonStyles.chartWrap,
          commonStyles.emptyChartWrap,
        ]}
      >
        <Text style={commonStyles.emptyChartEmoji}>📈</Text>
        <Text style={commonStyles.emptyChartTitle}>
          开始打卡后，趋势图会在这里显示
        </Text>
      </View>
    );
  }

  return (
    <View style={[commonStyles.chartWrap, { height }]}>
      {data.map((d) => {
        const ratio = maxPoints > 0 ? d.points / maxPoints : 0;
        // 实际柱条高度占总高的 70%（留出顶部 value 文字 + 底部 label 文字）
        const barH = Math.max(4, ratio * 0.7 * (height - 36));
        const isEmpty = d.points === 0;
        return (
          <View key={d.date} style={commonStyles.chartCol}>
            <Text style={commonStyles.chartValue}>
              {isEmpty ? '' : d.points}
            </Text>
            <View style={commonStyles.chartBarTrack}>
              <View
                style={[
                  commonStyles.chartBar,
                  isEmpty && commonStyles.chartBarEmpty,
                  d.isToday && !isEmpty && commonStyles.chartBarToday,
                  { height: barH },
                ]}
              />
            </View>
            <Text
              style={[
                commonStyles.chartLabel,
                d.isToday && commonStyles.chartLabelToday,
              ]}
            >
              {d.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
});
