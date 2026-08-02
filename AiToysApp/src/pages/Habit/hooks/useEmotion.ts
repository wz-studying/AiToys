/**
 * useEmotion
 *
 * 情绪记录 Hook（今日 + 历史 + 提交）
 * - 数据源：emotionApi（规范 /api/emotion/*）
 * - 后端未实现时回退到 AsyncStorage 持久化（沿用现有 emotionStore 实现）
 *
 * 字段映射（前端 ↔ 后端）：
 *  - tag         ↔ emotionType
 *  - note        ↔ eventText
 */

import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  emotionApi,
  type EmotionRecord,
  type EmotionType,
} from '@/api/habitApi';
import { useDeviceStore } from '@/store/useDeviceStore';

const KEY_PREFIX = '@emotion_records_v2_';

function keyFor(childId: number): string {
  return `${KEY_PREFIX}${childId}`;
}

async function readLocal(childId: number): Promise<EmotionRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(childId));
    if (!raw) return [];
    const list = JSON.parse(raw) as EmotionRecord[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

async function writeLocal(childId: number, list: EmotionRecord[]) {
  try {
    await AsyncStorage.setItem(keyFor(childId), JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

function todayKey(): string {
  const d = new Date();
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export interface UseEmotionResult {
  today: EmotionRecord | null;
  history: EmotionRecord[];
  loading: boolean;
  refreshing: boolean;
  error: boolean;
  refresh: () => Promise<void>;
  submit: (params: { emotionType?: EmotionType | null; eventText?: string }) => Promise<EmotionRecord | null>;
}

export function useEmotion(childId?: number | null): UseEmotionResult {
  const [today, setToday] = useState<EmotionRecord | null>(null);
  const [history, setHistory] = useState<EmotionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  /** 加载：先调远端，再合并本地缓存 */
  const load = useCallback(async () => {
    if (!childId) return;
    try {
      const remote = await emotionApi.list(childId);
      if (Array.isArray(remote) && remote.length > 0) {
        // 远端有数据：以远端为准（不再合并本地）
        const list = [...remote].sort((a, b) =>
          b.recordedAt.localeCompare(a.recordedAt),
        );
        const todayStr = todayKey();
        const todayItem =
          list.find((r) => r.recordedAt.slice(0, 10) === todayStr) ?? null;
        setToday(todayItem);
        setHistory(list);
        setError(false);
        // 同步到本地缓存
        await writeLocal(childId, list);
        return;
      }

      // 远端无数据 → 读本地
      const local = await readLocal(childId);
      const localSorted = [...local].sort((a, b) =>
        b.recordedAt.localeCompare(a.recordedAt),
      );
      const todayStr = todayKey();
      const todayItem =
        localSorted.find((r) => r.recordedAt.slice(0, 10) === todayStr) ?? null;
      setToday(todayItem);
      setHistory(localSorted);
      setError(false);
    } catch {
      // 全部失败 → 仅读本地
      try {
        const local = await readLocal(childId);
        const localSorted = [...local].sort((a, b) =>
          b.recordedAt.localeCompare(a.recordedAt),
        );
        const todayStr = todayKey();
        const todayItem =
          localSorted.find((r) => r.recordedAt.slice(0, 10) === todayStr) ?? null;
        setToday(todayItem);
        setHistory(localSorted);
        setError(false);
      } catch {
        setError(true);
      }
    }
  }, [childId]);

  useEffect(() => {
    if (!childId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load, childId]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const submit = useCallback(
    async ({
      emotionType,
      eventText,
    }: {
      emotionType?: EmotionType | null;
      eventText?: string;
    }): Promise<EmotionRecord | null> => {
      if (!childId) return null;
      // 未选情绪时默认以"平静"记录（保持既有数据契约 / 表字段非空）
      const finalEmotionType: EmotionType = emotionType ?? 'calm';
      // 从 device store 拿当前设备 ID（后端 RecordEmotion 必填）
      const deviceId = useDeviceStore.getState().currentDevice?.id ?? 0;
      // 1) 调远端 / 失败兜底
      const record = await emotionApi.record({
        childId,
        deviceId,
        emotionType: finalEmotionType,
        eventText,
      });
      // 2) 写入本地缓存
      const local = await readLocal(childId);
      // 去重：同一天如果有记录就替换
      const todayStr = todayKey();
      const next = [
        record,
        ...local.filter((r) => r.recordedAt.slice(0, 10) !== todayStr),
      ];
      await writeLocal(childId, next);
      // 3) 更新界面
      setToday(record);
      const sorted = [...next].sort((a, b) =>
        b.recordedAt.localeCompare(a.recordedAt),
      );
      setHistory(sorted);
      return record;
    },
    [childId],
  );

  return { today, history, loading, refreshing, error, refresh, submit };
}
