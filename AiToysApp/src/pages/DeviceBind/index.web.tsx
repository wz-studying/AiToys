/**
 * 设备绑定页面 - Web 平台版本
 * Web 平台不支持 BLE，提示用户使用移动端
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function DeviceBindPage() {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>📱</Text>
      <Text style={styles.title}>请使用移动端设备</Text>
      <Text style={styles.description}>
        设备绑定功能需要在手机或平板上使用，以便连接蓝牙设备。
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  icon: {
    fontSize: 64,
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
});
