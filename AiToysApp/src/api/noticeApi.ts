/**
 * 通知预警相关API接口
 */

import { apiClient } from './clientApi';
import type {
  ApiResponse,
  ApiPageResponse,
  Notice,
  NoticeQuery,
  MarkReadRequest,
  CreateNoticeRequest,
  NoticeStats,
  UnreadCount,
} from '@/types';

export const noticeApi = {
  /** 获取通知列表 */
  getNotices: (query: NoticeQuery) =>
    apiClient.get<ApiPageResponse<Notice>>('/notices', query as Record<string, string | number>),

  /** 获取通知详情 */
  getNotice: (noticeId: string) =>
    apiClient.get<ApiResponse<Notice>>(`/notices/${noticeId}`),

  /** 标记已读 */
  markRead: (data: MarkReadRequest) =>
    apiClient.post<ApiResponse<void>>('/notices/mark-read', data),

  /** 全部标记已读 */
  markAllRead: (childId?: string) =>
    apiClient.post<ApiResponse<void>>('/notices/mark-all-read', { childId }),

  /** 删除通知 */
  deleteNotice: (noticeId: string) =>
    apiClient.delete<ApiResponse<void>>(`/notices/${noticeId}`),

  /** 获取通知统计 */
  getStats: () =>
    apiClient.get<ApiResponse<NoticeStats>>('/notices/stats'),

  /** 获取未读数 */
  getUnreadCount: () =>
    apiClient.get<ApiResponse<UnreadCount>>('/notices/unread-count'),

  /** 创建通知（管理员/系统） */
  createNotice: (data: CreateNoticeRequest) =>
    apiClient.post<ApiResponse<Notice>>('/notices', data),
};
