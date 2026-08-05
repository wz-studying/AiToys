/**
 * 本地存储工具函数
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const inMemoryStorage: Record<string, string> = {};
let useMemory = false;

/** 存储键名枚举 */
export const StorageKeys = {
  AUTH_TOKEN: '@auth_token',
  REFRESH_TOKEN: '@refresh_token',
  USER_INFO: '@user_info',
  CURRENT_CHILD_ID: '@current_child_id',
  CHILDREN_LIST: '@children_list',
  BONDED_DEVICES: '@bonded_devices',
  LAST_DEVICE_ID: '@last_device_id',
  CHAT_HISTORY: '@chat_history_',
  CHAT_CONTEXT: '@chat_context_',
  CHECKIN_CACHE: '@checkin_cache_',
  SETTINGS: '@settings',
  THEME: '@theme',
  OFFLINE_MESSAGES: '@offline_messages',
} as const;

type StoredValue<T> = T extends object ? string : T;

async function tryAsyncStorage<T>(
  asyncFn: () => Promise<T>,
  fallback: () => T
): Promise<T> {
  if (useMemory) return fallback();
  try {
    return await asyncFn();
  } catch (error) {
    console.warn('[Storage] AsyncStorage failed, using memory fallback:', error);
    useMemory = true;
    return fallback();
  }
}

export async function setStorage<T>(key: string, value: T): Promise<void> {
  const stringValue = typeof value === 'string' ? value : JSON.stringify(value);

  await tryAsyncStorage(
    () => AsyncStorage.setItem(key, stringValue),
    () => { inMemoryStorage[key] = stringValue; }
  );
}

export async function getStorage<T>(key: string, defaultValue?: T): Promise<T | null> {
  return tryAsyncStorage(
    async () => {
      const value = await AsyncStorage.getItem(key);
      if (value === null) return defaultValue ?? null;
      try {
        return JSON.parse(value) as T;
      } catch {
        return value as T;
      }
    },
    () => {
      const value = inMemoryStorage[key];
      if (value === undefined) return defaultValue ?? null;
      try {
        return JSON.parse(value) as T;
      } catch {
        return value as T;
      }
    }
  );
}

export async function removeStorage(key: string): Promise<void> {
  await tryAsyncStorage(
    () => AsyncStorage.removeItem(key),
    () => { delete inMemoryStorage[key]; }
  );
}

export async function clearStorage(): Promise<void> {
  await tryAsyncStorage(
    async () => {
      const keys = await AsyncStorage.getAllKeys();
      const appKeys = keys.filter(key => key.startsWith('@'));
      await AsyncStorage.multiRemove(appKeys);
    },
    () => { Object.keys(inMemoryStorage).forEach(k => delete inMemoryStorage[k]); }
  );
}

export async function getAllKeys(): Promise<string[]> {
  return tryAsyncStorage(
    async () => (await AsyncStorage.getAllKeys()) as unknown as string[],
    () => Object.keys(inMemoryStorage)
  );
}

export async function multiSetStorage(items: Array<[string, unknown]>): Promise<void> {
  const pairs = items.map(([key, value]) => [
    key,
    typeof value === 'string' ? value : JSON.stringify(value),
  ] as [string, string]);

  await tryAsyncStorage(
    () => AsyncStorage.multiSet(pairs),
    () => {
      pairs.forEach(([key, value]) => { inMemoryStorage[key] = value; });
    }
  );
}

export async function multiGetStorage<T>(keys: string[]): Promise<Map<string, T | null>> {
  return tryAsyncStorage(
    async () => {
      const items = await AsyncStorage.multiGet(keys);
      const result = new Map<string, T | null>();
      items.forEach(([key, value]) => {
        if (value === null) {
          result.set(key, null);
        } else {
          try {
            result.set(key, JSON.parse(value) as T);
          } catch {
            result.set(key, value as T);
          }
        }
      });
      return result;
    },
    () => {
      const result = new Map<string, T | null>();
      keys.forEach(key => {
        const value = inMemoryStorage[key];
        if (value === undefined) {
          result.set(key, null);
        } else {
          try {
            result.set(key, JSON.parse(value) as T);
          } catch {
            result.set(key, value as T);
          }
        }
      });
      return result;
    }
  );
}

export async function setAuthToken(token: string, refreshToken?: string): Promise<void> {
  await Promise.all([
    setStorage(StorageKeys.AUTH_TOKEN, token),
    refreshToken ? setStorage(StorageKeys.REFRESH_TOKEN, refreshToken) : Promise.resolve(),
  ]);
}

export async function getAuthToken(): Promise<string | null> {
  return getStorage<string>(StorageKeys.AUTH_TOKEN);
}

export async function getRefreshToken(): Promise<string | null> {
  return getStorage<string>(StorageKeys.REFRESH_TOKEN);
}

export async function clearAuth(): Promise<void> {
  await Promise.all([
    removeStorage(StorageKeys.AUTH_TOKEN),
    removeStorage(StorageKeys.REFRESH_TOKEN),
    removeStorage(StorageKeys.USER_INFO),
  ]);
}

export async function setCurrentChildId(childId: string): Promise<void> {
  await setStorage(StorageKeys.CURRENT_CHILD_ID, childId);
}

export async function getCurrentChildId(): Promise<string | null> {
  return getStorage<string>(StorageKeys.CURRENT_CHILD_ID);
}

export async function clearCurrentChild(): Promise<void> {
  await removeStorage(StorageKeys.CURRENT_CHILD_ID);
}

export async function saveChatHistory(childId: string, messages: unknown[]): Promise<void> {
  const key = `${StorageKeys.CHAT_HISTORY}${childId}`;
  await setStorage(key, messages);
}

export async function getChatHistory(childId: string): Promise<unknown[]> {
  const key = `${StorageKeys.CHAT_HISTORY}${childId}`;
  const history = await getStorage<unknown[]>(key);
  return history || [];
}

export async function clearChatHistory(childId: string): Promise<void> {
  const key = `${StorageKeys.CHAT_HISTORY}${childId}`;
  await removeStorage(key);
}

export async function saveHabitTasks(childId: number, tasks: unknown[]): Promise<void> {
  const key = `habit_tasks_${childId}`;
  await setStorage(key, tasks);
}

export async function getHabitTasks(childId: number): Promise<unknown[]> {
  const key = `habit_tasks_${childId}`;
  const tasks = await getStorage<unknown[]>(key);
  return tasks || [];
}
