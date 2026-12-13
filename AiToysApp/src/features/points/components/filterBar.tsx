/**
 * FilterBar - 全部 / 收入+ / 支出- 三选一切换
 */

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { usePointsStyles } from '../styles';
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
  const styles = usePointsStyles();
  return (
    <View style={styles.tabBar}>
      {TABS.map((t) => {
        const active = t.key === value;
        return (
          <TouchableOpacity
            key={t.key}
            activeOpacity={0.7}
            onPress={() => onChange(t.key)}
            style={[
              styles.tabItem,
              active && styles.tabItemActive,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                active && styles.tabTextActive,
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
