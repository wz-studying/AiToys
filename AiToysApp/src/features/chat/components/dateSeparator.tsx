/**
 * DateSeparator - 消息流中的日期分隔线
 *
 * 显示形如："2026年7月22日"
 */

import React from 'react';
import { View, Text } from 'react-native';
import { useSeparatorStyles } from '../styles';
import { formatLongDate } from '../utils';

export const DateSeparator = React.memo(function DateSeparator({
  date,
}: {
  date: string;
}) {
  const separatorStyles = useSeparatorStyles();
  const text = formatLongDate(date) || date;
  return (
    <View style={separatorStyles.wrap}>
      <View style={separatorStyles.line} />
      <Text style={separatorStyles.label}>{text}</Text>
      <View style={separatorStyles.line} />
    </View>
  );
});
