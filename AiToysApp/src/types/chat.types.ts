/**
 * AI对话类型定义
 */

/** 习惯任务类型 */
export type HabitTaskType = 'sleep' | 'hygiene' | 'study' | 'exercise' | 'eye_care';

/** 习惯任务 */
export interface HabitTask {
  id: string;
  name: string;
  type: HabitTaskType;
  status: 'active' | 'paused' | 'completed';
  points?: number;
}

/** 对话消息发送方 */
export type ChatSender = 'user' | 'ai' | 'system';

/** AI对话风格 */
export type ChatStyle = 'cute' | 'friendly' | 'encourage';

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

/** AI对话上下文 */
export interface ChatContext {
  childId: string;
  childName: string;
  childAge: number;
  childGender: string;
  tasks: HabitTaskContext[];
  completedTasksToday: string[];
  currentPoints: number;
  deviceOnline: boolean;
  postureStatus: PostureStatus;
  conversationHistory: ChatHistoryItem[];
}

/** 习惯任务上下文 */
export interface HabitTaskContext {
  id: string;
  name: string;
  type: HabitTaskType;
  points: number;
  isCompletedToday: boolean;
}

/** 聊天历史项 */
export interface ChatHistoryItem {
  sender: ChatSender;
  content: string;
  createdAt: string;
}

/** 坐姿状态 */
export type PostureStatus = 'normal' | 'low_head' | 'hunchback' | 'lying' | 'unknown';

/** 发送消息请求 */
export interface SendMessageRequest {
  childId: string;
  content: string;
  context?: Partial<ChatContext>;
}

/** 发送消息响应 */
export interface SendMessageResponse {
  message: ChatMessage;
  taskCompleted?: TaskCompletionResult;
  pointsAwarded: number;
  postureWarning?: PostureWarningResult;
  filterResult?: ContentFilterResult;
}

/** 任务完成结果 */
export interface TaskCompletionResult {
  taskId: string;
  taskName: string;
  points: number;
  streakDays: number;
  bonusPoints: number;
}

/** 坐姿警告结果 */
export interface PostureWarningResult {
  status: PostureStatus;
  duration: number;
  warningMessage: string;
  shouldNotifyParent: boolean;
}

/** 内容过滤结果 */
export interface ContentFilterResult {
  isFiltered: boolean;
  reason: string;
  redirectMessage: string;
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

/** AI对话初始化请求 */
export interface InitChatRequest {
  childId: string;
}

/** AI对话初始化响应 */
export interface InitChatResponse {
  context: ChatContext;
  greeting: string;
  todayTasks: HabitTaskContext[];
}

/** 对话风格配置 */
export interface ChatStyleConfig {
  style: ChatStyle;
  maxHistoryLength: number;
  enablePostureReminder: boolean;
  enableTaskGuidance: boolean;
}

/** 根据年龄获取对话风格 */
export function getChatStyleByAge(age: number): ChatStyle {
  if (age <= 7) return 'cute';
  if (age <= 12) return 'friendly';
  return 'encourage';
}

/** 获取坐姿状态标签 */
export function getPostureStatusLabel(status: PostureStatus): string {
  const labels: Record<PostureStatus, string> = {
    normal: '标准坐姿',
    low_head: '低头',
    hunchback: '驼背',
    lying: '躺卧',
    unknown: '未知',
  };
  return labels[status];
}

/** 获取坐姿状态emoji */
export function getPostureStatusEmoji(status: PostureStatus): string {
  const emojis: Record<PostureStatus, string> = {
    normal: '👍',
    low_head: '👀',
    hunchback: '😟',
    lying: '🛋️',
    unknown: '❓',
  };
  return emojis[status];
}
