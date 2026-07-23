/** 与 openapi.json components.schemas 对齐 */

export interface PaginatedData<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface ChunkStrategyConfig {
  max_chunk_size?: number;
  parent_child_enabled?: boolean;
  table_enhancement?: boolean;
  image_enhancement?: boolean;
  summary_enhancement?: boolean;
  structure_rebuild?: boolean;
}

export interface ChunkStrategyCreate {
  strategy_type: 'policy_default' | 'fixed_size';
  config?: ChunkStrategyConfig;
}

export interface KnowledgeBaseResponse {
  kb_id: string;
  name: string;
  description?: string;
  embedding_model: string;
  rerank_model: string;
  visibility: 'private' | 'public';
  status: 'active' | 'disabled' | 'archived';
  doc_count?: number;
  chunk_count?: number;
  total_size_bytes?: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export type KnowledgeBase = KnowledgeBaseResponse;

export interface KnowledgeBaseCreate {
  name: string;
  description?: string;
  embedding_model?: string;
  chunk_strategy?: ChunkStrategyCreate;
  rerank_model?: string;
  visibility?: 'private' | 'public';
}

export type CreateKnowledgeBaseParams = KnowledgeBaseCreate;

export interface KnowledgeBaseUpdate {
  name?: string | null;
  description?: string | null;
  embedding_model?: string | null;
  chunk_strategy?: ChunkStrategyCreate | null;
  rerank_model?: string | null;
  visibility?: 'private' | 'public' | null;
}

export type DocumentParseStatus =
  | 'uploaded'
  | 'queued'
  | 'parsing'
  | 'indexing'
  | 'ready'
  | 'failed';

export interface DocumentResponse {
  doc_id: string;
  kb_id: string;
  filename: string;
  file_type: string;
  file_size: number;
  file_hash: string;
  page_count?: number;
  parse_status: DocumentParseStatus;
  parse_error?: Record<string, unknown> | null;
  chunk_count?: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export type DocumentItem = DocumentResponse;

export interface UploadResult {
  doc_id: string;
  filename: string;
  status?: 'uploaded' | 'duplicate';
}

export interface UploadResponse {
  uploaded: UploadResult[];
  duplicates: UploadResult[];
}

export interface ParseJobStep {
  step_name: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  duration_ms?: number | null;
  retry_count?: number;
}

export interface ParseJobResponse {
  job_id: string;
  doc_id: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  current_step?: string | null;
  retry_count?: number;
  max_retries?: number;
  steps?: ParseJobStep[];
  created_at?: string | null;
}

export type ParseJob = ParseJobResponse;

export interface ParseRequest {
  parse_mode?: string;
}

export interface ChunkResponse {
  chunk_id: string;
  kb_id: string;
  doc_id: string;
  content: string;
  chunk_type?: string | null;
  embedding_text?: string | null;
  summary?: string | null;
  chunk_index: number;
  page_start?: number | null;
  page_end?: number | null;
  element_ids?: string[];
  status?: 'active' | 'modified' | 'deleted';
  created_at?: string | null;
}

export type ChunkItem = ChunkResponse;

export interface ChunkDetailResponse extends ChunkResponse {}

export interface LatencyBreakdown {
  embedding?: number;
  milvus_hybrid?: number;
  rerank?: number;
  total?: number;
}

export interface RetrievalResult {
  chunk_id: string;
  kb_id: string;
  kb_name: string;
  doc_id: string;
  doc_name: string;
  chunk_type?: string | null;
  content: string;
  page_start?: number | null;
  page_end?: number | null;
  element_ids?: string[];
  score: number;
}

export type RetrievalResultItem = RetrievalResult;

export interface RetrievalTestRequest {
  query: string;
  top_k?: number;
  rerank_top_k?: number;
  retrieval_mode?: 'hybrid' | 'dense_only' | 'sparse_only';
}

export type RetrievalTestParams = RetrievalTestRequest;

export interface RetrievalResponse {
  results: RetrievalResult[];
  latency_ms: LatencyBreakdown;
}

export type RetrievalTestResponse = RetrievalResponse;

export interface SourceHighlight {
  element_id: string;
  bbox: number[];
  text: string;
}

export interface SourcePreviewResponse {
  doc_id: string;
  page: number;
  preview_url: string;
  highlights: SourceHighlight[];
}

export interface KbPermissionEntry {
  user_id: string;
  user_name: string;
  role: 'admin' | 'editor' | 'viewer';
}

export interface AdminUser {
  user_id: string;
  email: string;
  name: string;
  role: string;
  created_at?: string;
}
