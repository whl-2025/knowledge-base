import type { LoginParams, LoginResponse } from '@/types';
import { mockRequest } from '@/api/request';

export async function mockLogin(params: LoginParams) {
  const user: LoginResponse = {
    token: `mock_token_${Date.now()}`,
    user: {
      id: 'user_001',
      email: params.email,
      name: params.email.split('@')[0] || '用户',
      avatar: undefined,
    },
  };
  return mockRequest(user, 600);
}
