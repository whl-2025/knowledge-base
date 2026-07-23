import { mockRequest, request, USE_MOCK } from '@/api/request';
import type { ApiResponse } from '@/types';
import type {
  KnowledgeBaseCreate,
  KnowledgeBaseResponse,
  KnowledgeBaseUpdate,
  PaginatedData,
} from '@/types/knowledgeBase';
import { mockCreateKb, mockKnowledgeBases } from '@/mock/knowledgeBase';

const defaultChunkStrategy = (): KnowledgeBaseCreate['chunk_strategy'] => ({
  strategy_type: 'policy_default',
  config: {
    max_chunk_size: 1024,
    table_enhancement: true,
    summary_enhancement: true,
    structure_rebuild: true,
  },
});

export async function listKnowledgeBases(
  page = 1,
  pageSize = 20,
): Promise<ApiResponse<PaginatedData<KnowledgeBaseResponse>>> {
  if (USE_MOCK) {
    const items = [...mockKnowledgeBases];
    return mockRequest({
      items,
      total: items.length,
      page,
      page_size: pageSize,
    });
  }
  return request<PaginatedData<KnowledgeBaseResponse>>(
    `/v1/knowledge-bases?page=${page}&page_size=${pageSize}`,
  );
}

export async function getKnowledgeBase(kbId: string): Promise<ApiResponse<KnowledgeBaseResponse>> {
  if (USE_MOCK) {
    const kb = mockKnowledgeBases.find((k) => k.kb_id === kbId);
    if (!kb) return mockRequest(null as unknown as KnowledgeBaseResponse, 300, 404, '知识库不存在');
    return mockRequest({ ...kb });
  }
  return request<KnowledgeBaseResponse>(`/v1/knowledge-bases/${kbId}`);
}

export async function createKnowledgeBase(
  params: KnowledgeBaseCreate,
): Promise<ApiResponse<KnowledgeBaseResponse>> {
  if (USE_MOCK) {
    return mockRequest(
      mockCreateKb({
        name: params.name,
        description: params.description ?? '',
        embedding_model: params.embedding_model ?? 'bge-m3',
        rerank_model: params.rerank_model ?? 'qwen3-reranker-0.6B',
        visibility: params.visibility ?? 'private',
        status: 'active',
        doc_count: 0,
        chunk_count: 0,
        total_size_bytes: 0,
      }),
      600,
    );
  }
  return request<KnowledgeBaseResponse>('/v1/knowledge-bases', {
    method: 'POST',
    body: JSON.stringify({
      ...params,
      chunk_strategy: params.chunk_strategy ?? defaultChunkStrategy(),
    }),
  });
}

export async function updateKnowledgeBase(
  kbId: string,
  params: KnowledgeBaseUpdate,
): Promise<ApiResponse<KnowledgeBaseResponse>> {
  if (USE_MOCK) {
    const idx = mockKnowledgeBases.findIndex((k) => k.kb_id === kbId);
    if (idx < 0) {
      return mockRequest(null as unknown as KnowledgeBaseResponse, 300, 404, '知识库不存在');
    }
    const prev = mockKnowledgeBases[idx];
    const next: KnowledgeBaseResponse = {
      ...prev,
      ...(params.name != null ? { name: params.name } : {}),
      ...(params.description != null ? { description: params.description } : {}),
      ...(params.embedding_model != null ? { embedding_model: params.embedding_model } : {}),
      ...(params.rerank_model != null ? { rerank_model: params.rerank_model } : {}),
      ...(params.visibility != null ? { visibility: params.visibility } : {}),
      updated_at: new Date().toISOString(),
    };
    mockKnowledgeBases[idx] = next;
    return mockRequest({ ...next }, 400);
  }
  return request<KnowledgeBaseResponse>(`/v1/knowledge-bases/${kbId}`, {
    method: 'PATCH',
    body: JSON.stringify(params),
  });
}

export async function deleteKnowledgeBase(kbId: string): Promise<ApiResponse<Record<string, never> | null>> {
  if (USE_MOCK) {
    const idx = mockKnowledgeBases.findIndex((k) => k.kb_id === kbId);
    if (idx >= 0) mockKnowledgeBases[idx].status = 'disabled';
    return mockRequest({});
  }
  return request<null>(`/v1/knowledge-bases/${kbId}`, { method: 'DELETE' });
}
