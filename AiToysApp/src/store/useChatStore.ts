/**
 * AI对话状态管理
 */

import { create } from 'zustand';
import type { ChatMessage, ChatContext, SendMessageResponse, InitChatResponse } from '@/types';
import { chatApi } from '@/api';
import { saveChatHistory, getChatHistory, clearChatHistory } from '@/utils/storage';

interface ChatState {
  // 状态
  messages: ChatMessage[];
  context: ChatContext | null;
  isLoading: boolean;
  isSending: boolean;
  error: string | null;
  conversationId: string | null;
  greeting: string | null;

  // 操作
  initChat: (childId: string) => Promise<void>;
  sendMessage: (content: string) => Promise<SendMessageResponse | null>;
  loadHistory: (conversationId: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  addLocalMessage: (message: ChatMessage) => void;
  updateMessage: (messageId: string, updates: Partial<ChatMessage>) => void;
  setContext: (context: ChatContext | null) => void;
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
};

export const useChatStore = create<ChatState>((set, get) => ({
  ...initialState,

  initChat: async (childId: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await chatApi.initChat({ childId });
      if (res.code === 0) {
        const { context, greeting } = res.data as InitChatResponse;
        
        // 加载本地历史记录
        const localHistory = await getChatHistory(childId);
        
        set({
          context,
          greeting,
          messages: localHistory as ChatMessage[],
          conversationId: `chat_${childId}`,
          isLoading: false,
        });
      } else {
        set({ error: res.message, isLoading: false });
      }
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
    
    // 创建用户消息
    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}_user`,
      conversationId: conversationId || '',
      sender: 'user',
      content,
      createdAt: new Date().toISOString(),
      isRead: true,
    };
    
    // 添加用户消息到列表
    const updatedMessages = [...messages, userMessage];
    set({ messages: updatedMessages });
    
    try {
      const res = await chatApi.sendMessage({
        childId: context.childId,
        content,
        context: {
          childId: context.childId,
          currentPoints: context.currentPoints,
          deviceOnline: context.deviceOnline,
          postureStatus: context.postureStatus,
        },
      });
      
      if (res.code === 0) {
        const response = res.data as SendMessageResponse;
        
        // 添加AI回复
        const aiMessage: ChatMessage = {
          ...response.message,
          metadata: {
            taskId: response.taskCompleted?.taskId,
            taskName: response.taskCompleted?.taskName,
            pointsAwarded: response.pointsAwarded,
            postureWarning: response.postureWarning?.status !== 'normal',
          },
        };
        
        const finalMessages = [...updatedMessages, aiMessage];
        set({ messages: finalMessages, isSending: false });
        
        // 保存到本地
        await saveChatHistory(context.childId, finalMessages);
        
        // 更新上下文
        if (response.taskCompleted) {
          const updatedContext = {
            ...context,
            currentPoints: context.currentPoints + response.pointsAwarded,
            completedTasksToday: response.taskCompleted
              ? [...context.completedTasksToday, response.taskCompleted.taskId]
              : context.completedTasksToday,
          };
          set({ context: updatedContext });
        }
        
        return response;
      } else {
        set({ error: res.message, isSending: false });
        return null;
      }
    } catch (error) {
      set({ error: '发送消息失败', isSending: false });
      return null;
    }
  },

  loadHistory: async (conversationId: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await chatApi.getHistory(conversationId);
      if (res.code === 0) {
        set({ messages: res.data.messages, isLoading: false });
      } else {
        set({ error: res.message, isLoading: false });
      }
    } catch (error) {
      set({ error: '加载历史记录失败', isLoading: false });
    }
  },

  clearHistory: async () => {
    const { context, conversationId } = get();
    try {
      if (conversationId) {
        await chatApi.clearHistory(conversationId);
      }
      if (context) {
        await clearChatHistory(context.childId);
      }
      set({ messages: [], greeting: null });
    } catch (error) {
      set({ error: '清空历史记录失败' });
    }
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
