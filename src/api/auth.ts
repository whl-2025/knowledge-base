import type { LoginParams, LoginResponse } from '@/types';
import { mockRequest, request, USE_MOCK } from './request';

export async function loginApi(params: LoginParams) {
  if (USE_MOCK) {
    const { mockLogin } = await import('@/mock/auth');
    return mockLogin(params);
  }
  return request<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function logoutApi() {
  if (USE_MOCK) {
    return mockRequest(null, 300);
  }
  return request<null>('/auth/logout', { method: 'POST' });
}
