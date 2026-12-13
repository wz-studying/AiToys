import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useChildStore, useDeviceStore, useHabitStore } from '@/store';
import { useActivityLogStore } from '@/store/useActivityLogStore';
import { useFavoriteQuoteStore } from '@/store/useFavoriteQuoteStore';
import { toast } from '@/store/useToastStore';
import { useTodayCheckin } from '@/features/habit/hooks/useTodayCheckin';
import { useEmotion } from '@/features/habit/hooks/useEmotion';
import { EMOTION_META, type EmotionType } from '@/features/habit/components/emotionMeta';
import { useSessionList } from '@/features/chat/hooks/useSessionList';
import { useMessages } from '@/features/chat/hooks/useMessages';
import { getGreeting, getLifeDays } from '@/utils/homeUtils';
import { todayKey } from '../utils/dateKey';

/** 首页数据聚合：问候、今日打卡、情绪、对话预览、收藏金句 */
export function useHomeData() {
  const router = useRouter();
  const { currentChild } = useChildStore();
  const childId = currentChild?.id ?? null;

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(timer);
  }, []);

  const { data, loading, refreshing, refresh } = useTodayCheckin(childId);
  const { today: todayEmotion, loading: emotionLoading } = useEmotion(childId);
  const { list: sessionList } = useSessionList(childId);
  const latestSessionId = sessionList[0]?.id ?? null;
  const { messages: latestMessages, loading: messagesLoading } = useMessages(
    latestSessionId,
    childId,
  );

  const devices = useDeviceStore((s) => s.devices);
  const currentDevice = useDeviceStore((s) => s.currentDevice);
  const getBatteryLevel = useDeviceStore((s) => s.getBatteryLevel);
  const device = currentDevice ?? devices[0] ?? null;
  const isOnline = (device as { isOnline?: number } | null)?.isOnline === 1;
  const battery = getBatteryLevel();

  const tasks = data?.tasks ?? [];
  const completed = data?.completedCount ?? 0;
  const total = data?.totalDue ?? 0;
  const allDone = total > 0 && completed >= total;

  /** 待办习惯按提醒时间排序，最多 3 条 */
  const todoHabits = useMemo(
    () =>
      tasks
        .filter((t) => t.checkInStatus !== 'completed')
        .sort((a, b) => (a.remindTime ?? '').localeCompare(b.remindTime ?? ''))
        .slice(0, 3),
    [tasks],
  );

  const childName = currentChild?.name ?? currentChild?.childName ?? '宝贝';
  const greeting = useMemo(() => getGreeting(now), [now]);
  const lifeDays = useMemo(
    () => getLifeDays(currentChild?.birthDate ?? null, now),
    [now, currentChild],
  );

  const todayEmotionMeta = todayEmotion
    ? EMOTION_META[todayEmotion.emotionType as EmotionType]
    : null;

  /** 最新会话的最后两条消息 */
  const previewMessages = useMemo(
    () => (latestMessages ?? []).slice(-2).reverse(),
    [latestMessages],
  );

  const { hydrate: hydrateQuotes, byChild: quotesByChild } = useFavoriteQuoteStore();
  const favoriteQuotes = useMemo(() => {
    if (!currentChild) return [];
    return (quotesByChild[currentChild.id] ?? [])
      .slice()
      .sort((a, b) => (a.markedAt < b.markedAt ? 1 : -1));
  }, [quotesByChild, currentChild]);

  useEffect(() => {
    hydrateQuotes();
  }, [hydrateQuotes]);

  const goHabits = useCallback(() => router.push('/habit'), [router]);
  const goEmotion = useCallback(() => router.push('/habit?tab=emotion'), [router]);
  const goChat = useCallback(() => router.push('/chat'), [router]);
  const goQuotes = useCallback(() => router.push('/favoriteQuotes'), [router]);
  const goQuoteSession = useCallback(
    (sessionId: string) => router.push(`/chat/session/${sessionId}`),
    [router],
  );

  return {
    childId,
    childName,
    greeting,
    lifeDays,
    now,
    battery,
    isOnline,
    loading,
    refreshing,
    refresh,
    tasks,
    completed,
    total,
    allDone,
    todoHabits,
    todayEmotion,
    todayEmotionMeta,
    emotionLoading,
    previewMessages,
    messagesLoading,
    latestSessionId,
    favoriteQuotes,
    goHabits,
    goEmotion,
    goChat,
    goQuotes,
    goQuoteSession,
  };
}

/** 今日主动问候次数（ActivityLog 里以今天开头的记录） */
export function useProactiveGreetingCount(childId: number | null): number {
  const byChild = useActivityLogStore((s) => s.byChild);
  if (childId === null) return 0;
  const key = todayKey();
  return (byChild[childId] ?? []).filter((e) => e.at.startsWith(key)).length;
}

/** 提醒按钮：发送提醒后 3 秒恢复可点 */
export function useReminderAction(childId: number | null, childName: string) {
  const { sendReminder } = useHabitStore();
  const [remindedId, setRemindedId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const remind = useCallback(
    async (taskId: string, taskName: string) => {
      if (remindedId === taskId) return;
      setRemindedId(taskId);
      toast.info('小智正在提醒中...');

      try {
        const success = await sendReminder(Number(taskId), childId ?? undefined);
        if (success) {
          toast.success(`小智已经去提醒 ${childName}：${taskName} 啦！`, '提醒已送达');
        } else {
          toast.error('提醒发送失败', '请检查设备是否在线');
        }
      } catch {
        toast.error('提醒发送失败', '请稍后重试');
      }

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setRemindedId(null);
        timerRef.current = null;
      }, 3000);
    },
    [remindedId, sendReminder, childId, childName],
  );

  return { remindedId, remind };
}
