import { create } from 'zustand';
import type { ChatMessage } from '@/types';
import { sessionApi, messageApi, aiReplyApi } from '@/api';
import { saveChatHistory, getChatHistory, clearChatHistory } from '@/utils/storageUtils';

interface ChatState {
  // 状态
  messages: ChatMessage[];
  /** 当前对话所属儿童，后端按它复用/创建会话 */
  childId: string | null;
  /** 服务端返回的会话 ID，首次回复后写入 */
  sessionId: string | null;
  isLoading: boolean;
  isSending: boolean;
  error: string | null;
  greeting: string | null;
  /** 当前会话标题 */
  conversationTitle: string | null;
  /** 当前会话模型名称 */
  modelName: string | null;

  // 操作
  initChat: (
    childId: string,
    opts?: { conversationId?: string },
  ) => Promise<void>;
  sendMessage: (content: string) => Promise<ChatMessage | null>;
  loadHistory: (conversationId: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  deleteSession: (conversationId: string) => Promise<boolean>;
  addLocalMessage: (message: ChatMessage) => void;
  updateMessage: (messageId: string, updates: Partial<ChatMessage>) => void;
  setConversationMeta: (title: string | null, modelName: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  messages: [] as ChatMessage[],
  childId: null as string | null,
  sessionId: null as string | null,
  isLoading: false,
  isSending: false,
  error: null as string | null,
  greeting: null as string | null,
  conversationTitle: null as string | null,
  modelName: null as string | null,
};

export const useChatStore = create<ChatState>()((set, get) => ({
  ...initialState,

  initChat: async (childId: string, opts?: { conversationId?: string }) => {
    set({ isLoading: true, error: null, childId });
    try {
      const localHistory = await getChatHistory(childId);
      const targetConvId = opts?.conversationId;

      if (!targetConvId) {
        set({ sessionId: null, messages: localHistory as ChatMessage[], isLoading: false });
        return;
      }

      set({ sessionId: targetConvId });
      try {
        const conv = await sessionApi.getSession(targetConvId);
        set({
          conversationTitle: conv.title ?? null,
          modelName: conv.modelName ?? null,
        });
      } catch {
        // 会话元信息拉取失败不阻断聊天
      }
      try {
        const msgs = await messageApi.getSessionMessages(targetConvId);
        set({ messages: msgs, isLoading: false });
      } catch {
        set({ messages: localHistory as ChatMessage[], isLoading: false });
      }
    } catch {
      set({ error: '初始化对话失败', isLoading: false });
    }
  },

  sendMessage: async (content: string) => {
    const { childId, messages, sessionId } = get();

    if (!childId) {
      set({ error: '儿童信息未初始化' });
      return null;
    }

    set({ isSending: true, error: null });

    // 先占位，等后端返回真实 ID 再替换
    const tempUserMsg: ChatMessage = {
      id: `msg_${Date.now()}_user`,
      conversationId: sessionId ?? '',
      sender: 'user',
      content,
      createdAt: new Date().toISOString(),
      isRead: true,
    };
    set({ messages: [...messages, tempUserMsg] });

    try {
      const reply = await aiReplyApi.reply(childId, content);
      const session = String(reply.sessionId);

      const userMsg: ChatMessage = {
        id: String(reply.userMessage.id),
        conversationId: session,
        sender: 'user',
        content: reply.userMessage.content,
        createdAt: reply.userMessage.createdAt,
        isRead: true,
      };
      const aiMsg: ChatMessage = {
        id: String(reply.aiMessage.id),
        conversationId: session,
        sender: 'ai',
        content: reply.aiMessage.content,
        createdAt: reply.aiMessage.createdAt,
        isRead: false,
        metadata: reply.filtered ? { isFiltered: true } : undefined,
      };

      const finalMessages = [
        ...get().messages.filter((m) => m.id !== tempUserMsg.id),
        userMsg,
        aiMsg,
      ];
      set({ messages: finalMessages, sessionId: session, isSending: false });

      await saveChatHistory(childId, finalMessages);

      return aiMsg;
    } catch {
      set({ error: '发送消息失败', isSending: false });
      return null;
    }
  },

  loadHistory: async (conversationId: string) => {
    set({ isLoading: true, error: null });
    try {
      const msgs = await messageApi.getSessionMessages(conversationId);
      set({ messages: msgs, sessionId: conversationId, isLoading: false });
    } catch {
      set({ error: '加载历史记录失败', isLoading: false });
    }
  },

  clearHistory: async () => {
    const { childId, sessionId } = get();
    try {
      // 结束会话（标记 ended_at），不删除会话本身
      if (sessionId) {
        try {
          await sessionApi.endSession(sessionId);
        } catch {
          // 忽略结束失败
        }
      }
      if (childId) {
        await clearChatHistory(childId);
      }
      set({ messages: [], greeting: null, sessionId: null });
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
    const { messages, childId } = get();
    const updatedMessages = [...messages, message];
    set({ messages: updatedMessages });

    if (childId) {
      saveChatHistory(childId, updatedMessages);
    }
  },

  updateMessage: (messageId, updates) => {
    const { messages, childId } = get();
    const updatedMessages = messages.map((m) =>
      m.id === messageId ? { ...m, ...updates } : m,
    );
    set({ messages: updatedMessages });

    if (childId) {
      saveChatHistory(childId, updatedMessages);
    }
  },

  clearError: () => set({ error: null }),

  reset: () => set(initialState),
}));
