/**
 * OverviewCard - 顶部积分总览大卡
 *
 * 视觉：温暖橙渐变 + ⭐大数字 + 已使用 / 可兑换 两栏
 */

import React from 'react';
import { View, Text } from 'react-native';
import { commonStyles } from '../styles';
import { formatPoints } from '../utils';

interface Props {
  totalPoints: number;
  usedPoints: number;
  availablePoints: number;
}

export const OverviewCard = React.memo(function OverviewCard({
  totalPoints,
  usedPoints,
  availablePoints,
}: Props) {
  return (
    <View style={commonStyles.heroCard}>
      <Text style={commonStyles.heroLabel}>我的总积分</Text>

      <View style={commonStyles.heroValueRow}>
        <Text style={commonStyles.heroStar}>⭐</Text>
        <Text style={commonStyles.heroValue}>
          {formatPoints(totalPoints)}
        </Text>
        <Text style={commonStyles.heroUnit}>分</Text>
      </View>

      <View style={commonStyles.heroSubRow}>
        <View style={commonStyles.heroSubItem}>
          <Text style={commonStyles.heroSubLabel}>已使用</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Text style={commonStyles.heroSubValue}>
              {formatPoints(usedPoints)}
            </Text>
            <Text style={commonStyles.heroSubUnit}> 分</Text>
          </View>
        </View>
        <View style={commonStyles.heroSubDivider} />
        <View style={commonStyles.heroSubItem}>
          <Text style={commonStyles.heroSubLabel}>可兑换</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Text style={commonStyles.heroSubValue}>
              {formatPoints(availablePoints)}
            </Text>
            <Text style={commonStyles.heroSubUnit}> 分</Text>
          </View>
        </View>
      </View>
    </View>
  );
});
