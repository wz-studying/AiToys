
import AsyncStorage from '@react-native-async-storage/async-storage';
import { mood } from '@/styles/decorTokens';

export type EmotionTag =
  | 'happy'
  | 'calm'
  | 'sad'
  | 'angry'
  | 'scared'
  | 'excited'
  | 'tired';

export interface EmotionRecord {
  id: string;
  childId: number;
  tag: EmotionTag;
  note?: string;
  recordedAt: string; // ISO
}

export const EMOTION_META: Record<
  EmotionTag,
  { label: string; emoji: string; color: string }
> = {
  happy: { label: '开心', emoji: '😊', color: mood.happy },
  calm: { label: '平静', emoji: '😐', color: mood.calm },
  sad: { label: '难过', emoji: '😢', color: mood.sad },
  angry: { label: '生气', emoji: '😡', color: mood.angry },
  scared: { label: '害怕', emoji: '😨', color: mood.scared },
  excited: { label: '兴奋', emoji: '🤩', color: mood.excited },
  tired: { label: '疲惫', emoji: '😴', color: mood.tired },
};

export const EMOTION_LIST: {
  key: EmotionTag;
  emoji: string;
  label: string;
  desc: string;
}[] = [
  { key: 'happy', emoji: '😊', label: '开心', desc: '心情愉悦' },
  { key: 'excited', emoji: '🤩', label: '兴奋', desc: '特别高兴' },
  { key: 'calm', emoji: '😐', label: '平静', desc: '心情平和' },
  { key: 'tired', emoji: '😴', label: '疲惫', desc: '有点累' },
  { key: 'sad', emoji: '😢', label: '难过', desc: '心情低落' },
  { key: 'scared', emoji: '😨', label: '害怕', desc: '有些恐惧' },
  { key: 'angry', emoji: '😡', label: '生气', desc: '情绪激动' },
];

const KEY_PREFIX = '@emotion_records_';

function keyFor(childId: number): string {
  return `${KEY_PREFIX}${childId}`;
}

async function readAll(childId: number): Promise<EmotionRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(childId));
    if (!raw) return [];
    const list = JSON.parse(raw) as EmotionRecord[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

async function writeAll(childId: number, list: EmotionRecord[]): Promise<void> {
  try {
    await AsyncStorage.setItem(keyFor(childId), JSON.stringify(list));
  } catch {
    // 忽略写入错误
  }
}

export const emotionStore = {
  /** 获取今日情绪（最近一条） */
  getToday: async (childId: number): Promise<EmotionRecord | null> => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const list = await readAll(childId);
    const found = list.find((r) => r.recordedAt.startsWith(todayStr));
    return found ?? null;
  },

  /** 获取历史记录（最新在前） */
  getHistory: async (childId: number): Promise<EmotionRecord[]> => {
    const list = await readAll(childId);
    return [...list].sort((a, b) =>
      b.recordedAt.localeCompare(a.recordedAt),
    );
  },

  /** 新增一条情绪记录 */
  addRecord: async (
    childId: number,
    tag: EmotionTag,
    note?: string,
  ): Promise<EmotionRecord> => {
    const record: EmotionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      childId,
      tag,
      note,
      recordedAt: new Date().toISOString(),
    };
    const list = await readAll(childId);
    list.push(record);
    await writeAll(childId, list);
    return record;
  },

  /** 删除一条记录（调试用） */
  removeRecord: async (childId: number, id: string): Promise<void> => {
    const list = await readAll(childId);
    const next = list.filter((r) => r.id !== id);
    await writeAll(childId, next);
  },
};
