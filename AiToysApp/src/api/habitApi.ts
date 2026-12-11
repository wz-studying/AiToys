
import { apiClient } from './clientApi';
import type { ApiResponse } from '@/types';
import type { TaskListItem, TodaySummary } from './habitTypes';

// ============== 类型 ==============

/** 任务 */
export interface HabitTask {
  id: number;
  /** 任务名称 */
  taskName: string;
  /** 任务描述 */
  taskDesc?: string;
  /** 图标 Emoji */
  icon?: string;
  /** 激励语（按任务名匹配） */
  encouragement?: string;
  /** 提醒时间 HH:mm */
  remindTime?: string;
  /** 重复类型：1=每天 2=每周 3=每月 */
  repeatType: 1 | 2 | 3;
  /** 重复日（周几），0=周日 */
  repeatDays?: number[];
  /** 完成奖励积分 */
  rewardPoints: number;
  /** 状态：1=启用 */
  status: 1 | 2 | 3;
}

/** 今日打卡状态 */
export type CheckInStatus = 'completed' | 'pending' | 'missed';

/** 今日任务（含打卡状态） */
export interface TodayTask extends HabitTask {
  checkInStatus: CheckInStatus;
  /** 完成时间（如已完成） */
  completedAt?: string;
}

/** 今日打卡汇总 */
export interface TodayCheckin {
  /** 当前日期 YYYY-MM-DD */
  date: string;
  /** 今日应完成任务数 */
  totalDue: number;
  /** 已完成数 */
  completedCount: number;
  /** 完成率 0-1 */
  completionRate: number;
  /** 任务明细 */
  tasks: TodayTask[];
}

/** 日历日状态 */
export type CalendarDayStatus = 'completed' | 'partial' | 'missed' | 'pending' | 'future';

/** 单个日期 */
export interface HabitCalendarDay {
  /** YYYY-MM-DD */
  date: string;
  day: number;
  status: CalendarDayStatus;
  isToday: boolean;
  isCurrentMonth: boolean;
  /** 当日任务数 */
  taskCount: number;
  /** 当日已完成任务数 */
  completedCount: number;
}

/** 月度日历响应 */
export interface MonthCalendar {
  year: number;
  month: number;
  /** 月初到月末的完整网格（含上月末尾、下月开头以填满 6 行） */
  days: HabitCalendarDay[];
  /** 本月完成率 0-1 */
  completionRate: number;
  /** 本月已完成天数（至少 1 个任务完成的天） */
  completedDays: number;
  /** 本月有任务的总天数 */
  totalDays: number;
}

/** 打卡请求 */
export interface CheckinRequest {
  taskId: number;
  childId?: number;
}

/** 打卡响应 */
export interface CheckinResult {
  /** 获得积分 */
  points: number;
  /** 当前任务连续打卡天数 */
  streakDays?: number;
  completedAt: string;
}

/** 发送提醒请求 */
export interface SendReminderRequest {
  taskId: number;
  childId?: number;
  /** 提醒方式：app-应用推送 voice-小智语音 */
  channel?: 'app' | 'voice' | 'both';
}

/** 发送提醒响应 */
export interface SendReminderResult {
  success: boolean;
  message?: string;
  /** 设备是否在线 */
  deviceOnline?: boolean;
}

// ===== 情绪 =====

export type EmotionType = 'happy' | 'calm' | 'sad' | 'angry' | 'scared';

/** 与后端 entity.EmotionType 整数映射（前端发送时按此转换） */
export const EMOTION_TYPE_TO_CODE: Record<EmotionType, number> = {
  happy: 1,
  calm: 2,
  sad: 3,
  angry: 4,
  scared: 5,
};
export const EMOTION_CODE_TO_TYPE: Record<number, EmotionType> = {
  1: 'happy',
  2: 'calm',
  3: 'sad',
  4: 'angry',
  5: 'scared',
};

export interface EmotionRecord {
  id: number | string;
  childId: number;
  emotionType: EmotionType;
  /** 后端字段 eventText，对应前端 note */
  eventText?: string;
  /** ISO 字符串 */
  recordedAt: string;
  /** 后端返回的 AI 鼓励话术（最有价值的字段） */
  aiResponseText?: string;
  /** 后端情绪颜色（如 #4CAF50） */
  emotionColor?: string;
  /** 是否触发预警 */
  hasAlert?: boolean;
  /** 家长是否已查看 */
  parentViewed?: boolean;
}

