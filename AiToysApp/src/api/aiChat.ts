/**
 * AI 对话相关 API 接口
 *
 * 与后端 AiToysApi 路由对齐（v1）：
 *   POST   /sessions                  创建会话（必填 childId、deviceId）
 *   GET    /sessions/:id              会话详情
 *   PUT    /sessions/:id              更新会话（title / modelName / promptVersion）
 *   DELETE /sessions/:id              删除会话
 *   POST   /sessions/:id/end          结束会话
 *   GET    /sessions/child/:childId   儿童会话列表
 *   GET    /sessions?childId=&limit=  分页会话列表
 *
 *   POST   /messages                  发送/持久化一条消息
 *   GET    /messages/session/:sessionId  会话消息列表
 */

import { apiClient } from './client';
import type {
  ApiResponse,
  ChatMessage,
  ChatConversation,
} from '@/types';

// 后端 ChatSessionDOEntity JSON 字段
export interface ChatSessionRaw {
  id: number | string;
  childId: number;
  deviceId: number;
  title?: string | null;
  modelName?: string | null;
  promptVersion?: string | null;
  endedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * 把后端原始会话响应转为前端 ChatConversation。
 * 后端响应不带 lastMessage/unreadCount/deviceName，前端用空值兜底。
 */
function toConversation(raw: ChatSessionRaw): ChatConversation {
  return {
    id: String(raw.id),
    childId: String(raw.childId),
    childName: '', // 由前端根据 children 列表补
    deviceId: String(raw.deviceId),
    deviceName: undefined, // 由前端根据 devices 列表补
    title: raw.title ?? undefined,
    modelName: raw.modelName ?? undefined,
    promptVersion: raw.promptVersion ?? undefined,
    lastMessage: undefined,
    lastMessageAt: undefined,
    unreadCount: 0,
    createdAt: raw.createdAt,
  };
}

// ---------- 会话 ----------

export interface CreateSessionRequest {
  childId: number | string;
  deviceId: number | string;
  title?: string;
  modelName?: string;
  promptVersion?: string;
}

export interface UpdateSessionRequest {
  title?: string;
  modelName?: string;
  promptVersion?: string;
}

export const sessionApi = {
  /** 创建会话（必填 childId、deviceId） */
  createSession: async (
    data: CreateSessionRequest,
  ): Promise<ChatConversation> => {
    const raw = await apiClient.post<ChatSessionRaw>('/sessions', {
      childId: data.childId,
      deviceId: data.deviceId,
      title: data.title,
      modelName: data.modelName,
      promptVersion: data.promptVersion,
    });
    return toConversation(raw);
  },

  /** 获取会话详情 */
  getSession: async (id: string | number): Promise<ChatConversation> => {
    const raw = await apiClient.get<ChatSessionRaw>(`/sessions/${id}`);
    return toConversation(raw);
  },

  /** 更新会话 */
  updateSession: (
    id: string | number,
    data: UpdateSessionRequest,
  ) => apiClient.put<ApiResponse<void>>(`/sessions/${id}`, data),

  /** 删除会话 */
  deleteSession: (id: string | number) =>
    apiClient.delete<ApiResponse<void>>(`/sessions/${id}`),

  /** 结束会话 */
  endSession: (id: string | number) =>
    apiClient.post<ApiResponse<void>>(`/sessions/${id}/end`),

  /** 获取儿童会话列表 */
  getChildSessions: async (
    childId: string | number,
    limit = 20,
  ): Promise<ChatConversation[]> => {
    const list = await apiClient.get<ChatSessionRaw[]>(
      `/sessions/child/${childId}`,
      { limit },
    );
    return (Array.isArray(list) ? list : []).map(toConversation);
  },
};

// ---------- 消息 ----------

export interface SendMessageRequest {
  sessionId: number | string;
  sender: 'user' | 'ai' | 'system';
  content: string;
  isRead?: boolean;
  metadata?: Record<string, unknown>;
}

export interface ChatMessageRaw {
  id: number | string;
  sessionId: number;
  sender: 'user' | 'ai' | 'system';
  content: string;
  isRead?: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

function toMessage(raw: ChatMessageRaw): ChatMessage {
  return {
    id: String(raw.id),
    conversationId: String(raw.sessionId),
    sender: raw.sender,
    content: raw.content,
    createdAt: raw.createdAt,
    isRead: raw.isRead ?? false,
    metadata: raw.metadata as ChatMessage['metadata'],
  };
}

export const messageApi = {
  /** 发送消息（持久化到后端） */
  sendMessage: async (data: SendMessageRequest): Promise<ChatMessage> => {
    const raw = await apiClient.post<ChatMessageRaw>('/messages', data);
    return toMessage(raw);
  },

  /** 获取会话消息列表 */
  getSessionMessages: async (
    sessionId: string | number,
  ): Promise<ChatMessage[]> => {
    const list = await apiClient.get<ChatMessageRaw[]>(
      `/messages/session/${sessionId}`,
    );
    return (Array.isArray(list) ? list : []).map(toMessage);
  },

  /** 删除消息 */
  deleteMessage: (id: string | number) =>
    apiClient.delete<ApiResponse<void>>(`/messages/${id}`),
};

/**
 * 旧命名空间 chatApi — 兼容旧代码引用。
 * 新代码请直接用 sessionApi / messageApi。
 */
export const chatApi = {
  initChat: () => {
    throw new Error(
      'chatApi.initChat 已废弃：后端未实现 AI 对话初始化接口。请改用 sessionApi.getChildSessions + messageApi.getSessionMessages。',
    );
  },
  sendMessage: messageApi.sendMessage,
  getHistory: messageApi.getSessionMessages,
  getConversations: sessionApi.getChildSessions,
  clearHistory: (id: string) =>
    sessionApi.endSession(id).then(() => undefined),
  deleteSession: sessionApi.deleteSession,
  getRecommendedTopics: () => Promise.resolve([] as string[]),
};
