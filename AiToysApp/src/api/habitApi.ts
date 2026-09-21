/**
 * 习惯打卡 API（v2 — 按规范接口对齐）
 *
 * 规范路径：
 *   GET    /api/habit/tasks                 任务列表
 *   GET    /api/habit/today                 今日打卡汇总（包含任务 + 完成状态）
 *   POST   /api/habit/checkin               提交打卡，请求体 { taskId, childId }
 *   GET    /api/habit/calendar?month=YYYY-MM 月度日历数据
 *   GET    /api/habit/day/:date             指定日期的打卡详情
 *
 *   GET    /api/emotion/list               情绪历史列表
 *   POST   /api/emotion/record             提交情绪记录，请求体 { childId, emotionType, eventText }
 *
 * 当前后端未实现，所有 GET 在 404/501 时回退到 Mock 数据
 */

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

// ============== Mock 数据 ==============

const MOCK_TASK_POOL: HabitTask[] = [
  {
    id: 1,
    taskName: '刷牙',
    taskDesc: '早晚各一次',
    icon: '🪥',
    encouragement: '干干净净真漂亮！',
    remindTime: '07:30',
    repeatType: 1,
    rewardPoints: 5,
    status: 1,
  },
  {
    id: 2,
    taskName: '整理玩具',
    taskDesc: '玩完的玩具放回原处',
    icon: '🧸',
    encouragement: '自己的事情自己做，超棒！',
    remindTime: '19:00',
    repeatType: 1,
    rewardPoints: 10,
    status: 1,
  },
  {
    id: 3,
    taskName: '阅读 20 分钟',
    taskDesc: '绘本或故事书',
    icon: '📚',
    encouragement: '小小书虫上线啦～',
    remindTime: '20:00',
    repeatType: 1,
    rewardPoints: 15,
    status: 1,
  },
  {
    id: 4,
    taskName: '户外运动 30 分钟',
    taskDesc: '跳绳 / 跑跳 / 骑车',
    icon: '🏃',
    encouragement: '运动小达人，继续保持！',
    remindTime: '16:00',
    repeatType: 1,
    rewardPoints: 20,
    status: 1,
  },
  {
    id: 5,
    taskName: '喝一杯水',
    taskDesc: '8 杯 / 天',
    icon: '💧',
    encouragement: '多喝水皮肤好哦～',
    remindTime: '15:00',
    repeatType: 1,
    rewardPoints: 5,
    status: 1,
  },
  {
    id: 6,
    taskName: '练习写字',
    taskDesc: '5 个生字',
    icon: '✏️',
    encouragement: '你的字写得越来越漂亮啦',
    remindTime: '17:00',
    repeatType: 1,
    rewardPoints: 15,
    status: 1,
  },
];