/** 提交情绪 */
export interface EmotionSubmitRequest {
  childId: number;
  deviceId: number;
  emotionType: EmotionType;
  eventText?: string;
}

// ============== 工具 ==============

function todayKey(): string {
  const d = new Date();
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ============== API 导出 ==============

export const habitApi = {
  /** 获取任务列表 */
  getTasks: async (childId?: number): Promise<HabitTask[]> => {
    const data = await apiClient.get<HabitTask[] | { list: HabitTask[] }>(
      '/tasks',
      childId ? { childId: String(childId) } : undefined,
    );
    return Array.isArray(data) ? data : (data as any)?.list || [];
  },

  /** 获取今日打卡汇总 */
  getToday: async (childId: number): Promise<TodayCheckin> => {
    const [tasksResp, summaryResp] = await Promise.all([
      apiClient.get<TaskListItem[] | { list: TaskListItem[] }>(
        `/tasks/child/${childId}/active`,
      ),
      apiClient.get<TodaySummary>(`/records/today-summary`, {
        childId: String(childId),
      }),
    ]);

      const taskList: TaskListItem[] = Array.isArray(tasksResp)
        ? tasksResp
        : (tasksResp as any)?.list || [];
      const summary: TodaySummary = (summaryResp as any)?.data ?? (summaryResp as any);

      const completedSet = new Set(summary?.completedTaskIds || []);
      const todayStr = new Date().toISOString().slice(0, 10);

      const tasks: TodayTask[] = taskList.map((t) => {
        const completed = completedSet.has(t.id);
        return {
          id: t.id,
          taskName: t.taskName,
          taskDesc: t.taskDesc,
          icon: undefined,
          remindTime: t.remindTime,
          repeatType: t.repeatType,
          repeatDays: t.repeatDays,
          rewardPoints: t.rewardPoints,
          status: t.status === 1 ? 1 : 2,
          checkInStatus: completed ? 'completed' : 'pending',
          completedAt: completed ? `${todayStr}T${t.remindTime || '00:00'}:00Z` : undefined,
        };
      });

      const totalDue = summary?.totalDue ?? tasks.length;
      const completedCount = summary?.completedCount ?? tasks.filter((t) => t.checkInStatus === 'completed').length;
      const completionRate = summary?.completionRate ?? (totalDue > 0 ? completedCount / totalDue : 0);

      return {
        date: summary?.date || todayStr,
        totalDue,
        completedCount,
        completionRate,
        tasks,
      };
  },

  /** 提交打卡 */
  checkin: async (req: CheckinRequest): Promise<CheckinResult> => {
    const data = await apiClient.post<any>('/records/check-in', {
      taskId: req.taskId,
    });
    const record = (data as any)?.data ?? (data as any);
    return {
      points: Number(record?.points ?? record?.Points ?? 0),
      completedAt:
        record?.finishTime ??
        record?.FinishTime ??
        record?.createdAt ??
        new Date().toISOString(),
    };
  },

  sendReminder: async (req: SendReminderRequest): Promise<SendReminderResult> => {
    const data = await apiClient.post<any>('/habit/remind', {
      taskId: req.taskId,
      childId: req.childId,
      channel: req.channel ?? 'both',
    });
    const result = (data as any)?.data ?? data;
    return {
      success: result?.success ?? true,
      message: result?.message ?? '提醒已发送',
      deviceOnline: result?.deviceOnline ?? true,
    };
  },

  getMonthCalendar: async (
    year: number,
    month: number,
    childId: number,
  ): Promise<MonthCalendar> => {
    const data: any = await apiClient.get<any>(
      `/records/calendar/${year}/${month}`,
      { childId: String(childId) },
    );
    const raw: any = (data as any)?.data ?? data;
    const days: HabitCalendarDay[] = (raw?.days || []).map((d: any) => {
      const isCompleted = !!d.isCompleted;
      const isFuture = String(d.date) > todayKey();
      const status: CalendarDayStatus = isCompleted
        ? 'completed'
        : isFuture
          ? 'future'
          : 'missed';
      return {
        date: String(d.date),
        day: Number(d.day),
        status,
        isToday: !!d.isToday,
        isCurrentMonth: !!d.isCurrentMonth,
        taskCount: 0,
        completedCount: isCompleted ? 1 : 0,
      };
    });
    const cur = days.filter((d) => d.isCurrentMonth && d.status !== 'future');
    const completedDays = cur.filter((d) => d.status === 'completed').length;
    return {
      year: Number(raw?.year ?? year),
      month: Number(raw?.month ?? month),
      days,
      completedDays,
      totalDays: cur.length,
      completionRate: cur.length === 0 ? 0 : completedDays / cur.length,
    };
  },

  getDayDetail: async (
    date: string,
    childId?: number,
  ): Promise<{ date: string; tasks: TodayTask[] }> => {
    const taskList = await apiClient.get<TaskListItem[] | { list: TaskListItem[] }>(
      childId ? `/tasks/child/${childId}/active` : '/tasks',
    );
    const list: TaskListItem[] = Array.isArray(taskList)
      ? taskList
      : (taskList as any)?.list || [];
    // 打卡状态只在当天可信，历史日无记录按未完成展示
    const records = await Promise.all(
      list.map((t) =>
        apiClient
          .get<any[] | { list: any[] }>(`/records/task/${t.id}`)
          .catch(() => [] as any),
      ),
    );
    const doneSet = new Set<number>();
    records.forEach((rec, idx) => {
      const arr: any[] = Array.isArray(rec) ? rec : (rec as any)?.list || [];
      if (arr.some((r) => String(r.completeDate ?? '').slice(0, 10) === date)) {
        doneSet.add(list[idx].id);
      }
    });
    return {
      date,
      tasks: list.map((t) => ({
        ...t,
        icon: undefined,
        checkInStatus: doneSet.has(t.id) ? 'completed' : 'pending',
      })) as TodayTask[],
    };
  },
};

// ===== 情绪 API =====

const MOCK_EMOTIONS: { type: EmotionType; emoji: string; label: string }[] = [
  { type: 'happy', emoji: '😊', label: '开心' },
  { type: 'calm', emoji: '😐', label: '平静' },
  { type: 'sad', emoji: '😢', label: '难过' },
  { type: 'angry', emoji: '😡', label: '生气' },
  { type: 'scared', emoji: '😨', label: '害怕' },
];


function fromBackendEntity(raw: any): EmotionRecord {
  const code = Number(raw.emotionType ?? 0);
  const emotionType = EMOTION_CODE_TO_TYPE[code] ?? 'calm';
  return {
    id: raw.id,
    childId: raw.childId,
    emotionType,
    eventText: raw.eventText ?? undefined,
    recordedAt: raw.createdAt ?? raw.logDate ?? new Date().toISOString(),
    aiResponseText: raw.aiResponseText ?? undefined,
    emotionColor: raw.emotionColor ?? undefined,
    hasAlert: raw.hasAlert ?? false,
    parentViewed: raw.parentViewed ?? false,
  };
}

export const emotionApi = {
  /** 情绪选项 */
  OPTIONS: MOCK_EMOTIONS,

  /** 获取历史（近 1 个月）；远端失败时返回空数组 */
  list: async (childId?: number): Promise<EmotionRecord[]> => {
    if (!childId) return [];
    try {
      const data = await apiClient.get<any[]>(
        `/children/${childId}/emotions`,
      );
      return Array.isArray(data) ? data.map(fromBackendEntity) : [];
    } catch {
      return [];
    }
  },

  /** 提交情绪记录；远端失败时返回本地构造的对象 */
  record: async (req: EmotionSubmitRequest): Promise<EmotionRecord> => {
    try {
      const data = await apiClient.post<any>('/emotions', {
        childId: req.childId,
        deviceId: req.deviceId,
        emotionType: EMOTION_TYPE_TO_CODE[req.emotionType],
        eventText: req.eventText,
      });
      return fromBackendEntity(data);
    } catch {
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        childId: req.childId,
        emotionType: req.emotionType,
        eventText: req.eventText,
        recordedAt: new Date().toISOString(),
      };
    }
  },

  /** 标记单条已读（失败静默） */
  markViewed: async (id: number | string): Promise<void> => {
    try {
      await apiClient.post(`/emotions/${id}/viewed`, {});
    } catch {
      /* ignore */
    }
  },

  /** 获取未读预警（失败返回空数组） */
  getAlerts: async (childId?: number): Promise<EmotionRecord[]> => {
    if (!childId) return [];
    try {
      const data = await apiClient.get<any[]>(
        `/children/${childId}/emotions/alerts`,
      );
      return Array.isArray(data) ? data.map(fromBackendEntity) : [];
    } catch {
      return [];
    }
  },
};
