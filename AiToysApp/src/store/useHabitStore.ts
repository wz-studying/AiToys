/**
 * 习惯打卡状态管理
 */

import { create } from 'zustand';
import type {
  TaskListItem,
  TodayTaskItem,
  CreateTaskRequest,
  UpdateTaskRequest,
  CheckInStatus,
} from '@/api/habitTypes';
import { habitApi, isTaskDueToday } from '@/api/habitTypes';
import type { SendReminderRequest } from '@/api/habitApi';
import { habitApi as habitApiV2 } from '@/api/habitApi';
import { saveHabitTasks, getHabitTasks } from '@/utils/storageUtils';

interface HabitState {
  tasks: TaskListItem[];
  todayTasks: TodayTaskItem[];
  todayCheckInMap: Record<number, CheckInStatus>;
  currentTask: TaskListItem | null;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  /** 今日已发送提醒的任务ID集合 */
  remindedToday: Set<number>;
  /** 最后提醒时间 Map<taskId, timestamp> */
  lastRemindAt: Record<number, number>;
  /** 当前连续打卡天数 */
  streakDay: number;

  fetchTasks: (childId?: number) => Promise<void>;
  fetchTask: (taskId: number) => Promise<TaskListItem | null>;
  createTask: (data: CreateTaskRequest) => Promise<TaskListItem | null>;
  updateTask: (data: UpdateTaskRequest) => Promise<boolean>;
  pauseTask: (taskId: number) => Promise<boolean>;
  resumeTask: (taskId: number) => Promise<boolean>;
  deleteTask: (taskId: number) => Promise<boolean>;
  checkIn: (taskId: number) => Promise<boolean>;
  sortTasks: (taskIds: number[]) => Promise<boolean>;
  setCurrentTask: (task: TaskListItem | null) => void;
  clearError: () => void;
  reset: () => void;
  /** 发送提醒并记录到历史 */
  sendReminder: (taskId: number, childId?: number) => Promise<boolean>;
  /** 检查任务今日是否已提醒 */
  isRemindedToday: (taskId: number) => boolean;
  /** 重置今日提醒记录（每天调用） */
  resetDailyReminders: () => void;
  /** 设置连续打卡天数 */
  setStreakDay: (days: number) => void;

  // 派生
  getTodayProgress: () => { completed: number; total: number };
  getMonthlyStats: () => { totalDays: number; completedDays: number };
  getHabitById: (id: number) => TaskListItem | undefined;
}

const initialState = {
  tasks: [] as TaskListItem[],
  todayTasks: [] as TodayTaskItem[],
  todayCheckInMap: {} as Record<number, CheckInStatus>,
  currentTask: null as TaskListItem | null,
  isLoading: false,
  isSubmitting: false,
  error: null as string | null,
  remindedToday: new Set<number>(),
  lastRemindAt: {} as Record<number, number>,
  streakDay: 0,
};

