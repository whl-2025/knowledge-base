import { mockRequest, request, USE_MOCK } from '@/api/request';
import type { ApiResponse } from '@/types';
import type {
  RetrievalResponse,
  RetrievalTestRequest,
  SourcePreviewResponse,
} from '@/types/knowledgeBase';

const MOCK_PARAGRAPHS = [
  {
    chunk_id: 'chunk_r_001',
    doc_id: 'doc_001',
    doc_name: '中华人民共和国个人信息保护法.pdf',
    chunk_type: 'section',
    content:
      '2021年8月20日，个人信息保护法经全国人大常委会表决通过，自2021年11月1日起施行。本法确立以告知—同意为核心原则，规范个人信息处理活动，保障自然人个人信息权益。',
    page_start: 3,
    score: 0.74,
  },
  {
    chunk_id: 'chunk_r_002',
    doc_id: 'doc_001',
    doc_name: '中华人民共和国个人信息保护法.pdf',
    chunk_type: 'article',
    content:
      '个人信息处理者处理个人信息，应当在事先充分告知的前提下取得个人同意；法律、行政法规规定处理个人信息应当取得单独同意或者书面同意的，从其规定。',
    page_start: 8,
    score: 0.68,
  },
  {
    chunk_id: 'chunk_r_003',
    doc_id: 'doc_001',
    doc_name: '中华人民共和国个人信息保护法.pdf',
    chunk_type: 'article',
    content:
      '处理敏感个人信息应当取得个人的单独同意；法律、行政法规规定应当取得书面同意的，从其规定。并向个人告知处理敏感个人信息的必要性以及对个人权益的影响。',
    page_start: 12,
    score: 0.65,
  },
  {
    chunk_id: 'chunk_r_004',
    doc_id: 'doc_001',
    doc_name: '中华人民共和国个人信息保护法.pdf',
    chunk_type: 'section',
    content:
      '个人信息处理者应当采取加密、去标识化等安全技术措施，并定期进行合规审计。发生或者可能发生个人信息泄露、篡改、丢失的，应当立即采取补救措施。',
    page_start: 18,
    score: 0.61,
  },
  {
    chunk_id: 'chunk_r_005',
    doc_id: 'doc_001',
    doc_name: '入网技术规范.pdf',
    chunk_type: 'article',
    content:
      '入网机构应满足国家信息安全等级保护相关要求，并完成专线或 VPN 接入。技术对接需提交接口联调报告、渗透测试报告及应急预案。',
    page_start: 12,
    score: 0.58,
  },
  {
    chunk_id: 'chunk_r_006',
    doc_id: 'doc_001',
    doc_name: '入网技术规范.pdf',
    chunk_type: 'article',
    content:
      '支付系统应支持国密算法套件，密钥管理符合金融行业密钥管理规范，日志留存不少于六个月，并支持监管抽查。',
    page_start: 15,
    score: 0.55,
  },
  {
    chunk_id: 'chunk_r_007',
    doc_id: 'doc_001',
    doc_name: '中华人民共和国个人信息保护法.pdf',
    chunk_type: 'chapter',
    content:
      '跨境提供个人信息应当通过国家网信部门组织的安全评估，或按照标准合同、认证等法定路径进行。关键信息基础设施运营者应将在境内收集的个人信息存储在境内。',
    page_start: 22,
    score: 0.52,
  },
  {
    chunk_id: 'chunk_r_008',
    doc_id: 'doc_001',
    doc_name: '中华人民共和国个人信息保护法.pdf',
    chunk_type: 'article',
    content:
      '个人有权查阅、复制其个人信息；发现信息有错误的，有权提出更正。个人信息处理者应当建立便捷的个人行使权利的申请受理和处理机制。',
    page_start: 25,
    score: 0.49,
  },
];

export async function runRetrievalTest(
  kbId: string,
  params: RetrievalTestRequest,
): Promise<ApiResponse<RetrievalResponse>> {
  if (USE_MOCK) {
    const kbName =
      kbId === 'kb_demo_002' ? '合规审查知识库' : '支付制度知识库';
    const topK = params.top_k ?? 20;
    const rerankTopK = params.rerank_top_k ?? 5;
    const limit = Math.min(topK, rerankTopK, MOCK_PARAGRAPHS.length);
    const results = MOCK_PARAGRAPHS.slice(0, limit).map((item) => ({
      ...item,
      kb_id: kbId,
      kb_name: kbName,
      page_end: item.page_start,
      element_ids: [`el_${item.chunk_id}`],
    }));
    return mockRequest(
      {
        results,
        latency_ms: { embedding: 80, milvus_hybrid: 120, rerank: 300, total: 520 },
      },
      800,
    );
  }
  return request<RetrievalResponse>(`/v1/knowledge-bases/${kbId}/retrieval-test`, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function fetchDocumentSource(
  docId: string,
  body: { page: number; element_ids: string[]; chunk_id?: string },
): Promise<ApiResponse<SourcePreviewResponse>> {
  if (USE_MOCK) {
    return mockRequest({
      doc_id: docId,
      page: body.page,
      preview_url: 'https://via.placeholder.com/800x1100?text=Document+Preview',
      highlights: body.element_ids.map((id, i) => ({
        element_id: id,
        bbox: [100, 200 + i * 80, 500, 260 + i * 80],
        text: `高亮元素 ${id}`,
      })),
    });
  }
  return request<SourcePreviewResponse>(`/v1/documents/${docId}/source`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
