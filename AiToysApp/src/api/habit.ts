/**
 * 习惯打卡相关API接口
 */

import { apiClient } from './client';
import type {
  ApiResponse,
  ApiListResponse,
  ApiPageResponse,
} from '@/types';

// 任务状态
export type TaskStatus = 1 | 2 | 3; // 1-正常启用 2-临时暂停 3-作废

// 重复类型
export type RepeatType = 1 | 2 | 3; // 1-每天 2-每周 3-每月

// 创建任务请求
export interface CreateTaskRequest {
  childId: number;
  taskName: string;
  taskDesc?: string;
  remindTime?: string; // HH:mm:ss 格式
  repeatType?: RepeatType;
  repeatDays?: number[]; // 如 [1,3,5] 表示周一、三、五
  rewardPoints?: number;
  sortOrder?: number;
}

// 更新任务请求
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

// 打卡请求
export interface CheckInRequest {
  taskId: number;
}

// 任务列表项响应
export interface TaskListItem {
  id: number;
  childId: number;
  childName?: string;
  taskName: string;
  taskDesc?: string;
  remindTime?: string;
  repeatType: RepeatType;
  repeatDays: number[];
  rewardPoints: number;
  sortOrder: number;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

// 打卡记录响应
export interface CheckInRecord {
  id: number;
  taskId: number;
  taskName?: string;
  completeDate: string;
  isFinish: boolean;
  finishTime?: string;
  createdAt: string;
}

// 获取重复类型标签
export function getRepeatTypeLabel(type: RepeatType): string {
  switch (type) {
    case 1: return '每天';
    case 2: return '每周';
    case 3: return '每月';
    default: return '未知';
  }
}

// 获取重复天数标签
export function getRepeatDaysLabel(days: number[]): string {
  if (!days || days.length === 0) return '未设置';
  if (days.length === 7) return '每天';
  const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return days.map(d => dayNames[d] || `周${d}`).join('、');
}

// 获取任务状态标签
export function getTaskStatusLabel(status: TaskStatus): string {
  switch (status) {
    case 1: return '启用';
    case 2: return '暂停';
    case 3: return '作废';
    default: return '未知';
  }
}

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

  /** 获取任务列表 */
  getTasks: (childId?: number) => {
    const params = childId ? { childId } : {};
    return apiClient.get<ApiListResponse<TaskListItem>>('/tasks', params);
  },

  /** 获取儿童活跃任务 */
  getActiveTasks: (childId: number) =>
    apiClient.get<ApiListResponse<TaskListItem>>(`/tasks/child/${childId}/active`),

  /** 打卡 */
  checkIn: (data: CheckInRequest) =>
    apiClient.post<ApiResponse<CheckInRecord>>('/records/check-in', data),

  /** 获取打卡记录 */
  getTaskRecords: (taskId: number, page = 1, pageSize = 30) =>
    apiClient.get<ApiPageResponse<CheckInRecord>>(`/records/task/${taskId}`, { page, pageSize }),
};
