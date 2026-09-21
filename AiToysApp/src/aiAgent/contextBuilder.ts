/**
 * @ts-nocheck
 * AI对话上下文组装器
 * 
 * 负责构建发送给AI大模型的完整上下文
 */

import type {
  ChildProfile,
  HabitTask,
  ChatHistoryItem,
  PostureStatus,
  ChatContext,
  ChatHistoryItem as ChatHistoryItemType,
} from '@/types';

interface ContextBuilderOptions {
  child: ChildProfile;
  tasks: HabitTask[];
  completedTaskIds: string[];
  currentPoints: number;
  deviceOnline: boolean;
  postureStatus: PostureStatus;
  historyMessages?: ChatHistoryItemType[];
  maxHistoryLength?: number;
}

/** 上下文组装器 */
export class ChatContextBuilder {
  private options: ContextBuilderOptions;
  private maxHistoryLength: number;

  constructor(options: ContextBuilderOptions) {
    this.options = options;
    this.maxHistoryLength = options.maxHistoryLength ?? 10;
  }

  /** 构建完整上下文 */
  build(): ChatContext {
    return {
      childId: this.options.child.id,
      childName: this.options.child.nickname || this.options.child.name,
      childAge: this.options.child.age,
      childGender: this.options.child.gender,
      tasks: this.buildTasksContext(),
      completedTasksToday: this.options.completedTaskIds,
      currentPoints: this.options.currentPoints,
      deviceOnline: this.options.deviceOnline,
      postureStatus: this.options.postureStatus,
      conversationHistory: this.buildHistoryContext(),
    };
  }

  /** 构建任务上下文 */
  private buildTasksContext() {
    return this.options.tasks.map(task => ({
      id: task.id,
      name: task.name,
      type: task.type,
      points: task.points,
      isCompletedToday: this.options.completedTaskIds.includes(task.id),
    }));
  }

  /** 构建历史对话上下文 */
  private buildHistoryContext(): ChatHistoryItem[] {
    const messages = this.options.historyMessages ?? [];
    
    // 截取最近的N条消息
    const recentMessages = messages.slice(-this.maxHistoryLength);
    
    return recentMessages.map(msg => ({
      sender: msg.sender,
      content: msg.content,
      createdAt: msg.createdAt,
    }));
  }

  /** 更新坐姿状态 */
  withPostureStatus(status: PostureStatus): ChatContextBuilder {
    this.options.postureStatus = status;
    return this;
  }

  /** 更新设备在线状态 */
  withDeviceOnline(online: boolean): ChatContextBuilder {
    this.options.deviceOnline = online;
    return this;
  }

  /** 更新积分 */
  withPoints(points: number): ChatContextBuilder {
    this.options.currentPoints = points;
    return this;
  }

  /** 标记任务完成 */
  markTaskComplete(taskId: string): ChatContextBuilder {
    if (!this.options.completedTaskIds.includes(taskId)) {
      this.options.completedTaskIds.push(taskId);
    }
    return this;
  }
}

/** 创建上下文组装器 */
export function createContextBuilder(options: ContextBuilderOptions): ChatContextBuilder {
  return new ChatContextBuilder(options);
}

/** 快速构建基础上下文 */
export function buildBasicContext(
  child: ChildProfile,
  tasks: HabitTask[],
  completedTaskIds: string[],
  points: number,
  deviceOnline: boolean,
  posture: PostureStatus
): ChatContext {
  const builder = createContextBuilder({
    child,
    tasks,
    completedTaskIds,
    currentPoints: points,
    deviceOnline,
    postureStatus: posture,
  });
  
  return builder.build();
}
