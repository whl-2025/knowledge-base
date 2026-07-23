import type {
  ChunkResponse,
  DocumentResponse,
  KnowledgeBaseResponse,
  ParseJobResponse,
  ParseJobStep,
} from '@/types/knowledgeBase';

export const MOCK_PARSE_STEP_NAMES = [
  'file_download',
  'type_detect',
  'mineru_parse',
  'normalize',
  'chunk_generate',
  'embedding',
  'mysql_write',
  'milvus_index',
  'status_finalize',
  'complete',
];

export function buildParseSteps(completedCount: number, running: boolean): ParseJobStep[] {
  return MOCK_PARSE_STEP_NAMES.map((step_name, index) => {
    if (index < completedCount) {
      return { step_name, status: 'completed', retry_count: 0, duration_ms: 120 + index * 30 };
    }
    if (index === completedCount && running) {
      return { step_name, status: 'running', retry_count: 0 };
    }
    return { step_name, status: 'pending', retry_count: 0 };
  });
}

function inferFileType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() ?? 'pdf';
  if (['pdf', 'docx', 'xlsx', 'md', 'txt'].includes(ext)) return ext;
  return 'pdf';
}

export const mockKnowledgeBases: KnowledgeBaseResponse[] = [
  {
    kb_id: 'kb_demo_001',
    name: '支付制度知识库',
    description: '支付相关制度、规范、操作手册',
    embedding_model: 'bge-m3',
    rerank_model: 'qwen3-reranker-0.6B',
    visibility: 'private',
    status: 'active',
    doc_count: 2,
    chunk_count: 2,
    total_size_bytes: 3072000,
    created_at: '2026-07-01T10:00:00Z',
  },
  {
    kb_id: 'kb_demo_002',
    name: '合规审查知识库',
    description: '合规条款与审查要点',
    embedding_model: 'bge-m3',
    rerank_model: 'qwen3-reranker-0.6B',
    visibility: 'private',
    status: 'active',
    doc_count: 0,
    chunk_count: 0,
    total_size_bytes: 0,
    created_at: '2026-07-10T08:00:00Z',
  },
];

export const mockDocuments: Record<string, DocumentResponse[]> = {
  kb_demo_001: [
    {
      doc_id: 'doc_001',
      kb_id: 'kb_demo_001',
      filename: '入网技术规范.pdf',
      file_type: 'pdf',
      file_size: 2048000,
      file_hash: 'sha256_demo_001',
      page_count: 48,
      parse_status: 'ready',
      chunk_count: 2,
      created_at: '2026-07-05T09:00:00Z',
    },
    {
      doc_id: 'doc_002',
      kb_id: 'kb_demo_001',
      filename: '操作手册-v2.pdf',
      file_type: 'pdf',
      file_size: 1024000,
      file_hash: 'sha256_demo_002',
      page_count: 0,
      parse_status: 'parsing',
      chunk_count: 0,
      created_at: '2026-07-18T14:00:00Z',
    },
  ],
  kb_demo_002: [],
};

const mockJobProgress: Record<string, number> = {
  doc_002: 4,
};

export const mockParseJobs: Record<string, ParseJobResponse> = {
  doc_001: {
    job_id: 'job_001',
    doc_id: 'doc_001',
    status: 'completed',
    current_step: 'complete',
    retry_count: 0,
    max_retries: 3,
    steps: buildParseSteps(MOCK_PARSE_STEP_NAMES.length, false),
  },
  doc_002: {
    job_id: 'job_002',
    doc_id: 'doc_002',
    status: 'running',
    current_step: 'chunk_generate',
    retry_count: 0,
    max_retries: 3,
    steps: buildParseSteps(mockJobProgress.doc_002, true),
  },
};

export const mockChunks: Record<string, ChunkResponse[]> = {
  doc_001: [
    {
      chunk_id: 'chunk_001',
      kb_id: 'kb_demo_001',
      doc_id: 'doc_001',
      content: '入网机构应满足国家信息安全等级保护相关要求，并完成专线或 VPN 接入。',
      chunk_type: 'article',
      chunk_index: 0,
      page_start: 12,
      page_end: 12,
      element_ids: ['el_1', 'el_2'],
      status: 'active',
    },
    {
      chunk_id: 'chunk_002',
      kb_id: 'kb_demo_001',
      doc_id: 'doc_001',
      content: '技术对接需提交接口联调报告、渗透测试报告及应急预案。',
      chunk_type: 'article',
      chunk_index: 1,
      page_start: 13,
      page_end: 13,
      element_ids: ['el_3'],
      status: 'active',
    },
  ],
  doc_002: [],
};

