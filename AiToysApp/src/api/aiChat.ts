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

  /**
   * 规范端点：GET /chat/sessions?child_id=&page=&size=&start_date=
   * 后端未实现时回退到 /sessions/child/:childId
   */
  getSessionsPaged: async (params: {
    childId: number | string;
    page?: number;
    size?: number;
    startDate?: string;
  }): Promise<SessionListPage> => {
    try {
      const r: any = await apiClient.get<SessionListPage | { list: any[]; total: number; page: number; size: number }>(
        '/chat/sessions',
        {
          child_id: String(params.childId),
          page: params.page ?? 1,
          size: params.size ?? 20,
          start_date: params.startDate,
        } as any,
      );
      const data: any = (r as any).data ?? r;
      return {
        list: data?.list || [],
        total: Number(data?.total ?? 0),
        page: Number(data?.page ?? 1),
        size: Number(data?.size ?? params.size ?? 20),
      };
    } catch {
      // 回退：拿到列表后用 messageCount 默认 0
      const list = await sessionApi.getChildSessions(params.childId, (params.page ?? 1) * (params.size ?? 20));
      const page = params.page ?? 1;
      const size = params.size ?? 20;
      const start = (page - 1) * size;
      const slice = list.slice(start, start + size).map((c) => ({
        id: c.id,
        title: c.title ?? null,
        deviceName: c.deviceName,
        messageCount: undefined,
        createdAt: c.createdAt,
        updatedAt: undefined,
      }));
      return {
        list: slice,
        total: list.length,
        page,
        size,
      };
    }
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

/**
 * 规范要求的消息字段（兼容规范端点 /chat/sessions/{id}/messages）
 */
export interface ExtendedMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  audioUrl?: string;
  audioDuration?: number;
  createdAt: string;
}

export interface SessionListItem {
  id: string;
  title?: string | null;
  deviceName?: string;
  messageCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface SessionListPage {
  list: SessionListItem[];
  total: number;
  page: number;
  size: number;
}

export interface SessionDetailPage {
  session: {
    id: string;
    title?: string | null;
    deviceId?: number;
    childId?: number;
    createdAt: string;
  };
  messages: ExtendedMessage[];
  total: number;
  page: number;
  size: number;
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

  /**
   * 规范端点：GET /chat/sessions/{id}/messages?page=&size=
   * 反向分页（最新在前），所以把 page=1 当最新一组
   */
  getSessionDetailPaged: async (
    sessionId: string | number,
    params: { page?: number; size?: number } = {},
  ): Promise<SessionDetailPage> => {
    try {
      const r: any = await apiClient.get<SessionDetailPage | any>(
        `/chat/sessions/${sessionId}/messages`,
        { page: params.page ?? 1, size: params.size ?? 20 } as any,
      );
      const data: any = (r as any).data ?? r;
      return {
        session: data?.session ?? {
          id: String(sessionId),
          createdAt: new Date().toISOString(),
        },
        messages: data?.messages || [],
        total: Number(data?.total ?? 0),
        page: Number(data?.page ?? 1),
        size: Number(data?.size ?? params.size ?? 20),
      };
    } catch {
      // 回退：旧接口，返回简单包装
      const raw = await sessionApi.getSession(sessionId);
      const msgs = await messageApi.getSessionMessages(sessionId);
      return {
        session: {
          id: raw.id,
          title: raw.title,
          deviceId: raw.deviceId ? Number(raw.deviceId) : undefined,
          childId: raw.childId ? Number(raw.childId) : undefined,
          createdAt: raw.createdAt,
        },
        messages: msgs.map((m) => ({
          id: m.id,
          sessionId: m.conversationId,
          role: m.sender === 'ai' ? 'assistant' : m.sender,
          content: m.content,
          createdAt: m.createdAt,
        })),
        total: msgs.length,
        page: 1,
        size: msgs.length || 20,
      };
    }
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
