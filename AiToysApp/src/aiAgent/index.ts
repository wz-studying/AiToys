/**
 * AI对话模块统一导出
 */

export { 
  AIAgent, 
  getAIAgent, 
  initAIAgent, 
  resetAIAgent 
} from './AIAgent';
export type { AIAgentConfig } from './AIAgent';

export { 
  ChatContextBuilder, 
  createContextBuilder, 
  buildBasicContext 
} from './ContextBuilder';

export { 
  TaskCompletionChecker, 
  checkTaskCompletion 
} from './TaskChecker';
export type { TaskCompletionResult } from './TaskChecker';
