import { apiClient } from './clientApi';

/** 消息精简视图，对应后端 MessageBrief */
export interface AiReplyMessage {
  id: number;
  sessionId: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
}

/** AI 回复结果，对应后端 ChatAIReplyResp */
export interface AiReplyResponse {
  /** 本轮对话写入的会话，供后续聊天复用 */
  sessionId: number;
  userMessage: AiReplyMessage;
  aiMessage: AiReplyMessage;
  /** 命中敏感词时为 true，此时 aiMessage 是安抚话术 */
  filtered: boolean;
}

/** AI 对话：会话、上下文组装、内容过滤与回复生成都在服务端完成 */
export const aiReplyApi = {
  reply: (childId: string | number, content: string): Promise<AiReplyResponse> =>
    apiClient.post<AiReplyResponse>('/messages/ai-reply', {
      childId: Number(childId),
      content,
    }),
};
