/**
 * @ts-nocheck
 * AI对话智能体主模块
 * 
 * 整合上下文组装、任务判定、话术过滤等功能
 */

import type {
  ChatContext,
  ChatMessage,
  SendMessageRequest,
  SendMessageResponse,
  HabitTask,
  ChildProfile,
  PostureStatus,
} from '@/types';

import { ChatContextBuilder, createContextBuilder } from './contextBuilder';
import { TaskCompletionChecker, checkTaskCompletion, TaskCompletionResult } from './taskChecker';
import { filterContent, detectSensitiveWords, getComfortMessage, validateInputLength, cleanInput } from '@/utils/filterUtils';
import { chatApi } from '@/api';
import { useChatStore } from '@/store';

/** AI对话配置 */
export interface AIAgentConfig {
  child: ChildProfile;
  tasks: HabitTask[];
  completedTaskIds: string[];
  currentPoints: number;
  deviceOnline: boolean;
  postureStatus: PostureStatus;
}

/** AI智能体类 */
export class AIAgent {
  private context: ChatContext | null = null;
  private taskChecker: TaskCompletionChecker | null = null;
  private config: AIAgentConfig | null = null;

  /** 初始化智能体 */
  async initialize(config: AIAgentConfig): Promise<void> {
    this.config = config;
    
    // 构建上下文
    const builder = createContextBuilder({
      child: config.child,
      tasks: config.tasks,
      completedTaskIds: config.completedTaskIds,
      currentPoints: config.currentPoints,
      deviceOnline: config.deviceOnline,
      postureStatus: config.postureStatus,
    });
    
    this.context = builder.build();
    
    // 初始化任务检查器
    this.taskChecker = new TaskCompletionChecker(config.tasks.filter(t => t.status === 'active'));
    
    // 调用API初始化会话
    const chatStore = useChatStore.getState();
    await chatStore.initChat(config.child.id);
  }

  /** 发送消息 */
  async sendMessage(content: string): Promise<SendMessageResponse | null> {
    if (!this.context) {
      console.error('[AIAgent] Context not initialized');
      return null;
    }
    
    // 清理并验证输入
    const cleanedContent = cleanInput(content);
    const validation = validateInputLength(cleanedContent);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
    
    // 检查敏感词
    const filterResult = filterContent(cleanedContent);
    if (!filterResult.isPassed) {
      // 返回过滤后的提示
      return {
        message: {
          id: `msg_${Date.now()}`,
          conversationId: this.context.childId,
          sender: 'ai',
          content: filterResult.suggestion || getComfortMessage(filterResult.category!),
          createdAt: new Date().toISOString(),
          isRead: true,
          metadata: {
            isFiltered: true,
            filteredReason: filterResult.category,
          },
        },
        pointsAwarded: 0,
        filterResult: {
          isFiltered: true,
          reason: filterResult.category || '',
          redirectMessage: filterResult.suggestion || '',
        },
      };
    }
    
    // 检查任务完成
    let taskCompletion: TaskCompletionResult | null = null;
    if (this.taskChecker) {
      taskCompletion = this.taskChecker.checkMessage(cleanedContent);
      
      // 如果任务已完成，更新上下文
      if (taskCompletion?.completed && this.config) {
        const completedId = taskCompletion.taskId;
        if (!this.context.completedTasksToday.includes(completedId)) {
          this.context = {
            ...this.context,
            completedTasksToday: [...this.context.completedTasksToday, completedId],
          };
        }
      }
    }
    
    // 调用API发送消息
    const chatStore = useChatStore.getState();
    const response = await chatStore.sendMessage(cleanedContent);
    
    if (response) {
      const r = response as any;
      return {
        ...response,
        message: r.message ?? r.content ?? '',
        pointsAwarded: r.pointsAwarded ?? 0,
        taskCompleted: taskCompletion?.completed ? {
          taskId: taskCompletion.taskId,
          taskName: taskCompletion.taskName,
          points: this.getTaskPoints(taskCompletion.taskId),
          streakDays: 1,
          bonusPoints: 0,
        } : undefined,
      };
    }
    
    return null;
  }

  /** 获取任务积分 */
  private getTaskPoints(taskId: string): number {
    if (!this.config) return 10;
    const task = this.config.tasks.find(t => t.id === taskId);
    return task?.points || 10;
  }

  /** 更新坐姿状态 */
  updatePostureStatus(status: PostureStatus): void {
    if (this.context) {
      this.context = { ...this.context, postureStatus: status };
    }
  }

  /** 更新设备在线状态 */
  updateDeviceStatus(online: boolean): void {
    if (this.context) {
      this.context = { ...this.context, deviceOnline: online };
    }
  }

  /** 更新积分 */
  updatePoints(points: number): void {
    if (this.context) {
      this.context = { ...this.context, currentPoints: points };
    }
  }

  /** 标记任务完成 */
  markTaskComplete(taskId: string): void {
    if (this.context) {
      if (!this.context.completedTasksToday.includes(taskId)) {
        this.context = {
          ...this.context,
          completedTasksToday: [...this.context.completedTasksToday, taskId],
        };
      }
    }
  }

  /** 获取当前上下文 */
  getContext(): ChatContext | null {
    return this.context;
  }

  /** 重置智能体 */
  reset(): void {
    this.context = null;
    this.taskChecker = null;
    this.config = null;
  }
}

// AI Agent 单例
let agentInstance: AIAgent | null = null;

/** 获取AI Agent实例 */
export function getAIAgent(): AIAgent {
  if (!agentInstance) {
    agentInstance = new AIAgent();
  }
  return agentInstance;
}

/** 初始化AI Agent */
export async function initAIAgent(config: AIAgentConfig): Promise<void> {
  const agent = getAIAgent();
  await agent.initialize(config);
}

/** 重置AI Agent */
export function resetAIAgent(): void {
  if (agentInstance) {
    agentInstance.reset();
  }
  agentInstance = null;
}
