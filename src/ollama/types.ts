export interface ModelInfo {
  name: string;
}

export interface ListModelResponse {
  models: ModelInfo[];
}

export interface Message {
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
  thinking?: string;
}

export interface ChatRequest {
  model: string;
  messages: Message[];
}

export interface ChatChunk {
  message?: Message;
  done: boolean;
}
