
import React from 'react';
import { View, Text } from 'react-native';
import { usePointsStyles } from '../styles';
import { formatRecordTime, typeLabel, typeIcon, typeBg, typeTextColor } from '../utils';
import type { PointsRecord } from '../api';

interface Props {
  record: PointsRecord;
  /** 是否显示最后一条（用于去除分割线） */
  isLast?: boolean;
}

export const RecordItem = React.memo(function RecordItem({
  record,
  isLast,
}: Props) {
  const styles = usePointsStyles();
  const isIncome = record.amount > 0;
  const sign = isIncome ? '+' : '';
  const bg = typeBg(record.type);
  const textColor = typeTextColor(record.type);
  return (
    <View
      style={[
        styles.recordItem,
        isLast && { borderBottomWidth: 0 },
      ]}
    >
      <View style={[styles.recordIcon, { backgroundColor: bg }]}>
        <Text style={styles.recordIconText}>{typeIcon(record.type)}</Text>
      </View>
      <View style={styles.recordMid}>
        <Text style={styles.recordTitle} numberOfLines={1}>
          {record.title || typeLabel(record.type)}
        </Text>
        <Text style={styles.recordTag} numberOfLines={1}>
          {typeLabel(record.type)}
          {record.remark ? ` · ${record.remark}` : ''}
        </Text>
      </View>
      <View style={styles.recordRight}>
        <Text
          style={[
            styles.recordAmount,
            isIncome
              ? styles.recordAmountIn
              : styles.recordAmountOut,
          ]}
        >
          {sign}
          {Math.abs(record.amount)} 分
        </Text>
        <Text style={styles.recordTime}>
          {formatRecordTime(record.createdAt)}
        </Text>
      </View>
    </View>
  );
});
