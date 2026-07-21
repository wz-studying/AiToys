/**
 * 儿童档案相关API接口
 */

import { apiClient } from './client';
import type {
  ApiResponse,
  ApiListResponse,
} from '@/types';

// 儿童性别枚举
export type ChildGender = 1 | 2 | 3; // 1-男 2-女 3-其他

// 儿童状态枚举
export type ChildStatus = 1 | 2 | 3; // 1-正常 2-临时停用 3-归档

// 创建儿童请求
export interface CreateChildRequest {
  childName: string;
  birthDate?: string;
  gender?: ChildGender;
  personality?: string;
}

// 更新儿童请求
export interface UpdateChildRequest {
  id: number;
  childName?: string;
  birthDate?: string;
  gender?: ChildGender;
  personality?: string;
  status?: ChildStatus;
}

// 儿童列表项响应
export interface ChildListItem {
  id: number;
  childName: string;
  birthDate?: string;
  gender?: ChildGender;
  age?: number;
  avatar?: string;
  personality?: string;
  status: ChildStatus;
  boundDevices: number;
  createdAt: string;
  updatedAt: string;
}

// 儿童详情响应
export interface ChildDetail {
  id: number;
  userId: number;
  childName: string;
  birthDate?: string;
  gender?: ChildGender;
  avatar?: string;
  personality?: string;
  status: ChildStatus;
  createdAt: string;
  updatedAt: string;
}

// 获取性别标签
export function getGenderLabel(gender: ChildGender | undefined): string {
  switch (gender) {
    case 1: return '男';
    case 2: return '女';
    case 3: return '其他';
    default: return '未知';
  }
}

// 获取状态标签
export function getStatusLabel(status: ChildStatus): string {
  switch (status) {
    case 1: return '正常';
    case 2: return '停用';
    case 3: return '归档';
    default: return '未知';
  }
}

// 根据出生日期计算年龄
export function calculateAge(birthDate: string | undefined): number {
  if (!birthDate) return 0;
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export const childApi = {
  /** 获取当前用户的儿童列表 */
  getChildren: (userId?: number) =>
    apiClient.get<ApiListResponse<ChildListItem>>(userId ? `/children/user/${userId}` : '/children/user/0'),

  /** 获取儿童详情 */
  getChild: (childId: number) =>
    apiClient.get<ApiResponse<ChildDetail>>(`/children/${childId}`),

  /** 创建儿童档案 */
  createChild: (data: CreateChildRequest) =>
    apiClient.post<ApiResponse<ChildDetail>>('/children', data),

  /** 更新儿童档案 */
  updateChild: (data: UpdateChildRequest) =>
    apiClient.put<ApiResponse<void>>(`/children/${data.id}`, data),

  /** 删除儿童档案 */
  deleteChild: (childId: number) =>
    apiClient.delete<ApiResponse<void>>(`/children/${childId}`),

  /** 获取用户的儿童列表（按用户ID） */
  getUserChildren: (userId: number) =>
    apiClient.get<ApiListResponse<ChildListItem>>(`/children/user/${userId}`),
};
