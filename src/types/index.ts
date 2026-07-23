export interface UserInfo {
  id: string;
  email: string;
  name: string;
  avatar?: string;
}

export interface LoginParams {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserInfo;
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  request_id?: string;
  data: T;
}

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface CreateConversationResponse {
  id: string;
  title: string;
  created_at: string;
}
