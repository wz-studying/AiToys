/**
 * 习惯打卡相关 API 接口
 */

import { apiClient } from './clientApi';
import type { ApiResponse, ApiListResponse } from '@/types';

/** 任务状态：1-启用 2-暂停 3-作废 */
export type TaskStatus = 1 | 2 | 3;

/** 重复类型：1-每天 2-每周 3-每月 */
export type RepeatType = 1 | 2 | 3;

/** 打卡状态：completed-已完成 pending-待打卡 missed-未完成 */
export type CheckInStatus = 'completed' | 'pending' | 'missed';

/** 任务列表项（与后端 /tasks 接口字段一致） */
export interface TaskListItem {
  id: number;
  childId: number;
  childName?: string;
  taskName: string;
  taskDesc?: string;
  remindTime?: string;    // HH:mm:ss
  repeatType: RepeatType;
  repeatDays: number[];   // [0-6] 0=周日
  rewardPoints: number;
  sortOrder: number;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

/** 创建任务请求 */
export interface CreateTaskRequest {
  childId: number;
  taskName: string;
  taskDesc?: string;
  remindTime?: string;
  repeatType?: RepeatType;
  repeatDays?: number[];
  rewardPoints?: number;
  sortOrder?: number;
}

/** 更新任务请求 */
export interface UpdateTaskRequest {
  id: number;
  taskName?: string;
  taskDesc?: string;
  remindTime?: string;
  repeatType?: RepeatType;
  repeatDays?: number[];
  rewardPoints?: number;
  sortOrder?: number;
  status?: TaskStatus;
}

/** 今日任务项（带打卡状态） */
export interface TodayTaskItem extends TaskListItem {
  checkInStatus: CheckInStatus;
  completedAt?: string;
}

/** 排序请求 */
export interface SortTasksRequest {
  taskIds: number[];
}

/** 打卡记录 */
export interface CheckInRecord {
  id: number;
  taskId: number;
  taskName?: string;
  completeDate: string;
  isFinish: boolean;
  finishTime?: string;
  createdAt: string;
}

// ============ 新增类型 ============

/** 今日打卡汇总 */
export interface TodaySummary {
  childId: number;
  date: string;
  totalDue: number;
  completedCount: number;
  completionRate: number;
  totalPoints: number;
  completedTaskIds: number[];
}

/** 日历日项 */
export interface CalendarDay {
  day: number;
  date: string;
  isCompleted: boolean;
  isToday: boolean;
  isCurrentMonth: boolean;
}

/** 月历响应 */
export interface MonthCalendar {
  year: number;
  month: number;
  days: CalendarDay[];
}

// ============ 辅助函数 ============

export function getRepeatTypeLabel(type_: RepeatType): string {
  switch (type_) {
    case 1: return '每天';
    case 2: return '每周';
    case 3: return '每月';
    default: return '未知';
  }
}

export function getRepeatDaysLabel(days: number[]): string {
  if (!days || days.length === 0) return '未设置';
  if (days.length === 7) return '每天';
  const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return days.map(d => dayNames[d] ?? `周${d}`).join('、');
}

export function getTaskStatusLabel(status: TaskStatus): string {
  switch (status) {
    case 1: return '启用';
    case 2: return '暂停';
    case 3: return '作废';
    default: return '未知';
  }
}

/** 判断某任务今日是否应执行 */
export function isTaskDueToday(task: TaskListItem): boolean {
  if (task.status !== 1) return false;
  const now = new Date();
  const weekday = now.getDay(); // 0=周日
  switch (task.repeatType) {
    case 1: // 每天
      return true;
    case 2: // 每周
      return task.repeatDays.includes(weekday);
    case 3: // 每月
      return now.getDate() === 1; // 每月1号
    default:
      return false;
  }
}

// ============ API 导出 ============

export const habitApi = {
  /** 创建任务 */
  createTask: (data: CreateTaskRequest) =>
    apiClient.post<ApiResponse<TaskListItem>>('/tasks', data),

  /** 获取任务详情 */
  getTask: (taskId: number) =>
    apiClient.get<ApiResponse<TaskListItem>>(`/tasks/${taskId}`),

  /** 更新任务 */
  updateTask: (data: UpdateTaskRequest) =>
    apiClient.put<ApiResponse<void>>(`/tasks/${data.id}`, data),

  /** 暂停任务 */
  pauseTask: (taskId: number) =>
    apiClient.post<ApiResponse<void>>(`/tasks/${taskId}/pause`),

  /** 恢复任务 */
  resumeTask: (taskId: number) =>
    apiClient.post<ApiResponse<void>>(`/tasks/${taskId}/resume`),

  /** 删除任务 */
  deleteTask: (taskId: number) =>
    apiClient.delete<ApiResponse<void>>(`/tasks/${taskId}`),

  /** 批量排序 */
  sortTasks: (data: SortTasksRequest) =>
    apiClient.post<ApiResponse<void>>('/tasks/sort', data),

  /** 获取任务列表 */
  getTasks: (childId?: number) => {
    if (childId) {
      return apiClient.get<ApiListResponse<TaskListItem>>('/tasks', { childId: String(childId) });
    }
    return apiClient.get<ApiListResponse<TaskListItem>>('/tasks');
  },

  /** 获取儿童活跃任务 */
  getActiveTasks: (childId: number) =>
    apiClient.get<ApiListResponse<TaskListItem>>(`/tasks/child/${childId}/active`),

  /** 打卡 */
  checkIn: (taskId: number) =>
    apiClient.post<ApiResponse<CheckInRecord>>('/records/check-in', { taskId }),

  /** 获取打卡记录 */
  getTaskRecords: (taskId: number, page = 1, pageSize = 30) =>
    apiClient.get<{ list: CheckInRecord[]; total: number }>(
      `/records/task/${taskId}`,
      { page: String(page), pageSize: String(pageSize) }
    ),

  /** 获取今日打卡汇总 */
  getTodaySummary: (childId: number) =>
    apiClient.get<ApiResponse<TodaySummary>>('/records/today-summary', { childId: String(childId) }),

  /** 获取月历打卡数据 */
  getMonthCalendar: (childId: number, year: number, month: number) =>
    apiClient.get<ApiResponse<MonthCalendar>>(
      `/records/calendar/${year}/${month}`,
      { childId: String(childId) }
    ),
};
