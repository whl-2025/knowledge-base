import { mockRequest, request, USE_MOCK } from '@/api/request';
import type { ApiResponse } from '@/types';
import type { ChunkDetailResponse, ChunkResponse, PaginatedData } from '@/types/knowledgeBase';
import { mockChunks } from '@/mock/knowledgeBase';

export async function listChunks(
  docId: string,
  page = 1,
  pageSize = 20,
): Promise<ApiResponse<PaginatedData<ChunkResponse>>> {
  if (USE_MOCK) {
    const items = [...(mockChunks[docId] ?? [])];
    return mockRequest({
      items,
      total: items.length,
      page,
      page_size: pageSize,
    });
  }
  return request<PaginatedData<ChunkResponse>>(
    `/v1/documents/${docId}/chunks?page=${page}&page_size=${pageSize}`,
  );
}

export async function getChunk(chunkId: string): Promise<ApiResponse<ChunkDetailResponse>> {
  if (USE_MOCK) {
    for (const chunks of Object.values(mockChunks)) {
      const found = chunks.find((c) => c.chunk_id === chunkId);
      if (found) return mockRequest({ ...found });
    }
    return mockRequest(null as unknown as ChunkDetailResponse, 300, 404, '分片不存在');
  }
  return request<ChunkDetailResponse>(`/v1/chunks/${chunkId}`);
}

export async function updateChunk(
  chunkId: string,
  content: string,
): Promise<ApiResponse<ChunkDetailResponse>> {
  if (USE_MOCK) {
    for (const docId of Object.keys(mockChunks)) {
      const idx = mockChunks[docId].findIndex((c) => c.chunk_id === chunkId);
      if (idx >= 0) {
        mockChunks[docId][idx] = {
          ...mockChunks[docId][idx],
          content,
          status: 'modified',
        };
        return mockRequest({ ...mockChunks[docId][idx] });
      }
    }
    return mockRequest(null as unknown as ChunkDetailResponse, 300, 404, '分片不存在');
  }
  return request<ChunkDetailResponse>(`/v1/chunks/${chunkId}`, {
    method: 'PUT',
    body: JSON.stringify({ content }),
  });
}

export async function deleteChunk(chunkId: string): Promise<ApiResponse<null>> {
  if (USE_MOCK) {
    for (const docId of Object.keys(mockChunks)) {
      mockChunks[docId] = mockChunks[docId].filter((c) => c.chunk_id !== chunkId);
    }
    return mockRequest(null);
  }
  return request<null>(`/v1/chunks/${chunkId}`, { method: 'DELETE' });
}
