/**
 * 习惯打卡状态管理
 */

import { create } from 'zustand';
import { habitApi, type TaskListItem, type CreateTaskRequest, type UpdateTaskRequest } from '@/api/habit';

interface HabitState {
  // 状态
  tasks: TaskListItem[];
  todayTasks: TaskListItem[];
  currentTask: TaskListItem | null;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;

  // 操作
  fetchTasks: (childId?: number) => Promise<void>;
  fetchTask: (taskId: number) => Promise<TaskListItem | null>;
  createTask: (data: CreateTaskRequest) => Promise<TaskListItem | null>;
  updateTask: (data: UpdateTaskRequest) => Promise<boolean>;
  pauseTask: (taskId: number) => Promise<boolean>;
  resumeTask: (taskId: number) => Promise<boolean>;
  deleteTask: (taskId: number) => Promise<boolean>;
  checkIn: (taskId: number) => Promise<boolean>;
  setCurrentTask: (task: TaskListItem | null) => void;
  clearError: () => void;
}

export const useHabitStore = create<HabitState>((set, get) => ({
  tasks: [],
  todayTasks: [],
  currentTask: null,
  isLoading: false,
  isSubmitting: false,
  error: null,

  fetchTasks: async (childId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await habitApi.getTasks(childId);
      set({
        tasks: res.list || [],
        todayTasks: (res.list || []).filter(t => t.status === 1),
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.message || '获取任务列表失败',
        isLoading: false
      });
    }
  },

  fetchTask: async (taskId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await habitApi.getTask(taskId);
      set({ isLoading: false });
      return res.data;
    } catch (error: any) {
      set({
        error: error.message || '获取任务详情失败',
        isLoading: false
      });
      return null;
    }
  },

  createTask: async (data) => {
    set({ isSubmitting: true, error: null });
    try {
      const res = await habitApi.createTask(data);
      if (res.data) {
        await get().fetchTasks(data.childId);
        set({ isSubmitting: false });
        return res.data;
      }
      set({ isSubmitting: false });
      return null;
    } catch (error: any) {
      set({
        error: error.message || '创建任务失败',
        isSubmitting: false
      });
      return null;
    }
  },

  updateTask: async (data) => {
    set({ isSubmitting: true, error: null });
    try {
      await habitApi.updateTask(data);
      await get().fetchTasks();
      set({ isSubmitting: false });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '更新任务失败',
        isSubmitting: false
      });
      return false;
    }
  },

  pauseTask: async (taskId) => {
    set({ isSubmitting: true, error: null });
    try {
      await habitApi.pauseTask(taskId);
      await get().fetchTasks();
      set({ isSubmitting: false });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '暂停任务失败',
        isSubmitting: false
      });
      return false;
    }
  },

  resumeTask: async (taskId) => {
    set({ isSubmitting: true, error: null });
    try {
      await habitApi.resumeTask(taskId);
      await get().fetchTasks();
      set({ isSubmitting: false });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '恢复任务失败',
        isSubmitting: false
      });
      return false;
    }
  },

  deleteTask: async (taskId) => {
    set({ isLoading: true, error: null });
    try {
      await habitApi.deleteTask(taskId);
      const { tasks } = get();
      set({
        tasks: tasks.filter(t => t.id !== taskId),
        isLoading: false
      });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '删除任务失败',
        isLoading: false
      });
      return false;
    }
  },

  checkIn: async (taskId) => {
    set({ isSubmitting: true, error: null });
    try {
      await habitApi.checkIn({ taskId });
      set({ isSubmitting: false });
      return true;
    } catch (error: any) {
      set({
        error: error.message || '打卡失败',
        isSubmitting: false
      });
      return false;
    }
  },

  setCurrentTask: (task) => set({ currentTask: task }),

  clearError: () => set({ error: null }),
}));
