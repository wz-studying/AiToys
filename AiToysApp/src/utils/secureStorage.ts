/**
 * 凭据存储。
 * 令牌走系统安全存储（expo-secure-store），Web 端不支持时退回 AsyncStorage。
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const secureAvailable = Platform.OS !== 'web';

/** 写入敏感值。 */
export async function setSecret(key: string, value: string): Promise<void> {
  if (secureAvailable) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  await AsyncStorage.setItem(key, value);
}

/** 读取敏感值。 */
export async function getSecret(key: string): Promise<string | null> {
  if (secureAvailable) {
    return SecureStore.getItemAsync(key);
  }
  return AsyncStorage.getItem(key);
}

/** 删除敏感值。 */
export async function removeSecret(key: string): Promise<void> {
  if (secureAvailable) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  await AsyncStorage.removeItem(key);
}
