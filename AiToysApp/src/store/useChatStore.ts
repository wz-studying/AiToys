/**
 * AI对话状态管理
 *
 * 后端只负责会话与消息的持久化（不调用 AI 大模型）。
 * AI 回复由前端客户端模拟（或调用外部 AI 服务）。
 */

import { create } from 'zustand';
import type { ChatMessage, ChatContext, ChatSender } from '@/types';
import { sessionApi, messageApi } from '@/api';
import { saveChatHistory, getChatHistory, clearChatHistory } from '@/utils/storageUtils';

interface ChatState {
  // 状态
  messages: ChatMessage[];
  context: ChatContext | null;
  isLoading: boolean;
  isSending: boolean;
  error: string | null;
  conversationId: string | null;
  greeting: string | null;
  /** 当前会话标题 */
  conversationTitle: string | null;
  /** 当前会话模型名称 */
  modelName: string | null;

  // 操作
  initChat: (
    childId: string,
    opts?: { conversationId?: string; deviceId?: string },
  ) => Promise<void>;
  sendMessage: (content: string) => Promise<ChatMessage | null>;
  loadHistory: (conversationId: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  deleteSession: (conversationId: string) => Promise<boolean>;
  addLocalMessage: (message: ChatMessage) => void;
  updateMessage: (messageId: string, updates: Partial<ChatMessage>) => void;
  setContext: (context: ChatContext | null) => void;
  setConversationMeta: (
    title: string | null,
    modelName: string | null,
  ) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  messages: [],
  context: null,
  isLoading: false,
  isSending: false,
  error: null,
  conversationId: null,
  greeting: null,
  conversationTitle: null,
  modelName: null,
};

export const useChatStore = create<ChatState>()((set, get) => ({
  ...initialState,

  initChat: async (childId: string, opts?: { conversationId?: string; deviceId?: string }) => {
    set({ isLoading: true, error: null });
    try {
      const localHistory = await getChatHistory(childId);
      const targetConvId = opts?.conversationId;

      // 若有会话 ID，拉取该会话元信息和消息
      if (targetConvId) {
        try {
          const conv = await sessionApi.getSession(targetConvId);
          set({
            conversationId: targetConvId,
            conversationTitle: conv.title ?? null,
            modelName: conv.modelName ?? null,
          });
        } catch {
          // 会话不存在时不报错，仍继续
        }
        try {
          const msgs = await messageApi.getSessionMessages(targetConvId);
          set({ messages: msgs });
        } catch {
          // 拉消息失败用本地缓存
          set({ messages: localHistory as ChatMessage[] });
        }
      } else {
        // 没有会话 ID，拉取儿童所有会话，取最近一个的本地缓存
        set({
          conversationId: undefined,
          messages: localHistory as ChatMessage[],
        });
      }
      set({ isLoading: false });
    } catch (error) {
      set({ error: '初始化对话失败', isLoading: false });
    }
  },

  sendMessage: async (content: string) => {
    const { context, messages, conversationId } = get();

    if (!context) {
      set({ error: '对话上下文未初始化' });
      return null;
    }

    set({ isSending: true, error: null });

    // 构造用户消息
    const tempUserMsg: ChatMessage = {
      id: `msg_${Date.now()}_user`,
      conversationId: conversationId || '',
      sender: 'user',
      content,
      createdAt: new Date().toISOString(),
      isRead: true,
    };
    const updatedMessages = [...messages, tempUserMsg];
    set({ messages: updatedMessages });

    try {
      let aiMessage: ChatMessage | null = null;

      // 若有会话 ID，把用户消息持久化到后端
      if (conversationId) {
        try {
          const saved = await messageApi.sendMessage({
            sessionId: conversationId,
            sender: 'user',
            content,
            isRead: true,
          });
          // 用后端返回的真实 ID 替换临时消息
          const replaced = updatedMessages.map((m) =>
            m.id === tempUserMsg.id ? saved : m,
          );
          set({ messages: replaced });

          // 客户端模拟 AI 回复（后续可接入真实 AI 服务）
          aiMessage = await mockAIReply(content);
          // 把 AI 回复也持久化
          try {
            const savedAI = await messageApi.sendMessage({
              sessionId: conversationId,
              sender: 'ai',
              content: aiMessage.content,
              isRead: false,
              metadata: aiMessage.metadata as Record<string, unknown> | undefined,
            });
            aiMessage = savedAI;
          } catch {
            // AI 消息持久化失败不影响本地显示
          }
        } catch {
          // 用户消息持久化失败，仍用本地临时消息继续
          aiMessage = await mockAIReply(content);
        }
      } else {
        // 没有会话 ID（罕见），仅本地模拟
        aiMessage = await mockAIReply(content);
      }

      const finalMessages = [...(get().messages), aiMessage];
      set({ messages: finalMessages, isSending: false });

      // 同步到本地缓存
      await saveChatHistory(context.childId, finalMessages);

      return aiMessage;
    } catch (error) {
      set({ error: '发送消息失败', isSending: false });
      return null;
    }
  },

  loadHistory: async (conversationId: string) => {
    set({ isLoading: true, error: null });
    try {
      const msgs = await messageApi.getSessionMessages(conversationId);
      set({ messages: msgs, isLoading: false });
    } catch {
      set({ error: '加载历史记录失败', isLoading: false });
    }
  },

  clearHistory: async () => {
    const { context, conversationId } = get();
    try {
      // 结束会话（标记 ended_at），不删除会话本身
      if (conversationId) {
        try {
          await sessionApi.endSession(conversationId);
        } catch {
          // 忽略结束失败
        }
      }
      if (context) {
        await clearChatHistory(context.childId);
      }
      set({ messages: [], greeting: null });
    } catch {
      set({ error: '清空历史记录失败' });
    }
  },

  deleteSession: async (conversationId: string) => {
    try {
      await sessionApi.deleteSession(conversationId);
      set(initialState);
      return true;
    } catch {
      set({ error: '删除会话失败' });
      return false;
    }
  },

  setConversationMeta: (title: string | null, modelName: string | null) => {
    set({ conversationTitle: title, modelName });
  },

  addLocalMessage: (message: ChatMessage) => {
    const { messages, context } = get();
    const updatedMessages = [...messages, message];
    set({ messages: updatedMessages });
    
    if (context) {
      saveChatHistory(context.childId, updatedMessages);
    }
  },

  updateMessage: (messageId, updates) => {
    const { messages, context } = get();
    const updatedMessages = messages.map(m => 
      m.id === messageId ? { ...m, ...updates } : m
    );
    set({ messages: updatedMessages });
    
    if (context) {
      saveChatHistory(context.childId, updatedMessages);
    }
  },

  setContext: (context) => set({ context }),

  clearError: () => set({ error: null }),

  reset: () => set(initialState),
}));

/**
 * 客户端模拟 AI 回复。
 * 真实环境下应替换为调用外部 AI 大模型服务。
 */
async function mockAIReply(input: string): Promise<ChatMessage> {
  const reply = generateMockReply(input);
  // 模拟网络延迟 800ms
  await new Promise((r) => setTimeout(r, 600));
  return {
    id: `msg_${Date.now()}_ai`,
    conversationId: '',
    sender: 'ai',
    content: reply,
    createdAt: new Date().toISOString(),
    isRead: false,
  };
}

function generateMockReply(input: string): string {
  const text = input.trim();
  if (!text) return '我在这里陪着你呢～';
  if (text.includes('?')) return '好问题，让我想想怎么回答你！';
  if (text.length < 4) return '想说更多一点吗？我都听着呢。';
  const replies = [
    `嗯嗯，${text}，听起来很有意思呢！`,
    '我觉得你说得很棒！',
    '我明白了，要不要一起想想接下来怎么办？',
    '我也这么觉得～你真是个爱思考的小朋友。',
  ];
  return replies[Math.floor(Math.random() * replies.length)];
}
