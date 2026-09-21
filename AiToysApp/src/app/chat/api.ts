/**
 * Chat - API 层
 *
 * 规范接口（命中 aiChat 中已实现的部分）：
 *   GET  /api/chat/sessions?child_id=&page=&size=&date=   会话列表（page1=最新，按时间倒序）
 *   GET  /api/chat/sessions/:id/messages?page=&size=     消息列表（page1=最新，按时间倒序）
 *   GET  /api/chat/audio/:id                              语音音频二进制流
 *
 * 实际请求前缀 = API_BASE_URL（默认 `/api/v1`），最终请求：
 *   GET /api/v1/chat/sessions?child_id=...&date=2026-07-22&page=1&size=20
 *
 * 设计：
 *  - 接口层薄包装 aiChat 中已实现的 sessionApi / messageApi
 *  - 同时提供本地 Mock 数据生成器（保证无后端时仍可演示整页流程）
 *  - 所有时间戳字符串统一 ISO8601（前端 parse 时使用 new Date().getTime()）
 */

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
const MOCK_TOTAL_SESSIONS = 23;
const MOCK_MESSAGES_PER_SESSION = 45;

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

// ===== Mock 生成器 =====
const MOCK_TITLES = [
  '今天在学校发生了什么？',
  '今天玩了什么？',
  '睡前故事时间',
  '我们一起读绘本吧',
  '晚饭想吃什么呢？',
  '今天学到了什么新东西？',
  '和好朋友玩什么？',
  '周末想做什么？',
  '今天最开心的事',
  '今晚的睡前悄悄话',
];

const MOCK_USER_CONTENTS = [
  '今天在学校交到新朋友了！',
  '他叫什么名字呀？',
  '我们一起踢足球了！',
  '老师表扬我了呢！',
  '午饭吃了红烧肉～',
  '放学后玩了滑梯！',
  '今天学到了一首古诗',
  '画的画送给妈妈了',
];

const MOCK_AI_CONTENTS = [
  '哇！真为你开心！交到新朋友是件很棒的事！',
  '太棒了！你们一起玩了什么？',
  '听起来很有趣呀！',
  '真不错，继续加油哦！',
  '哇，红烧肉很好吃呢！你最喜欢哪道菜？',
  '玩滑梯一定很开心吧！',
  '背古诗很棒呀，能背给妈妈听听吗？',
  '送给妈妈的礼物一定开心！',
];

let mockSessionSeed = 1000;

function pickTitle(seed: number): string | null {
  // 每 5 个会话里有 1 个没命名（贴近真实场景）
  if (seed % 5 === 0) return null;
  return MOCK_TITLES[seed % MOCK_TITLES.length];
}

function buildMockSessions(
  childId: string | number,
  date: string | undefined,
  page: number,
  size: number,
): SessionListResponse {
  // 始终生成固定 23 条；按 idx=0 是最新 排序
  const total = MOCK_TOTAL_SESSIONS;
  const start = page * size; // 跳过的条数
  const list: ChatSession[] = [];

  for (let i = 0; i < size; i++) {
    const idx = start + i;
    if (idx >= total) break;

    // idx 越大 → 越旧
    const dayOffset = idx;
    const sessionDate = new Date();
    sessionDate.setDate(sessionDate.getDate() - dayOffset);
    sessionDate.setHours(15 - (idx % 6), 30, 0, 0);

    // 日期筛选（YYYY-MM-DD）
    if (date) {
      const ymd = `${sessionDate.getFullYear()}-${String(
        sessionDate.getMonth() + 1,
      ).padStart(2, '0')}-${String(sessionDate.getDate()).padStart(2, '0')}`;
      if (ymd !== date) continue;
    }

    list.push({
      id: String(mockSessionSeed + idx),
      title: pickTitle(idx),
      deviceName: '小玩偶',
      messageCount: 5 + ((idx * 3) % 20),
      createdAt: sessionDate.toISOString(),
    });
  }

  return {
    list,
    total,
    hasMore: start + size < total,
  };
}

