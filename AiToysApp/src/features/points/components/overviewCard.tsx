
import React from 'react';
import { View, Text } from 'react-native';
import { usePointsStyles } from '../styles';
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
  const styles = usePointsStyles();
  // ≈ X 次打卡（按习惯 +10 分换算）
  const checkinsCount = Math.floor(totalPoints / 10);

  return (
    <View style={styles.heroCard}>
      <Text style={styles.heroLabel}>我的总积分</Text>

      <View style={styles.heroValueRow}>
        <Text style={styles.heroStar}>⭐</Text>
        <Text style={styles.heroValue}>
          {formatPoints(totalPoints)}
        </Text>
        <Text style={styles.heroUnit}>分</Text>
      </View>

      {checkinsCount > 0 && (
        <Text style={styles.heroEqualHint}>
          ≈ {checkinsCount} 次打卡
        </Text>
      )}

      <View style={styles.heroSubRow}>
        <View style={styles.heroSubItem}>
          <Text style={styles.heroSubLabel}>可兑换</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Text
              style={[
                styles.heroSubValue,
                styles.heroSubValueRedeem,
              ]}
            >
              {formatPoints(availablePoints)}
            </Text>
            <Text style={styles.heroSubUnit}> 分</Text>
          </View>
        </View>
        <View style={styles.heroSubDivider} />
        <View style={styles.heroSubItem}>
          <Text style={styles.heroSubLabel}>已使用</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Text
              style={[
                styles.heroSubValue,
                styles.heroSubValueUsed,
              ]}
            >
              {formatPoints(usedPoints)}
            </Text>
            <Text style={styles.heroSubUnit}> 分</Text>
          </View>
        </View>
      </View>
    </View>
  );
});
