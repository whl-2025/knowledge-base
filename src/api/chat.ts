import type { ChatMessage, Conversation, CreateConversationResponse } from '@/types';
import { USE_MOCK, request } from './request';
import { streamChatApi } from './stream';

export async function listConversationsApi() {
  if (USE_MOCK) {
    const { mockListConversations } = await import('@/mock/chat');
    return mockListConversations();
  }
  return request<Conversation[]>('/conversations');
}

export async function createConversationApi() {
  if (USE_MOCK) {
    const { mockCreateConversation } = await import('@/mock/chat');
    return mockCreateConversation();
  }
  return request<CreateConversationResponse>('/conversations', { method: 'POST' });
}

export async function getMessagesApi(conversationId: string) {
  if (USE_MOCK) {
    const { mockGetMessages } = await import('@/mock/chat');
    return mockGetMessages(conversationId);
  }
  return request<ChatMessage[]>(`/conversations/${conversationId}/messages`);
}

export async function streamChat(
  conversationId: string,
  question: string,
  onChunk: (chunk: string) => void,
  signal?: AbortSignal,
) {
  if (USE_MOCK) {
    const { mockStreamChat } = await import('@/mock/chat');
    return mockStreamChat(conversationId, question, onChunk);
  }
  return streamChatApi({ conversationId, question, signal }, onChunk);
}
