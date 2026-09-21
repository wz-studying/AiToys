/**
 * FilterBar - 全部 / 收入+ / 支出- 三选一切换
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { commonStyles } from '../styles';
import type { FilterTab } from '../hooks/usePointsTransactions';

interface Props {
  value: FilterTab;
  onChange: (tab: FilterTab) => void;
}

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'income', label: '收入 +' },
  { key: 'expense', label: '支出 -' },
];

export const FilterBar = React.memo(function FilterBar({ value, onChange }: Props) {
  return (
    <View style={commonStyles.tabBar}>
      {TABS.map((t) => {
        const active = t.key === value;
        return (
          <TouchableOpacity
            key={t.key}
            activeOpacity={0.7}
            onPress={() => onChange(t.key)}
            style={[
              commonStyles.tabItem,
              active && commonStyles.tabItemActive,
            ]}
          >
            <Text
              style={[
                commonStyles.tabText,
                active && commonStyles.tabTextActive,
              ]}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
});