export const useHabitStore = create<HabitState>()((set, get) => ({
  ...initialState,

  fetchTasks: async (childId?: number) => {
    set({ isLoading: true, error: null });
    try {
      const res = await habitApi.getTasks(childId);
      // apiClient 返回的是 data 字段
      const raw = (res as any)?.list || (res as any) || [];

      // 本地缓存
      if (childId) {
        await saveHabitTasks(childId, raw);
      }

      // 计算今日任务
      const todayTasks = computeTodayTasks(raw as TaskListItem[], get().todayCheckInMap);

      set({ tasks: raw as TaskListItem[], todayTasks: todayTasks as TodayTaskItem[], isLoading: false });
    } catch (error: any) {
      // 网络失败时读本地缓存
      if (childId) {
        const cached = await getHabitTasks(childId);
        if (cached.length > 0) {
          const todayTasks = computeTodayTasks(cached as TaskListItem[], get().todayCheckInMap);
          set({ tasks: cached as TaskListItem[], todayTasks: todayTasks as TodayTaskItem[], isLoading: false });
          return;
        }
      }
      set({ error: error?.message || '获取任务列表失败', isLoading: false });
    }
  },

  fetchTask: async (taskId: number) => {
    set({ isLoading: true, error: null });
    try {
      const res = await habitApi.getTask(taskId);
      set({ isLoading: false });
      return (res as any) ?? null;
    } catch (error: any) {
      set({ error: error?.message || '获取任务详情失败', isLoading: false });
      return null;
    }
  },

  createTask: async (data: CreateTaskRequest) => {
    set({ isSubmitting: true, error: null });
    try {
      const newTask = (await habitApi.createTask(data)) as any;
      if (newTask) {
        const tasks = [newTask, ...get().tasks];
        const todayTasks = computeTodayTasks(tasks, get().todayCheckInMap);
        set({ tasks, todayTasks: todayTasks as TodayTaskItem[], isSubmitting: false });
        return newTask;
      }
      set({ isSubmitting: false });
      return null;
    } catch (error: any) {
      set({ error: error?.message || '创建任务失败', isSubmitting: false });
      return null;
    }
  },

  updateTask: async (data: UpdateTaskRequest) => {
    set({ isSubmitting: true, error: null });
    try {
      await habitApi.updateTask(data);
      await get().fetchTasks();
      set({ isSubmitting: false });
      return true;
    } catch (error: any) {
      set({ error: error?.message || '更新任务失败', isSubmitting: false });
      return false;
    }
  },

  pauseTask: async (taskId: number) => {
    set({ isSubmitting: true, error: null });
    try {
      await habitApi.pauseTask(taskId);
      set((s) => ({
        tasks: s.tasks.map(t => t.id === taskId ? { ...t, status: 2 } : t),
        todayTasks: s.todayTasks.map(t => t.id === taskId ? { ...t, status: 2 } : t),
        isSubmitting: false,
      }));
      return true;
    } catch (error: any) {
      set({ error: error?.message || '暂停任务失败', isSubmitting: false });
      return false;
    }
  },

  resumeTask: async (taskId: number) => {
    set({ isSubmitting: true, error: null });
    try {
      await habitApi.resumeTask(taskId);
      set((s) => ({
        tasks: s.tasks.map(t => t.id === taskId ? { ...t, status: 1 } : t),
        isSubmitting: false,
      }));
      // 重新计算今日任务
      const tasks = get().tasks;
      const todayTasks = computeTodayTasks(tasks, get().todayCheckInMap);
      set({ todayTasks });
      return true;
    } catch (error: any) {
      set({ error: error?.message || '恢复任务失败', isSubmitting: false });
      return false;
    }
  },

  deleteTask: async (taskId: number) => {
    set({ isLoading: true, error: null });
    try {
      await habitApi.deleteTask(taskId);
      set((s) => ({
        tasks: s.tasks.filter(t => t.id !== taskId),
        todayTasks: s.todayTasks.filter(t => t.id !== taskId),
        isLoading: false,
      }));
      return true;
    } catch (error: any) {
      set({ error: error?.message || '删除任务失败', isLoading: false });
      return false;
    }
  },

  checkIn: async (taskId: number) => {
    set({ isSubmitting: true, error: null });
    try {
      await habitApi.checkIn(taskId);
      const newMap: Record<number, CheckInStatus> = { ...get().todayCheckInMap, [taskId]: 'completed' };
      const todayTasks = computeTodayTasks(get().tasks, newMap);
      set({ todayCheckInMap: newMap, todayTasks, isSubmitting: false });
      return true;
    } catch (error: any) {
      set({ error: error?.message || '打卡失败', isSubmitting: false });
      return false;
    }
  },

  sortTasks: async (taskIds: number[]) => {
    try {
      await habitApi.sortTasks({ taskIds });
      // 更新本地 sortOrder
      set((s) => ({
        tasks: taskIds
          .map((id, idx) => {
            const t = s.tasks.find(x => x.id === id);
            return t ? { ...t, sortOrder: idx } : null;
          })
          .filter(Boolean) as TaskListItem[],
      }));
      return true;
    } catch {
      return false;
    }
  },

  setCurrentTask: (task) => set({ currentTask: task }),

  clearError: () => set({ error: null }),

  reset: () => set({
    ...initialState,
    remindedToday: new Set<number>(),
    lastRemindAt: {},
  }),

  /** 发送提醒并记录到历史 */
  sendReminder: async (taskId: number, childId?: number) => {
    set({ isSubmitting: true, error: null });
    try {
      const req: SendReminderRequest = { taskId, childId, channel: 'both' };
      const result = await habitApiV2.sendReminder(req);

      if (result.success) {
        // 记录提醒时间
        const newRemindedToday = new Set(get().remindedToday);
        newRemindedToday.add(taskId);
        const newLastRemindAt = { ...get().lastRemindAt, [taskId]: Date.now() };
        set({ remindedToday: newRemindedToday, lastRemindAt: newLastRemindAt, isSubmitting: false });
        return true;
      } else {
        set({ error: result.message ?? '提醒发送失败', isSubmitting: false });
        return false;
      }
    } catch (error: any) {
      set({ error: error?.message ?? '提醒发送失败', isSubmitting: false });
      return false;
    }
  },

  /** 检查任务今日是否已提醒 */
  isRemindedToday: (taskId: number) => {
    const lastRemind = get().lastRemindAt[taskId];
    if (!lastRemind) return false;
    // 检查是否是今天提醒的
    const remindDate = new Date(lastRemind).toDateString();
    const today = new Date().toDateString();
    return remindDate === today;
  },

  /** 重置每日提醒记录 */
  resetDailyReminders: () => {
    set({ remindedToday: new Set<number>(), lastRemindAt: {} });
  },
  /** 设置连续打卡天数 */
  setStreakDay: (days: number) => set({ streakDay: days }),

  // ============ 派生方法 ============
  getTodayProgress: () => {
    const { todayTasks } = get();
    const total = todayTasks.length;
    const completed = todayTasks.filter(t => t.checkInStatus === 'completed').length;
    return { completed, total };
  },

  /** 月统计：当前 tasks 数视为总天数；completedDays 按任务进度粗略估计（按 stay 周期 presence） */
  getMonthlyStats: () => {
    const { tasks } = get();
    const totalDays = tasks.length;
    const completedDays = tasks.filter(t => t.status === 1).length;
    return { totalDays, completedDays };
  },

  getHabitById: (id: number) => {
    return get().tasks.find(t => t.id === id);
  },
}));

/** 根据 repeatRule 过滤今日应完成任务，并合并打卡状态 */
function computeTodayTasks(
  tasks: TaskListItem[],
  checkInMap: Record<number, CheckInStatus>,
): TodayTaskItem[] {
  return tasks
    .filter(t => isTaskDueToday(t))
    .map(t => ({
      ...t,
      checkInStatus: checkInMap[t.id] ?? 'pending',
    }));
}
