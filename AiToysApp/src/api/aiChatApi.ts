/**
 * AI 对话相关 API 接口
 *
 * 规范路径（与后端 AiToysApi 路由对齐）：
 *   GET    /api/chat/sessions                    分页获取会话列表（child_id、page、size、date）
 *   GET    /api/chat/sessions/:id/messages       分页获取会话消息
 *   GET    /api/chat/audio/:id                   获取语音音频文件（Streaming）
 *
 * 兼容端点（项目当前已有，保留供回退使用）：
 *   POST   /sessions                             创建会话（必填 childId、deviceId）
 *   GET    /sessions/:id                         会话详情
 *   PUT    /sessions/:id                         更新会话（title / modelName / promptVersion）
 *   DELETE /sessions/:id                         删除会话
 *   POST   /sessions/:id/end                     结束会话
 *   GET    /sessions/child/:childId              儿童会话列表
 *   POST   /messages                             发送/持久化一条消息
 *   GET    /messages/session/:sessionId          会话消息列表
 *
 * 实际请求路径前缀 = API_BASE_URL（默认 /api/v1）
 *  - 规范路径：fetch(`${API_BASE_URL}/sessions`)
 *  - 兼容路径：fetch(`${API_BASE_URL}/sessions/${id}`)
 */

import { apiClient, API_BASE_URL } from './clientApi';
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
   * 规范端点: GET /api/sessions?child_id=&offset=&limit=
   *
   * 字段映射（前端 ↔ 数据库）：
   *  - title         ↔ chat_session.title
   *  - createdAt     ↔ chat_session.created_at
   *  - messageCount  ↔ COUNT(chat_message.id)（按 session_id 聚合）
   *  - deviceName    ↔ devices.device_name（JOIN devices ON session.device_id）
   *
   * 查询参数（对齐后端 ListSessions → SessionListReq）：
   *  - child_id  必填，儿童 ID
   *  - offset    可选，默认 0
   *  - limit     可选，默认 20，最大 200
   */
  getSessionsPaged: async (params: {
    childId: number | string;
    page?: number;
    size?: number;
    /** YYYY-MM-DD */
    date?: string;
  }): Promise<SessionListPage> => {
    const page = params.page ?? 1;
    const size = params.size ?? 20;
    const offset = (page - 1) * size;
    const limit = size;

    try {
      const r: any = await apiClient.get<SessionListPage | { list: any[]; total: number; page: number; size: number }>(
        '/sessions',
        {
          child_id: String(params.childId),
          offset,
          limit,
        } as any,
      );
      const data: any = (r as any).data ?? r;
      return {
        list: data?.list || [],
        total: Number(data?.total ?? 0),
        page: Number(data?.page ?? page),
        size: Number(data?.size ?? size),
      };
    } catch {
      // 回退：拿到列表后用 messageCount 默认 0
      const list = await sessionApi.getChildSessions(params.childId, limit);
      const start = offset;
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
 *
 * 字段映射（前端字段 ↔ 数据库字段 ↔ 表）：
 *  - id             ↔ id             ↔ chat_message
 *  - sessionId      ↔ session_id     ↔ chat_message
 *  - role           ↔ role           ↔ chat_message
 *  - content        ↔ content        ↔ chat_message
 *  - audioUrl       ↔ audio_url      ↔ chat_message
 *  - audioDuration  ↔ audio_duration ↔ chat_message
 *  - createdAt      ↔ created_at     ↔ chat_message
 */
export interface ExtendedMessage {
  /** 主键（对应 chat_message.id） */
  id: string;
  /** 所属会话（对应 chat_message.session_id） */
  sessionId: string;
  /** 角色（对应 chat_message.role）：user=儿童 / assistant=AI / system=系统 */
  role: 'user' | 'assistant' | 'system';
  /** 消息内容（对应 chat_message.content） */
  content: string;
  /** 语音文件地址（对应 chat_message.audio_url，可空） */
  audioUrl?: string;
  /** 语音时长，秒（对应 chat_message.audio_duration，可空） */
  audioDuration?: number;
  /** 创建时间（对应 chat_message.created_at） */
  createdAt: string;
}

/**
 * Mock 详情响应（snake_case，与后端规范接口格式一致）
 * 用于 GET /chat/sessions/:sessionId/messages
 *
 * 字段映射（前端字段 ↔ 数据库字段 ↔ 表）：
 *  - session.id         ↔ chat_session.id
 *  - session.title      ↔ chat_session.title
 *  - session.device_id  ↔ chat_session.device_id
 *  - session.child_id   ↔ chat_session.child_id
 *  - session.created_at ↔ chat_session.created_at
 *  - messages[*]        ↔ chat_message（每条 id/role/content/audio_url/audio_duration/created_at）
 */
export interface MockSessionDetail {
  session: {
    id: number;
    title: string;
    device_id: number;
    child_id: number;
    created_at: string;
  };
  messages: MockMessage[];
  total: number;
  page: number;
  size: number;
  hasMore: boolean;
}

/**
 * Mock 单条消息（snake_case，与 chat_message 表字段对齐）
 *
 * 字段映射（前端字段 ↔ 数据库字段 ↔ 表）：
 *  - id             ↔ id             ↔ chat_message
 *  - role           ↔ role           ↔ chat_message
 *  - content        ↔ content        ↔ chat_message
 *  - audio_url      ↔ audio_url      ↔ chat_message（可空）
 *  - audio_duration ↔ audio_duration ↔ chat_message（可空，秒）
 *  - created_at     ↔ created_at     ↔ chat_message
 */
export interface MockMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  audio_url?: string | null;
  audio_duration?: number | null;
  created_at: string;
}

export interface SessionListItem {
  /** 主键（对应 chat_session.id） */
  id: string;
  /**
   * 会话标题
   * 数据库字段：chat_session.title
   */
  title?: string | null;
  /**
   * 设备名称
   * 数据库字段：devices.device_name（按 session.device_id JOIN）
   */
  deviceName?: string;
  /**
   * 消息条数
   * 数据库字段：COUNT(chat_message.id) WHERE session_id = chat_session.id
   */
  messageCount?: number;
  /**
   * 创建时间（ISO 字符串）
   * 数据库字段：chat_session.created_at
   */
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

// ===== Mock 数据（snake_case，与后端规范接口格式一致） =====
const MOCK_CONTENTS_USER = [
  '今天在学校交到新朋友了！',
  '他叫什么名字呀？',
  '我们一起踢足球了！',
  '老师表扬我了呢！',
  '午饭吃了红烧肉～',
  '放学后玩了滑梯！',
  '今天学到了一首古诗',
  '画的画送给妈妈了',
];

const MOCK_CONTENTS_AI = [
  '哇！真为你开心！交到新朋友是件很棒的事！',
  '太棒了！你们一起玩了什么？',
  '听起来很有趣呀！',
  '真不错，继续加油哦！',
  '哇，红烧肉很好吃呢！你最喜欢哪道菜？',
  '玩滑梯一定很开心吧！',
  '背古诗很棒呀，能背给妈妈听听吗？',
  '送给妈妈的礼物一定很开心！',
];

function buildMockSessionDetail(sessionId: string, page: number, size: number) {
  const total = 45;
  // 分页约定：page=1 返回"最新 size 条"，page=2 返回"之前 size 条"，以此类推
  // 这样用户进入详情页时直接看到最新消息
  const start = Math.max(0, total - page * size);
  const messages: MockMessage[] = [];

  for (let i = 0; i < size; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= total) continue;
    // 实际 idx 在 latest 区里的位置（0 = 最新）
    const ageRank = total - 1 - idx;
    const isUser = idx % 2 === 0;
    const baseDate = new Date();
    baseDate.setHours(15, 30 + (idx % 30), 0, 0);
    // ageRank 越大（消息越旧），时间越靠前
    baseDate.setMinutes(baseDate.getMinutes() - ageRank);
    messages.push({
      id: idx + 1,
      role: isUser ? 'user' : 'assistant',
      content: isUser
        ? MOCK_CONTENTS_USER[idx % MOCK_CONTENTS_USER.length]
        : MOCK_CONTENTS_AI[idx % MOCK_CONTENTS_AI.length],
      audio_url: isUser ? (idx % 3 === 0 ? `/audio/${sessionId}_${idx}.mp3` : null) : (idx % 2 === 0 ? `/audio/${sessionId}_${idx}.mp3` : null),
      audio_duration: isUser ? (idx % 3 === 0 ? 2 + (idx % 5) : null) : (idx % 2 === 0 ? 3 + (idx % 4) : null),
      created_at: baseDate.toISOString(),
    });
  }

  return {
    session: {
      id: Number(sessionId),
      title: '今天在学校发生了什么？',
      device_id: 1,
      child_id: 1,
      created_at: new Date().toISOString(),
    },
    messages,
    total,
    page,
    size,
    hasMore: start > 0,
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

/**
 * 规范端点：GET /chat/sessions/{id}/messages?page=&size=
 * 响应字段：snake_case（session、messages[*]）
 * 回退时使用用户提供的 mock 数据
 */
getSessionDetailPaged: async (
  sessionId: string | number,
  params: { page?: number; size?: number } = {},
): Promise<SessionDetailPage & { hasMore?: boolean }> => {
  const pageNum = params.page ?? 1;
  const size = params.size ?? 20;

  try {
    const offset = (pageNum - 1) * size;
    const r: any = await apiClient.get<any>(
      `/messages/session/${sessionId}`,
      { limit: size, offset } as any,
    );
    const data: any = (r as any).data ?? r;
    const rawList: any[] = Array.isArray(data)
      ? data
      : (data?.messages || data?.list || []);

    // snake_case → camelCase 映射（兼容后端直接返回数组 或 {messages:[]}）
    const messages: ExtendedMessage[] = rawList.map((m: any) => ({
      id: String(m.id ?? ''),
      sessionId: String(sessionId),
      role: m.role === 'user' || m.role === 'assistant' ? m.role : 'user',
      content: m.content ?? '',
      audioUrl: m.audio_url ?? undefined,
      audioDuration:
        m.audio_duration != null ? Number(m.audio_duration) : undefined,
      createdAt: m.created_at ?? '',
    }));

    return {
      session: {
        id: String(data?.session?.id ?? sessionId),
        title: data?.session?.title ?? null,
        deviceId: data?.session?.device_id
          ? Number(data?.session.device_id)
          : undefined,
        childId: data?.session?.child_id
          ? Number(data?.session.child_id)
          : undefined,
        createdAt: data?.session?.created_at ?? new Date().toISOString(),
      },
      messages,
      total: Number(data?.total ?? messages.length),
      page: Number(data?.page ?? pageNum),
      size: Number(data?.size ?? size),
      hasMore: data?.hasMore ?? messages.length === size,
    };
  } catch {
    // 回退：用户提供的 mock 数据（带种子，保证分页一致性）
    return buildMockSessionDetail(String(sessionId), pageNum, size) as any;
  }
},

  /** 删除消息 */
  deleteMessage: (id: string | number) =>
    apiClient.delete<ApiResponse<void>>(`/messages/${id}`),
};

/**
 * 音频文件相关接口
 *
 * 规范路径: GET /api/chat/audio/:id
 *  - 返回音频二进制流（audio/mpeg、audio/wav 等）
 *  - 前端不在 apiClient 走，而是构造 URL 直接交给 HTMLAudioElement / expo-av
 *  - id 通常是 chat_message.audio_url 中的标识（或消息 ID）
 */
export const audioApi = {
  /**
   * 构造音频文件的完整访问 URL
   *
   * 传入：
   *  - 完整 URL（http:// 或 https://） → 原样返回
   *  - 相对路径（如 /audio/123.mp3）   → 拼接 API_BASE_URL
   *  - 数字 / 字符串 ID                 → 拼成 /chat/audio/{id}
   */
  resolveAudioUrl(audioRef: string | number | null | undefined): string | null {
    if (audioRef == null) return null;
    const raw = String(audioRef).trim();
    if (!raw) return null;
    if (/^https?:\/\//i.test(raw)) return raw;
    // 仅返回路径（不带 host），由 Audio 元素根据当前 origin 加载
    if (raw.startsWith('/')) return raw;
    if (/^\d+$/.test(raw)) return `/chat/audio/${raw}`;
    // 其他字符串（mock 中的 "/audio/xxx.mp3"）也以 / 开头
    return `/${raw}`;
  },

  /**
   * 完整 URL（含 API_BASE_URL 主机），用于需要绝对地址的场景
   */
  getAudioUrl(audioId: string | number): string {
    return `${API_BASE_URL}/chat/audio/${audioId}`;
  },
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
