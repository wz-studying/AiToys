import {
  sessionApi,
  messageApi,
  audioApi,
  type ExtendedMessage,
  type SessionListItem,
} from '@/api/aiChatApi';
import type { SessionDetailPage } from '@/api/aiChatApi';

// ===== 类型 =====
export type Role = 'user' | 'assistant' | 'system';

export interface ChatSession {
  id: string;
  /** 会话标题（可能为空） */
  title: string | null;
  /** 设备名称（如："小玩偶"） */
  deviceName: string;
  /** 消息数量 */
  messageCount: number;
  /** 创建时间 ISO */
  createdAt: string;
}

export interface SessionListResponse {
  list: ChatSession[];
  total: number;
  hasMore: boolean;
}

export interface MessageListResponse {
  session: {
    id: string;
    title?: string | null;
    deviceId?: number;
    childId?: number;
    createdAt: string;
  };
  messages: ExtendedMessage[];
  total: number;
  hasMore: boolean;
}

export interface SessionStats {
  /** 今日消息条数（chat_message.created_at = 今天） */
  todayCount: number;
  /** 本周消息条数（chat_message.created_at >= 本周一 00:00） */
  weekCount: number;
  /** 总会话数（chat_session.id 个数） */
  sessionCount: number;
}

// ===== 常量 =====
const PAGE_SIZE = 20;

// ===== 工具：日期计算 =====
function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfThisWeek(): Date {
  const d = startOfToday();
  const day = d.getDay(); // 0 = Sun
  // 周一为一周开始：周日(0) → 往前 6 天；其它 → 往前 day-1 天
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d;
}

// ===== 公共：snake_case → camelCase 适配 =====
function toChatSession(raw: SessionListItem): ChatSession {
  return {
    id: raw.id,
    title: raw.title ?? null,
    deviceName: raw.deviceName ?? '',
    messageCount: raw.messageCount ?? 0,
    createdAt: raw.createdAt,
  };
}

// ===== API 实现 =====
export const chatApi = {
  async listSessions(params: {
    childId: string | number;
    date?: string;
    page?: number;
    size?: number;
  }): Promise<SessionListResponse> {
    const page = params.page ?? 1;
    const size = params.size ?? PAGE_SIZE;

    const data = await sessionApi.getSessionsPaged({
      childId: params.childId,
      page,
      size,
      date: params.date,
    });
    return {
      list: (data.list || []).map(toChatSession),
      total: data.total,
      hasMore: (data.list || []).length === size,
    };
  },

  /**
   * 获取会话详情（消息列表，正序）
   */
  async getSessionDetail(params: {
    sessionId: string;
    childId: string | number;
    page?: number;
    size?: number;
  }): Promise<MessageListResponse> {
    const page = params.page ?? 1;
    const size = params.size ?? PAGE_SIZE;

    const data: SessionDetailPage & { hasMore?: boolean } =
      await messageApi.getSessionDetailPaged(params.sessionId, { page, size });
    return {
      session: data.session,
      messages: data.messages,
      total: data.total,
      hasMore: data.hasMore ?? data.messages.length === size,
    };
  },

  /**
   * 统计概览：今日 / 本周 / 总计
   */
  async getStats(childId: string | number): Promise<SessionStats> {
    // 拉第一页（最新）即可——真实接口应提供专用 stats 端点
    const listResp = await this.listSessions({ childId, page: 1, size: 50 });

    const todayStart = startOfToday().getTime();
    const weekStart = startOfThisWeek().getTime();

    let todayCount = 0;
    let weekCount = 0;
    for (const s of listResp.list) {
      const t = new Date(s.createdAt).getTime();
      if (t >= todayStart) todayCount += s.messageCount;
      if (t >= weekStart) weekCount += s.messageCount;
    }

    return { todayCount, weekCount, sessionCount: listResp.total };
  },

  async renameSession(params: {
    sessionId: string;
    title: string;
  }): Promise<string> {
    const newTitle = (params.title ?? '').trim();
    await sessionApi.updateSession(params.sessionId, { title: newTitle });
    return newTitle;
  },

  /** 解析音频 URL（相对/绝对/ID）*/
  resolveAudioUrl: audioApi.resolveAudioUrl,
};
