import type { ApiResponse } from '@/types';

/** 是否使用 Mock 数据，切换为 false 即可对接真实后端 */
export const USE_MOCK = true;

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mockRequest<T>(
  data: T,
  ms = 800,
  code = 0,
  message = 'success',
): Promise<ApiResponse<T>> {
  await delay(ms);
  return {
    code,
    message,
    request_id: `req_${Math.random().toString(36).slice(2, 10)}`,
    data,
  };
}

export async function request<T>(
  url: string,
  options?: RequestInit,
): Promise<ApiResponse<T>> {
  const token = localStorage.getItem('kb_token');
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (!(options?.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
}
