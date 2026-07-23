/**
 * @ts-nocheck
 * 任务完成判定器
 * 
 * 根据AGENTS.md定义的规则，判定儿童是否完成了某个习惯任务
 */

import type { HabitTask, HabitTaskType } from '@/types';

/** 任务关键词映射 */
const TASK_KEYWORDS: Record<HabitTaskType, string[]> = {
  sleep: ['睡', '起床', '早睡', '早起', '休息', '睡觉', '躺着', '休息好了', '起床了'],
  hygiene: ['洗手', '刷牙', '洗脸', '洗澡', '干净', '清洁', '卫生'],
  study: ['读书', '看书', '学习', '写字', '练字', '背', '读', '做作业', '作业', '绘本', '口算', '数学'],
  exercise: ['运动', '跳绳', '跑步', '游泳', '骑车', '打球', '拉伸', '活动', '户外', '锻炼'],
  eye_care: ['远眺', '看远', '休息眼睛', '眼保健操', '不看', '屏幕', '坐直', '端正', '姿势'],
};

/** 任务完成阈值 */
const COMPLETION_THRESHOLD = 2; // 关键词匹配次数达到此值视为完成

/** 任务完成判定结果 */
export interface TaskCompletionResult {
  completed: boolean;
  taskId: string;
  taskName: string;
  taskType: HabitTaskType;
  matchedKeywords: string[];
  confidence: number;
  message: string;
}

/** 任务完成判定器 */
export class TaskCompletionChecker {
  private tasks: HabitTask[];

  constructor(tasks: HabitTask[]) {
    this.tasks = tasks;
  }

  /** 检查用户消息是否表示完成任务 */
  checkMessage(userMessage: string): TaskCompletionResult | null {
    const lowerMessage = userMessage.toLowerCase();
    
    for (const task of this.tasks) {
      if (task.status !== 'active') continue;
      
      const result = this.checkTask(lowerMessage, task);
      if (result.completed) {
        return result;
      }
    }
    
    return null;
  }

  /** 检查单个任务 */
  private checkTask(message: string, task: HabitTask): TaskCompletionResult {
    const keywords = TASK_KEYWORDS[task.type] || [];
    const matchedKeywords: string[] = [];
    
    for (const keyword of keywords) {
      if (message.includes(keyword.toLowerCase())) {
        matchedKeywords.push(keyword);
      }
    }
    
    const isCompleted = matchedKeywords.length >= COMPLETION_THRESHOLD;
    const confidence = Math.min(matchedKeywords.length / 4, 1); // 最高1.0
    
    return {
      completed: isCompleted,
      taskId: task.id,
      taskName: task.name,
      taskType: task.type,
      matchedKeywords,
      confidence,
      message: isCompleted 
        ? this.generateCompletionMessage(task) 
        : '',
    };
  }

  /** 生成任务完成消息 */
  private generateCompletionMessage(task: HabitTask): string {
    const messages: Record<HabitTaskType, string> = {
      sleep: '太棒了！按时休息对身体很好哦~继续保持早睡早起的好习惯吧！',
      hygiene: '讲卫生的好孩子！洗手刷牙可以赶走细菌，保持健康！',
      study: '学习真认真！知识就是力量，继续加油！',
      exercise: '运动小健将！多运动可以让我们更健康更强壮！',
      eye_care: '护眼小达人！保护好眼睛才能看到更美好的世界哦~',
    };
    
    return messages[task.type] || `完成了${task.name}呢！真棒！`;
  }

  /** 从消息中提取任务相关意图 */
  extractIntents(message: string): { taskTypes: HabitTaskType[]; intents: string[] } {
    const lowerMessage = message.toLowerCase();
    const taskTypes: HabitTaskType[] = [];
    const intents: string[] = [];
    
    for (const [type, keywords] of Object.entries(TASK_KEYWORDS) as [HabitTaskType, string[]][]) {
      for (const keyword of keywords) {
        if (lowerMessage.includes(keyword.toLowerCase())) {
          if (!taskTypes.includes(type)) {
            taskTypes.push(type);
          }
          if (!intents.includes(keyword)) {
            intents.push(keyword);
          }
        }
      }
    }
    
    return { taskTypes, intents };
  }
}

/** 任务完成检查器工厂 */
export function createTaskChecker(tasks: HabitTask[]): TaskCompletionChecker {
  return new TaskCompletionChecker(tasks);
}

/** 快捷检查函数 */
export function checkTaskCompletion(
  message: string,
  tasks: HabitTask[]
): TaskCompletionResult | null {
  const checker = new TaskCompletionChecker(tasks);
  return checker.checkMessage(message);
}