function todayKey(): string {
  const d = new Date();
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function buildTodayTasks(childId?: number): TodayTask[] {
  // 用伪随机让同一 childId 当天的完成状态稳定
  const seed = (childId ?? 1) * 7 + new Date().getDate();
  return MOCK_TASK_POOL.map((task, idx) => {
    const isCompleted =
      task.id < 3 || // 前 2 个总是已完成（让进度条不为 0）
      ((seed + idx * 13) % 7 < 4 && idx % 2 === 0); // 偶数 idx 部分完成
    return {
      ...task,
      checkInStatus: isCompleted ? 'completed' : 'pending',
      completedAt: isCompleted
        ? new Date(Date.now() - (60 + idx * 20) * 60 * 1000).toISOString()
        : undefined,
    } as TodayTask;
  });
}

function buildTodayCheckin(childId?: number): TodayCheckin {
  const tasks = buildTodayTasks(childId);
  const completedCount = tasks.filter((t) => t.checkInStatus === 'completed').length;
  return {
    date: todayKey(),
    totalDue: tasks.length,
    completedCount,
    completionRate: tasks.length === 0 ? 0 : completedCount / tasks.length,
    tasks,
  };
}

function isLeapYear(y: number) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}
function daysInMonth(y: number, m: number) {
  if (m === 2) return isLeapYear(y) ? 29 : 28;
  if ([4, 6, 9, 11].includes(m)) return 30;
  return 31;
}
/** 返回 6 行 × 7 列 = 42 格，从周一开始 */
function buildMonthGrid(year: number, month: number): HabitCalendarDay[] {
  const firstDay = new Date(year, month - 1, 1);
  // 周一为 0、周日为 6
  const firstWeekday = (firstDay.getDay() + 6) % 7;
  const dim = daysInMonth(year, month);
  const todayKeyStr = todayKey();
  const totalCells = 42;
  const out: HabitCalendarDay[] = [];

  for (let i = 0; i < totalCells; i++) {
    const cellDayIndex = i - firstWeekday + 1;
    const isCurrentMonthCell = cellDayIndex >= 1 && cellDayIndex <= dim;
    let date: Date;
    let day: number;
    if (isCurrentMonthCell) {
      day = cellDayIndex;
      date = new Date(year, month - 1, day);
    } else if (cellDayIndex < 1) {
      // 上个月
      const prevDim = daysInMonth(year, month === 1 ? 12 : month - 1);
      day = prevDim + cellDayIndex;
      const prevMonth = month === 1 ? 12 : month - 1;
      const prevYear = month === 1 ? year - 1 : year;
      date = new Date(prevYear, prevMonth - 1, day);
    } else {
      // 下个月
      day = cellDayIndex - dim;
      const nextMonth = month === 12 ? 1 : month + 1;
      const nextYear = month === 12 ? year + 1 : year;
      date = new Date(nextYear, nextMonth - 1, day);
    }
    const pad = (n: number) => `${n}`.padStart(2, '0');
    const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const isToday = key === todayKeyStr;
    const isFuture = key > todayKeyStr;
    // 伪随机的"打卡模式"
    let status: CalendarDayStatus;
    let taskCount = 0;
    let completedCount = 0;
    if (!isCurrentMonthCell || isFuture) {
      status = 'future';
    } else {
      taskCount = 3 + (i % 3); // 3~5
      const seed = Number(key.split('-').join('')) || 0;
      completedCount = isToday
        ? taskCount - 2
        : seed % 7 < 2
        ? 0
        : seed % 5 === 0
        ? Math.ceil(taskCount / 2)
        : taskCount;
      if (completedCount === 0) status = 'missed';
      else if (completedCount === taskCount) status = 'completed';
      else status = 'partial';
    }
    out.push({
      date: key,
      day,
      status,
      isToday,
      isCurrentMonth: isCurrentMonthCell,
      taskCount,
      completedCount,
    });
  }
  return out;
}

function buildMonthCalendar(year: number, month: number, childId?: number): MonthCalendar {
  const days = buildMonthGrid(year, month);
  const cur = days.filter((d) => d.isCurrentMonth && d.status !== 'future');
  const completedDays = cur.filter((d) => d.status === 'completed').length;
  // 让"本月完成率"基于一个稳定种子 + childId
  const seed = ((childId ?? 1) + year + month * 13) % 7;
  const totalDays = Math.max(1, cur.length + seed - 2);
  return {
    year,
    month,
    days,
    completedDays,
    totalDays,
    completionRate: completedDays / totalDays,
  };
}

function buildDayDetail(date: string, childId?: number) {
  // 任选一个 seed 来生成稳定的当日任务列表
  const seed = parseInt(date.replace(/-/g, ''), 10) + (childId ?? 1);
  const taskCount = 3 + (seed % 3);
  const today = todayKey();
  const isToday = date === today;
  const isFuture = date > today;
  const tasks = MOCK_TASK_POOL.slice(0, taskCount).map((t, idx) => {
    let status: CheckInStatus;
    if (isFuture) status = 'pending';
    else if (isToday) status = idx % 2 === 0 ? 'completed' : 'pending';
    else status = (seed + idx * 17) % 3 === 0 ? 'missed' : 'completed';
    return {
      ...t,
      checkInStatus: status,
      completedAt: status === 'completed'
        ? new Date(`${date}T${(7 + idx).toString().padStart(2, '0')}:${(30 + idx * 7) % 60}:00`).toISOString()
        : undefined,
    };
  });
  return { date, tasks };
}

// ============== API 导出 ==============