function buildMockSessionDetail(
  sessionId: string,
  childId: string | number,
  page: number,
  size: number,
): MessageListResponse {
  const total = MOCK_MESSAGES_PER_SESSION;
  // page=1 = 最新 size 条；page=2 = 之前 size 条；…
  const start = Math.max(0, total - page * size);
  const messages: ExtendedMessage[] = [];

  for (let i = 0; i < size; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= total) continue;
    const ageRank = total - 1 - idx; // 0 = 最新，越大越旧
    const isUser = idx % 2 === 0;
    const baseDate = new Date();
    // 让会话的"内部时间"集中在同一天（更易测试日期分隔线）
    baseDate.setHours(15, 30 + (idx % 30), 0, 0);
    baseDate.setMinutes(baseDate.getMinutes() - ageRank);

    messages.push({
      id: String(`${sessionId}_${idx}_${Date.now()}`),
      sessionId: String(sessionId),
      role: isUser ? 'user' : 'assistant',
      content: isUser
        ? MOCK_USER_CONTENTS[idx % MOCK_USER_CONTENTS.length]
        : MOCK_AI_CONTENTS[idx % MOCK_AI_CONTENTS.length],
      audioUrl:
        idx % 2 === 0 ? `/audio/${sessionId}_${idx}.mp3` : undefined,
      audioDuration: idx % 2 === 0 ? 2 + (idx % 4) : undefined,
      createdAt: baseDate.toISOString(),
    });
  }

  const sessionDate = new Date();
  sessionDate.setHours(15, 0, 0, 0);

  return {
    session: {
      id: String(sessionId),
      title: pickTitle(Number(sessionId) || 0),
      deviceId: 1,
      childId: Number(childId) || 1,
      createdAt: sessionDate.toISOString(),
    },
    messages,
    total,
    hasMore: start > 0,
  };
}

function buildMockStats(_childId: string | number): SessionStats {
  // 模拟：今日 4 条 / 本周 18 条 / 总计 23 个会话
  return {
    todayCount: 4,
    weekCount: 18,
    sessionCount: MOCK_TOTAL_SESSIONS,
  };
}

// ===== 公共：snake_case → camelCase 适配 =====
function toChatSession(raw: SessionListItem): ChatSession {
  return {
    id: raw.id,
    title: raw.title ?? null,
    deviceName: raw.deviceName ?? '小玩偶',
    messageCount: raw.messageCount ?? 0,
    createdAt: raw.createdAt,
  };
}

// ===== API 实现 =====
export const chatApi = {
  /**
   * 获取会话列表（按时间倒序，page=1 = 最新一页）
   *
   * @param params.childId  必填
   * @param params.date     可选 YYYY-MM-DD，按日期筛选
   * @param params.page     默认 1
   * @param params.size     默认 20
   */
  async listSessions(params: {
    childId: string | number;
    date?: string;
    page?: number;
    size?: number;
  }): Promise<SessionListResponse> {
    const pageOneBased = params.page ?? 1;
    const page = pageOneBased - 1; // 0-based, 传给 buildMockSessions 用于切片
    const size = params.size ?? PAGE_SIZE;

    try {
      const data = await sessionApi.getSessionsPaged({
        childId: params.childId,
        page: pageOneBased,
        size,
        date: params.date,
      });
      return {
        list: (data.list || []).map(toChatSession),
        total: data.total,
        hasMore: (data.list || []).length === size,
      };
    } catch {
      // 后端未实现 → 回退 Mock
      return buildMockSessions(params.childId, params.date, page, size);
    }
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

    try {
      const data: SessionDetailPage & { hasMore?: boolean } =
        await messageApi.getSessionDetailPaged(params.sessionId, {
          page,
          size,
        });
      return {
        session: data.session,
        messages: data.messages,
        total: data.total,
        hasMore: data.hasMore ?? data.messages.length === size,
      };
    } catch {
      return buildMockSessionDetail(
        params.sessionId,
        params.childId,
        page,
        size,
      );
    }
  },

  /**
   * 统计概览：今日 / 本周 / 总计
   */
  async getStats(childId: string | number): Promise<SessionStats> {
    try {
      // 拉第一页（最新）即可——真实接口应提供专用 stats 端点
      const listResp = await this.listSessions({
        childId,
        page: 1,
        size: 50,
      });

      const now = Date.now();
      const todayStart = startOfToday().getTime();
      const weekStart = startOfThisWeek().getTime();

      // 列表本身无法直接得到"消息数"，这里用会话的 messageCount 近似计算
      let todayCount = 0;
      let weekCount = 0;
      for (const s of listResp.list) {
        const t = new Date(s.createdAt).getTime();
        if (t >= todayStart) todayCount += s.messageCount;
        if (t >= weekStart) weekCount += s.messageCount;
      }

      return {
        todayCount,
        weekCount,
        sessionCount: listResp.total,
      };
    } catch {
      return buildMockStats(childId);
    }
  },

  /**
   * 重命名会话
   * - 调用 sessionApi.updateSession({ title })
   * - 后端未实现 / 任意错误 → 仍返回新标题，前端自行使用
   *
   * @returns 重命名后的最终标题（已 trim）
   */
  async renameSession(params: {
    sessionId: string;
    title: string;
  }): Promise<string> {
    const newTitle = (params.title ?? '').trim();
    try {
      await sessionApi.updateSession(params.sessionId, { title: newTitle });
    } catch {
      // 后端未实现时静默失败，前端仍按用户输入更新本地
    }
    return newTitle;
  },

  /** 解析音频 URL（相对/绝对/ID）*/
  resolveAudioUrl: audioApi.resolveAudioUrl,
};
