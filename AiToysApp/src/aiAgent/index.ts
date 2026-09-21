/**
 * AI对话模块统一导出
 */

export { 
  AIAgent, 
  getAIAgent, 
  initAIAgent, 
  resetAIAgent 
} from './aiAgent';
export type { AIAgentConfig } from './aiAgent';

export { 
  ChatContextBuilder, 
  createContextBuilder, 
  buildBasicContext 
} from './contextBuilder';

export { 
  TaskCompletionChecker, 
  checkTaskCompletion 
} from './taskChecker';
export type { TaskCompletionResult } from './taskChecker';
