export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  isError?: boolean;
  /** Original prompt text saved on error messages so the user can retry cleanly */
  retryPrompt?: string;
}

export interface ChatSession {
  id: string;
  sessionId: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}