export const habitApi = {
  /** 获取任务列表 */
  getTasks: async (childId?: number): Promise<HabitTask[]> => {
    try {
      const data = await apiClient.get<HabitTask[] | { list: HabitTask[] }>(
        '/habit/tasks',
        childId ? { childId: String(childId) } : undefined as any,
      );
      return Array.isArray(data) ? data : (data as any)?.list || [];
    } catch {
      // 回退：使用 mock 任务池
      return MOCK_TASK_POOL;
    }
  },

  /** 获取今日打卡汇总 */
  getToday: async (childId?: number): Promise<TodayCheckin> => {
    if (childId == null) {
      // 缺少 childId 时直接返回 mock，避免对不存在的接口发起请求
      return buildTodayCheckin(childId);
    }

    // 真实接口路径（对齐后端）：
    //   GET /tasks/child/:childId/active   →  TaskListItem[]
    //   GET /records/today-summary?childId →  TodaySummary（含 completedTaskIds）
    try {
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
      const todayKey = new Date().toISOString().slice(0, 10);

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
          completedAt: completed ? `${todayKey}T${t.remindTime || '00:00'}:00Z` : undefined,
        };
      });

      const totalDue = summary?.totalDue ?? tasks.length;
      const completedCount = summary?.completedCount ?? tasks.filter((t) => t.checkInStatus === 'completed').length;
      const completionRate = summary?.completionRate ?? (totalDue > 0 ? completedCount / totalDue : 0);

      return {
        date: summary?.date || todayKey,
        totalDue,
        completedCount,
        completionRate,
        tasks,
      };
    } catch {
      return buildTodayCheckin(childId);
    }
  },

  /** 提交打卡 */
  checkin: async (req: CheckinRequest): Promise<CheckinResult> => {
    try {
      // 真实接口：POST /records/check-in { taskId }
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
    } catch {
      // 回退：从 mock 任务池里找积分
      const task = MOCK_TASK_POOL.find((t) => t.id === req.taskId);
      return {
        points: task?.rewardPoints ?? 10,
        completedAt: new Date().toISOString(),
      };
    }
  },

  /** 发送提醒（小智语音/应用推送）
   *  真实接口：POST /habit/remind { taskId, childId, channel }
   *  后端应推送到设备端或发送App通知
   */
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

  /** 获取月度日历
   *  设计：当前后端尚未实现 `GET /habit/calendar`，每次调用都会触发 404 console 报错，
   *  影响体验。此处直接返回本地 mock 构建器生成的 MonthCalendar，
   *  保证日历 Tab 立即呈现 6×7 月历网格，无网络往返。
   *  当后端实现该接口后，切换回真实调用即可（参考同目录其他接口的 try/catch 模式）。
   */
  getMonthCalendar: async (
    year: number,
    month: number,
    childId?: number,
  ): Promise<MonthCalendar> => {
    return buildMonthCalendar(year, month, childId);
  },

  /** 同步获取月度日历 Mock（供 hook 在 catch 分支兜底用） */
  getMonthCalendarMock: (
    year: number,
    month: number,
    childId?: number,
  ): MonthCalendar => buildMonthCalendar(year, month, childId),

  /** 获取指定日期的详情
   *  设计：当前后端尚未实现 `GET /habit/day/:date`，每次调用都会触发 404 console 报错。
   *  此处直接返回本地 mock 构建器生成的 DayDetail，避免日历/情绪历史点击时的网络噪声。
   *  后端实现后切换回真实调用即可（参考同目录其他接口的 try/catch 模式）。
   */
  getDayDetail: async (
    date: string,
    childId?: number,
  ): Promise<ReturnType<typeof buildDayDetail>> => {
    return buildDayDetail(date, childId);
  },

  /** 同步获取指定日期的详情 Mock（供 hook 在 catch 分支兜底用） */
  getDayDetailMock: (
    date: string,
    childId?: number,
  ): ReturnType<typeof buildDayDetail> => buildDayDetail(date, childId),
};

// ===== 情绪 API =====

const MOCK_EMOTIONS: { type: EmotionType; emoji: string; label: string }[] = [
  { type: 'happy', emoji: '😊', label: '开心' },
  { type: 'calm', emoji: '😐', label: '平静' },
  { type: 'sad', emoji: '😢', label: '难过' },
  { type: 'angry', emoji: '😡', label: '生气' },
  { type: 'scared', emoji: '😨', label: '害怕' },
];

/**
 * 情绪 API
 *
 * 后端实现路径：
 *   GET  /api/v1/children/:id/emotions  - 历史（默认近 1 个月）
 *   POST /api/v1/emotions               - 记录（返回 AI 鼓励话术）
 *   POST /api/v1/emotions/:id/viewed    - 标记已读
 *   GET  /api/v1/children/:id/emotions/alerts - 未读预警
 *
 * 失败兜底：远端抛错时返回空数组或本地构造的占位对象，
 * 由 useEmotion hook 决定是否降到 AsyncStorage 缓存。
 */

/** 后端 EmotionLogDOEntity → 前端 EmotionRecord（懒转换） */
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
