import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { useSemanticColors } from '@/styles/useThemedStyles';
import { useHabitDetailStyles } from '../styles';
import type { CheckInRecord } from '@/api/habitTypes';

interface Props {
  records: CheckInRecord[];
  total: number;
  loading: boolean;
  error: boolean;
}

function formatTime(iso?: string): string {
  if (!iso) return '--:--';
  const raw = iso.includes('T') ? iso.slice(11, 16) : iso.slice(0, 5);
  return raw.length === 5 ? raw : '--:--';
}

export function HabitRecordList({ records, total, loading, error }: Props) {
  const styles = useHabitDetailStyles();
  const c = useSemanticColors();
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? records : records.slice(0, 5);
  const hidden = records.length - visible.length;

  return (
    <View style={styles.statsCard}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={styles.statsTitle}>打卡记录</Text>
        <Text style={styles.statLabel}>共 {total} 条</Text>
      </View>

      {loading ? (
        <Text style={styles.statLabel}>加载中…</Text>
      ) : error ? (
        <Text style={[styles.statLabel, { color: c.danger }]}>记录加载失败</Text>
      ) : records.length === 0 ? (
        <Text style={styles.statLabel}>还没有打卡记录</Text>
      ) : (
        visible.map((r) => (
          <View
            key={r.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderBottomColor: c.divider,
            }}
          >
            <Text style={styles.recordDate}>{r.completeDate.slice(0, 10)}</Text>
            <Text style={styles.statLabel}>{formatTime(r.finishTime)}</Text>
          </View>
        ))
      )}

      {hidden > 0 && (
        <TouchableOpacity
          onPress={() => setExpanded(true)}
          activeOpacity={0.7}
          style={{ paddingTop: 10, alignItems: 'center' }}
        >
          <Text style={[styles.legendText, { color: c.brand }]}>查看更多（{hidden} 条）→</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
