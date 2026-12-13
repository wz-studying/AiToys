import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { Card } from '@/components/common';
import { formatDateTime } from '../model';
import type { DeviceView } from '../model';
import { useDeviceDetailStyles } from '../styles';

interface DeviceInfoSectionProps {
  view: DeviceView;
  onEditName: () => void;
  onCopy: (text: string, label: string) => void;
}

interface InfoRow {
  label: string;
  value: string;
  editable?: boolean;
  copyable?: boolean;
}

export function DeviceInfoSection({ view, onEditName, onCopy }: DeviceInfoSectionProps) {
  const styles = useDeviceDetailStyles();

  const rows: InfoRow[] = [
    { label: '设备名称', value: view.deviceName, editable: true },
    { label: '设备ID', value: view.deviceSn, copyable: true },
    { label: '固件版本', value: view.firmwareVersion },
    { label: '硬件型号', value: view.deviceType },
    { label: '绑定时间', value: formatDateTime(view.bindTime) },
  ];

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>设备信息</Text>
      <Card style={styles.infoCard} padding="sm">
        {rows.map((row, index) => (
          <View
            key={row.label}
            style={[styles.infoRow, index < rows.length - 1 && styles.infoRowBorder]}
          >
            <Text style={styles.infoLabel}>{row.label}</Text>
            <View style={styles.infoRight}>
              <Text style={styles.infoValue} numberOfLines={1}>
                {row.value}
              </Text>
              {row.editable ? (
                <TouchableOpacity onPress={onEditName} style={styles.infoAction} activeOpacity={0.7}>
                  <Text style={styles.infoActionText}>✏️</Text>
                </TouchableOpacity>
              ) : null}
              {row.copyable ? (
                <TouchableOpacity
                  onPress={() => onCopy(row.value, row.label)}
                  style={styles.infoAction}
                  activeOpacity={0.7}
                >
                  <Text style={styles.infoActionText}>📋</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        ))}
      </Card>
    </View>
  );
}
