import { mockRequest, request, USE_MOCK } from '@/api/request';
import type { ApiResponse } from '@/types';
import type { AdminUser, KbPermissionEntry } from '@/types/knowledgeBase';

const mockUsers: AdminUser[] = [
  { user_id: 'u_001', email: 'admin@example.com', name: '管理员', role: 'admin' },
  { user_id: 'u_002', email: 'editor@example.com', name: '编辑员', role: 'editor' },
];

const mockPermissions: Record<string, KbPermissionEntry[]> = {
  kb_demo_001: [
    { user_id: 'u_001', user_name: '管理员', role: 'admin' },
    { user_id: 'u_002', user_name: '编辑员', role: 'editor' },
  ],
};

export async function listUsers(): Promise<ApiResponse<AdminUser[]>> {
  if (USE_MOCK) return mockRequest([...mockUsers]);
  return request<AdminUser[]>('/v1/users');
}

export async function createUser(params: {
  email: string;
  name: string;
  password: string;
  role: string;
}): Promise<ApiResponse<AdminUser>> {
  if (USE_MOCK) {
    const user: AdminUser = {
      user_id: `u_${Date.now()}`,
      email: params.email,
      name: params.name,
      role: params.role,
      created_at: new Date().toISOString(),
    };
    mockUsers.push(user);
    return mockRequest(user);
  }
  return request<AdminUser>('/v1/users', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function deleteUser(userId: string): Promise<ApiResponse<null>> {
  if (USE_MOCK) {
    const idx = mockUsers.findIndex((u) => u.user_id === userId);
    if (idx >= 0) mockUsers.splice(idx, 1);
    return mockRequest(null);
  }
  return request<null>(`/v1/users/${userId}`, { method: 'DELETE' });
}

export async function getKbPermissions(kbId: string): Promise<ApiResponse<KbPermissionEntry[]>> {
  if (USE_MOCK) return mockRequest([...(mockPermissions[kbId] ?? [])]);
  return request<KbPermissionEntry[]>(`/v1/permissions/kb/${kbId}`);
}

export async function updateKbPermissions(
  kbId: string,
  entries: KbPermissionEntry[],
): Promise<ApiResponse<KbPermissionEntry[]>> {
  if (USE_MOCK) {
    mockPermissions[kbId] = entries;
    return mockRequest(entries);
  }
  return request<KbPermissionEntry[]>(`/v1/permissions/kb/${kbId}`, {
    method: 'PUT',
    body: JSON.stringify({ permissions: entries }),
  });
}
