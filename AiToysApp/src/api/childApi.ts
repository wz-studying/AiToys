/**
 * 儿童档案相关API接口
 */

import { apiClient } from './clientApi';

// 儿童性别枚举
export type ChildGender = 1 | 2 | 3; // 1-男 2-女 3-其他

// 儿童状态枚举
export type ChildStatus = 1 | 2 | 3; // 1-正常 2-临时停用 3-归档

// 创建儿童请求
export interface CreateChildRequest {
  userId?: number;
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
  avatar?: string;
  preferredVoice?: 'gentle_sister' | 'honest_bear' | 'lively_boy' | 'warm_mother';
  wakeWord?: string;
  emotionAlertEnabled?: 0 | 1;
}

// 儿童列表项响应（与后端 child_info 表字段对齐）
export interface ChildListItem {
  id: number;
  userId?: number;
  childName: string;
  birthDate?: string;
  gender?: ChildGender;
  age?: number;
  avatar?: string;
  personality?: string;
  status: ChildStatus;
  preferredVoice?: 'gentle_sister' | 'honest_bear' | 'lively_boy' | 'warm_mother';
  wakeWord?: string;
  emotionAlertEnabled?: 0 | 1;
  boundDevices?: number;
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
  preferredVoice?: 'gentle_sister' | 'honest_bear' | 'lively_boy' | 'warm_mother';
  wakeWord?: string;
  emotionAlertEnabled?: 0 | 1;
  createdAt: string;
  updatedAt: string;
}

/** 偏好音色标签映射 */
export const VOICE_OPTIONS: {
  value: NonNullable<ChildDetail['preferredVoice']>;
  label: string;
  emoji: string;
}[] = [
  { value: 'gentle_sister', label: '温柔姐姐', emoji: '👩‍🦰' },
  { value: 'honest_bear', label: '憨厚小熊', emoji: '🐻' },
  { value: 'lively_boy', label: '活泼男孩', emoji: '🧒' },
  { value: 'warm_mother', label: '温暖妈妈', emoji: '👩' },
];

export function getVoiceLabel(
  v: ChildDetail['preferredVoice'] | undefined
): string {
  return VOICE_OPTIONS.find((o) => o.value === v)?.label ?? '温柔姐姐';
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

// 根据出生日期计算月龄（0~11 月），半月为基准四舍五入
// 例：满 6 月 0~14 天 -> 6 月；满 6 月 15~29 天 -> 7 月
export function calculateMonths(birthDate: string | undefined): number {
  if (!birthDate) return 0;
  const birth = new Date(birthDate);
  const today = new Date();
  if (Number.isNaN(birth.getTime()) || birth.getTime() > today.getTime()) return 0;

  let months =
    (today.getFullYear() - birth.getFullYear()) * 12 +
    (today.getMonth() - birth.getMonth());

  // 用日期对齐计算"过了完整 N 月之后的余天数"
  const lastMonthAnchor = new Date(birth.getFullYear(), birth.getMonth() + months, birth.getDate());
  if (lastMonthAnchor > today) {
    // 出现月末天数不足回退（如 1/31 + 1 月 = 3/3），把月份向下修正
    months -= 1;
  }
  const anchor = new Date(birth.getFullYear(), birth.getMonth() + months, birth.getDate());
  const extraDays = Math.floor((today.getTime() - anchor.getTime()) / 86400000);

  // 半月（15 天）为基准四舍五入
  if (extraDays >= 15) months += 1;
  if (months < 0) months = 0;
  return months;
}

// 格式化为"X 岁"或"X 月"显示文案
export function formatAge(birthDate: string | undefined): string {
  if (!birthDate) return '未填生日';
  const years = calculateAge(birthDate);
  if (years >= 1) return `${years} 岁`;
  return `${calculateMonths(birthDate)} 月`;
}

export const childApi = {
  /** 获取当前用户的儿童列表 */
  getChildren: (userId?: number) =>
    apiClient.get<ChildListItem[]>(userId ? `/children/user/${userId}` : '/children/user/0'),

  /** 获取儿童详情 */
  getChild: (childId: number) =>
    apiClient.get<ChildDetail>(`/children/${childId}`),

  /** 创建儿童档案 */
  createChild: (data: CreateChildRequest) =>
    apiClient.post<ChildDetail>('/children', data),

  /** 更新儿童档案 */
  updateChild: (data: UpdateChildRequest) =>
    apiClient.put<void>(`/children/${data.id}`, data),

  /** 删除儿童档案 */
  deleteChild: (childId: number) =>
    apiClient.delete<void>(`/children/${childId}`),

  /**
   * 上传头像
   * 接收 RN 文件对象 / web File / base64 字符串 / blob
   * 返回 { url } 即可用作 child.avatar
   */
  uploadAvatar: async (
    file: { uri: string; name?: string; type?: string } | File | string
  ): Promise<string | null> => {
    try {
      // web 端用 FormData + File
      const form = new FormData();
      if (typeof File !== 'undefined' && file instanceof File) {
        form.append('file', file);
      } else if (typeof file === 'string') {
        // base64 或 url
        form.append('file', file);
      } else {
        const f = file as { uri: string; name?: string; type?: string };
        // RN 端 FormData 接受 { uri, name, type } 对象
        form.append('file', {
          uri: f.uri,
          name: f.name || `avatar-${Date.now()}.jpg`,
          type: f.type || 'image/jpeg',
        } as any);
      }
      const token = (await import('./clientApi')).getAuthToken?.();
      const baseUrl =
        (await import('./clientApi')).API_BASE_URL ||
        'http://localhost:8080/api/v1';
      const res = await fetch(`${baseUrl}/upload/avatar`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: form as any,
      });
      const json = await res.json();
      if (json?.code === 0 && json.data?.url) return json.data.url as string;
      if (json?.code === 0 && json?.data) return String(json.data);
      return null;
    } catch (e) {
      console.error('[childApi.uploadAvatar] error', e);
      return null;
    }
  },

  /** 获取用户的儿童列表（按用户ID） */
  getUserChildren: (userId: number) =>
    apiClient.get<ChildListItem[]>(`/children/user/${userId}`),
};
