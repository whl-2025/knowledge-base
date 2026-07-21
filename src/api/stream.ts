import { API_BASE_URL } from './request';

export interface StreamChatParams {
  conversationId: string;
  question: string;
  signal?: AbortSignal;
}

/**
 * 调用流式问答接口，通过 onChunk 回调逐段接收回答内容。
 * 支持 SSE（data: ...）和纯文本流两种格式。
 */
export async function streamChatApi(
  params: StreamChatParams,
  onChunk: (chunk: string) => void,
): Promise<void> {
  const token = localStorage.getItem('kb_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/conversations/${params.conversationId}/chat`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ question: params.question }),
      signal: params.signal,
    },
  );

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('响应不支持流式读取');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (trimmed.startsWith('data:')) {
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') return;
        try {
          const parsed = JSON.parse(data);
          const content = parsed.content ?? parsed.delta ?? parsed.text ?? '';
          if (content) onChunk(content);
        } catch {
          if (data) onChunk(data);
        }
      } else {
        onChunk(trimmed);
      }
    }
  }

  if (buffer.trim()) {
    const trimmed = buffer.trim();
    if (trimmed.startsWith('data:')) {
      const data = trimmed.slice(5).trim();
      if (data && data !== '[DONE]') {
        try {
          const parsed = JSON.parse(data);
          onChunk(parsed.content ?? parsed.delta ?? parsed.text ?? '');
        } catch {
          onChunk(data);
        }
      }
    } else {
      onChunk(trimmed);
    }
  }
}
