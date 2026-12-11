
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
  // ≈ X 次打卡（按习惯 +10 分换算）
  const checkinsCount = Math.floor(totalPoints / 10);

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

      {checkinsCount > 0 && (
        <Text style={commonStyles.heroEqualHint}>
          ≈ {checkinsCount} 次打卡
        </Text>
      )}

      <View style={commonStyles.heroSubRow}>
        <View style={commonStyles.heroSubItem}>
          <Text style={commonStyles.heroSubLabel}>可兑换</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Text
              style={[
                commonStyles.heroSubValue,
                commonStyles.heroSubValueRedeem,
              ]}
            >
              {formatPoints(availablePoints)}
            </Text>
            <Text style={commonStyles.heroSubUnit}> 分</Text>
          </View>
        </View>
        <View style={commonStyles.heroSubDivider} />
        <View style={commonStyles.heroSubItem}>
          <Text style={commonStyles.heroSubLabel}>已使用</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Text
              style={[
                commonStyles.heroSubValue,
                commonStyles.heroSubValueUsed,
              ]}
            >
              {formatPoints(usedPoints)}
            </Text>
            <Text style={commonStyles.heroSubUnit}> 分</Text>
          </View>
        </View>
      </View>
    </View>
  );
});
