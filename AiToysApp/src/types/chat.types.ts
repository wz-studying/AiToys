/**
 * 对话与会话类型定义
 */

/** 对话消息发送方 */
export type ChatSender = 'user' | 'ai' | 'system';

/** 对话消息 */
export interface ChatMessage {
  id: string;
  conversationId: string;
  sender: ChatSender;
  content: string;
  createdAt: string;
  isRead: boolean;
  metadata?: ChatMessageMetadata;
}

/** 对话消息元数据 */
export interface ChatMessageMetadata {
  taskId?: string;
  taskName?: string;
  pointsAwarded?: number;
  postureWarning?: boolean;
  isFiltered?: boolean;
  filteredReason?: string;
}

/** 任务完成结果 */
export interface TaskCompletionResult {
  taskId: string;
  taskName: string;
  points: number;
  streakDays: number;
  bonusPoints: number;
}

/** 对话会话 */
export interface ChatConversation {
  id: string;
  childId: string;
  childName: string;
  /** 设备ID（若后端已关联） */
  deviceId?: string;
  /** 设备名称 */
  deviceName?: string;
  /** 会话标题 */
  title?: string;
  /** 使用的 AI 模型名称 */
  modelName?: string;
  /** Prompt 版本 */
  promptVersion?: string;
  /** 最后一条消息预览 */
  lastMessage?: string;
  /** 最后活跃时间 */
  lastMessageAt?: string;
  /** 未读消息数 */
  unreadCount: number;
  /** 创建时间 */
  createdAt: string;
}
