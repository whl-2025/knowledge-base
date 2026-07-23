import { mockRequest, request, USE_MOCK } from '@/api/request';
import type { ApiResponse } from '@/types';
import type {
  DocumentResponse,
  PaginatedData,
  ParseJobResponse,
  ParseRequest,
  UploadResponse,
} from '@/types/knowledgeBase';
import {
  mockDocuments,
  mockParseJobs,
  mockStartParse,
  mockTickParseJob,
  mockUploadDocument,
  syncKbChunkCounts,
} from '@/mock/knowledgeBase';

export async function listDocuments(
  kbId: string,
  page = 1,
  pageSize = 20,
): Promise<ApiResponse<PaginatedData<DocumentResponse>>> {
  if (USE_MOCK) {
    syncKbChunkCounts(kbId);
    const items = [...(mockDocuments[kbId] ?? [])];
    return mockRequest({
      items,
      total: items.length,
      page,
      page_size: pageSize,
    });
  }
  return request<PaginatedData<DocumentResponse>>(
    `/v1/knowledge-bases/${kbId}/documents?page=${page}&page_size=${pageSize}`,
  );
}

export async function uploadDocument(
  kbId: string,
  file: File,
): Promise<ApiResponse<UploadResponse>> {
  if (USE_MOCK) {
    const doc = mockUploadDocument(kbId, file.name);
    return mockRequest({
      uploaded: [{ doc_id: doc.doc_id, filename: doc.filename, status: 'uploaded' }],
      duplicates: [],
    }, 1200);
  }
  const form = new FormData();
  form.append('files', file);
  return request<UploadResponse>(
    `/v1/knowledge-bases/${kbId}/documents/upload`,
    { method: 'POST', body: form },
  );
}

export async function getParseJob(docId: string): Promise<ApiResponse<ParseJobResponse>> {
  if (USE_MOCK) {
    const job = mockParseJobs[docId];
    if (job?.status === 'running') {
      mockTickParseJob(docId);
    }
    if (!job) {
      return mockRequest({
        job_id: '',
        doc_id: docId,
        status: 'queued',
        steps: [],
      });
    }
    return mockRequest({ ...mockParseJobs[docId] });
  }
  return request<ParseJobResponse>(`/v1/documents/${docId}/parse-job`);
}

export async function startParse(
  docId: string,
  body: ParseRequest = { parse_mode: 'policy_parse' },
): Promise<ApiResponse<ParseJobResponse>> {
  if (USE_MOCK) {
    mockStartParse(docId);
    return mockRequest({ ...mockParseJobs[docId] });
  }
  return request<ParseJobResponse>(`/v1/documents/${docId}/parse`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function retryParse(docId: string): Promise<ApiResponse<ParseJobResponse>> {
  if (USE_MOCK) {
    mockStartParse(docId);
    return mockRequest({ ...mockParseJobs[docId] });
  }
  return request<ParseJobResponse>(`/v1/documents/${docId}/retry`, { method: 'POST' });
}

export async function deleteDocument(docId: string): Promise<ApiResponse<Record<string, never> | null>> {
  if (USE_MOCK) {
    for (const kbId of Object.keys(mockDocuments)) {
      mockDocuments[kbId] = mockDocuments[kbId].filter((d) => d.doc_id !== docId);
      syncKbChunkCounts(kbId);
    }
    delete mockParseJobs[docId];
    return mockRequest({});
  }
  return request<null>(`/v1/documents/${docId}`, { method: 'DELETE' });
}
