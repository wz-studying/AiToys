/**
 * AI对话相关API接口
 */

import { apiClient } from './client';
import type {
  ApiResponse,
  SendMessageRequest,
  SendMessageResponse,
  InitChatRequest,
  InitChatResponse,
  ChatMessage,
  ChatConversation,
} from '@/types';

export const chatApi = {
  /** 初始化对话上下文 */
  initChat: (data: InitChatRequest) =>
    apiClient.post<ApiResponse<InitChatResponse>>('/ai/init', data),

  /** 发送消息 */
  sendMessage: (data: SendMessageRequest) =>
    apiClient.post<ApiResponse<SendMessageResponse>>('/ai/chat', data),

  /** 获取对话历史 */
  getHistory: (conversationId: string, page = 1, pageSize = 20) =>
    apiClient.get<ApiResponse<{ messages: ChatMessage[]; hasMore: boolean }>>(
      `/ai/history/${conversationId}`,
      { page, pageSize }
    ),

  /** 获取会话列表 */
  getConversations: (childId: string) =>
    apiClient.get<ApiResponse<ChatConversation[]>>(`/ai/conversations/${childId}`),

  /** 清空对话历史 */
  clearHistory: (conversationId: string) =>
    apiClient.delete<ApiResponse<void>>(`/ai/history/${conversationId}`),

  /** 获取AI推荐话题 */
  getRecommendedTopics: (childId: string) =>
    apiClient.get<ApiResponse<{ topics: string[] }>>(`/ai/topics/${childId}`),
};