let kbSeq = 3;
let docSeq = 3;

export function mockCreateKb(params: Omit<KnowledgeBaseResponse, 'kb_id'>): KnowledgeBaseResponse {
  const kb: KnowledgeBaseResponse = {
    ...params,
    kb_id: `kb_demo_${String(kbSeq++).padStart(3, '0')}`,
    status: params.status ?? 'active',
    doc_count: 0,
    chunk_count: 0,
    total_size_bytes: 0,
    created_at: new Date().toISOString(),
  };
  mockKnowledgeBases.unshift(kb);
  mockDocuments[kb.kb_id] = [];
  return kb;
}

export function mockUploadDocument(kbId: string, filename: string): DocumentResponse {
  const doc: DocumentResponse = {
    doc_id: `doc_${String(docSeq++).padStart(3, '0')}`,
    kb_id: kbId,
    filename,
    file_type: inferFileType(filename),
    file_size: 512000,
    file_hash: `sha256_${Date.now()}`,
    page_count: 0,
    parse_status: 'uploaded',
    chunk_count: 0,
    created_at: new Date().toISOString(),
  };
  if (!mockDocuments[kbId]) mockDocuments[kbId] = [];
  mockDocuments[kbId].unshift(doc);
  mockJobProgress[doc.doc_id] = 0;
  mockStartParse(doc.doc_id);
  const kb = mockKnowledgeBases.find((k) => k.kb_id === kbId);
  if (kb) {
    kb.doc_count = (kb.doc_count ?? 0) + 1;
    kb.total_size_bytes = (kb.total_size_bytes ?? 0) + doc.file_size;
  }
  return doc;
}

export function mockStartParse(docId: string) {
  mockJobProgress[docId] = 0;
  mockParseJobs[docId] = {
    job_id: `job_${docId}`,
    doc_id: docId,
    status: 'running',
    current_step: MOCK_PARSE_STEP_NAMES[0],
    retry_count: 0,
    max_retries: 3,
    steps: buildParseSteps(0, true),
  };
  for (const docs of Object.values(mockDocuments)) {
    const doc = docs.find((d) => d.doc_id === docId);
    if (doc) doc.parse_status = 'parsing';
  }
}

export function mockTickParseJob(docId: string) {
  const job = mockParseJobs[docId];
  if (!job || job.status !== 'running') return;
  let step = mockJobProgress[docId] ?? 0;
  step += 1;
  mockJobProgress[docId] = step;
  job.steps = buildParseSteps(step, step < MOCK_PARSE_STEP_NAMES.length);
  job.current_step = MOCK_PARSE_STEP_NAMES[Math.min(step, MOCK_PARSE_STEP_NAMES.length - 1)];
  if (step >= MOCK_PARSE_STEP_NAMES.length) {
    job.status = 'completed';
    job.current_step = 'complete';
    for (const docs of Object.values(mockDocuments)) {
      const doc = docs.find((d) => d.doc_id === docId);
      if (doc) {
        doc.parse_status = 'ready';
        doc.page_count = 24;
      }
    }
    if (!mockChunks[docId]?.length) {
      const kbId = Object.entries(mockDocuments).find(([, list]) =>
        list.some((d) => d.doc_id === docId),
      )?.[0];
      mockChunks[docId] = [
        {
          chunk_id: `chunk_${docId}_1`,
          kb_id: kbId ?? 'kb_demo_001',
          doc_id: docId,
          content: '（示例）解析完成后自动生成的制度条款分片内容。',
          chunk_type: 'section',
          chunk_index: 0,
          page_start: 1,
          page_end: 1,
          element_ids: ['el_auto_1'],
          status: 'active',
        },
      ];
      const doc = mockDocuments[kbId ?? '']?.find((d) => d.doc_id === docId);
      if (doc) doc.chunk_count = mockChunks[docId].length;
    }
  }
}

export function syncKbChunkCounts(kbId: string) {
  const kb = mockKnowledgeBases.find((k) => k.kb_id === kbId);
  if (!kb) return;
  const docs = mockDocuments[kbId] ?? [];
  kb.chunk_count = docs.reduce((sum, d) => sum + (d.chunk_count ?? 0), 0);
}
