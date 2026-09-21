/**
 * RecordItem - 单条积分流水
 *
 *  - 左侧：图标圆形背景 + emoji
 *  - 中间：标题 + 类型 tag
 *  - 右侧：金额（绿色收入 / 红色支出）+ 时间
 */

import React from 'react';
import { View, Text } from 'react-native';
import { commonStyles } from '../styles';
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
  const isIncome = record.amount > 0;
  const sign = isIncome ? '+' : '';
  const bg = typeBg(record.type);
  const textColor = typeTextColor(record.type);
  return (
    <View
      style={[
        commonStyles.recordItem,
        isLast && { borderBottomWidth: 0 },
      ]}
    >
      <View style={[commonStyles.recordIcon, { backgroundColor: bg }]}>
        <Text style={commonStyles.recordIconText}>{typeIcon(record.type)}</Text>
      </View>
      <View style={commonStyles.recordMid}>
        <Text style={commonStyles.recordTitle} numberOfLines={1}>
          {record.title || typeLabel(record.type)}
        </Text>
        <Text style={commonStyles.recordTag} numberOfLines={1}>
          {typeLabel(record.type)}
          {record.remark ? ` · ${record.remark}` : ''}
        </Text>
      </View>
      <View style={commonStyles.recordRight}>
        <Text
          style={[
            commonStyles.recordAmount,
            isIncome
              ? commonStyles.recordAmountIn
              : commonStyles.recordAmountOut,
          ]}
        >
          {sign}
          {Math.abs(record.amount)} 分
        </Text>
        <Text style={commonStyles.recordTime}>
          {formatRecordTime(record.createdAt)}
        </Text>
      </View>
    </View>
  );
});
