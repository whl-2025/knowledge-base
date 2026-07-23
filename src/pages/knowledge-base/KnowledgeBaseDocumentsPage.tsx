import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Modal, Space, Table, Tag, message } from 'antd';
import { ArrowLeftOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import DocumentIngestPanel from '@/components/knowledge-base/DocumentIngestPanel';
import DocumentParseCell from '@/components/knowledge-base/DocumentParseCell';
import ChunkTable from '@/components/knowledge-base/ChunkTable';
import SourcePreview from '@/components/knowledge-base/SourcePreview';
import { getKnowledgeBase } from '@/api/knowledgeBases';
import { deleteDocument, listDocuments } from '@/api/documents';
import type { ChunkItem, DocumentItem, KnowledgeBase } from '@/types/knowledgeBase';
import { setActiveDocId, setActiveKbId } from '@/utils/kbContext';
import { PARSE_STATUS_POLL_MS } from '@/constants/parsePoll';

import { isDocumentParseInProgress } from '@/utils/parseJob';

const parseStatusMap: Record<string, { color: string; text: string }> = {
  uploaded: { color: 'default', text: '已上传' },
  queued: { color: 'default', text: '排队' },
  parsing: { color: 'processing', text: '解析中' },
  indexing: { color: 'processing', text: '入库中' },
  ready: { color: 'success', text: '就绪' },
  failed: { color: 'error', text: '失败' },
};

/** 知识库文档子页：无单独菜单项，保留左侧栏；统一文件列表；分片管理在弹窗 */
export default function KnowledgeBaseDocumentsPage() {
  const { kbId } = useParams<{ kbId: string }>();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<KnowledgeBase | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [ingestVisible, setIngestVisible] = useState(false);
  const [sessionDocIds, setSessionDocIds] = useState<string[]>([]);
  const [chunkModalDoc, setChunkModalDoc] = useState<DocumentItem | null>(null);
  const [previewChunk, setPreviewChunk] = useState<{ docId: string; chunk: ChunkItem } | null>(
    null,
  );

  const load = useCallback(async (options?: { silent?: boolean }) => {
    if (!kbId) return;
    if (!options?.silent) setLoading(true);
    try {
      setActiveKbId(kbId);
      const [kbRes, docRes] = await Promise.all([
        getKnowledgeBase(kbId),
        listDocuments(kbId),
      ]);
      if (kbRes.code === 0) setDetail(kbRes.data);
      if (docRes.code === 0) setDocuments(docRes.data.items);
    } finally {
      if (!options?.silent) setLoading(false);
    }
  }, [kbId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const needsPoll = documents.some((d) => isDocumentParseInProgress(d.parse_status));
    if (!needsPoll) return undefined;
    const timer = window.setInterval(() => {
      load({ silent: true });
    }, PARSE_STATUS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [documents, load]);

  const handleUploadInSession = (docId: string) => {
    setSessionDocIds((prev) => (prev.includes(docId) ? prev : [...prev, docId]));
    load();
  };

  const handleDeleteDoc = (doc: DocumentItem) => {
    Modal.confirm({
      title: '删除文件？',
      content: `将删除「${doc.filename}」及其分片与索引。`,
      okType: 'danger',
      onOk: async () => {
        const res = await deleteDocument(doc.doc_id);
        if (res.code !== 0) {
          message.error(res.message || '删除失败');
          return;
        }
        message.success('已删除');
        setSessionDocIds((prev) => prev.filter((id) => id !== doc.doc_id));
        load();
      },
    });
  };

  const openIngest = () => {
    setSessionDocIds([]);
    setIngestVisible(true);
  };

  const finishIngest = () => {
    setIngestVisible(false);
    setSessionDocIds([]);
    load();
  };

  if (!kbId) return null;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 24,
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/knowledge-bases')}>
            返回列表
          </Button>
          <span style={{ fontSize: 18, fontWeight: 600 }}>{detail?.name ?? '知识库文档'}</span>
        </Space>
        {!ingestVisible ? (
          <Button type="primary" icon={<PlusOutlined />} onClick={openIngest}>
            新增文件
          </Button>
        ) : null}
      </div>

      {ingestVisible ? (
        <DocumentIngestPanel
          kbId={kbId}
          sessionDocIds={sessionDocIds}
          docNameMap={Object.fromEntries(documents.map((d) => [d.doc_id, d.filename]))}
          onUpload={handleUploadInSession}
          onFinished={finishIngest}
          onCancel={() => setIngestVisible(false)}
        />
      ) : null}

      <Card title="文件列表">
        <Table
          rowKey="doc_id"
          loading={loading}
          dataSource={documents}
          pagination={{ pageSize: 10 }}
          columns={[
            { title: '文件名称', dataIndex: 'filename' },
            { title: '类型', dataIndex: 'file_type', width: 72 },
            {
              title: '解析状态',
              dataIndex: 'parse_status',
              width: 100,
              render: (s: string) => {
                const m = parseStatusMap[s] ?? { color: 'default', text: s };
                return <Tag color={m.color}>{m.text}</Tag>;
              },
            },
            {
              title: '解析进度',
              width: 200,
              render: (_, row) => (
                <DocumentParseCell docId={row.doc_id} parseStatus={row.parse_status} />
              ),
            },
            {
              title: '分块数量',
              dataIndex: 'chunk_count',
              width: 100,
              align: 'center',
              render: (n: number | undefined) => (n != null ? n : '—'),
            },
            { title: '页数', dataIndex: 'page_count', width: 72 },
            { title: '上传时间', dataIndex: 'created_at', width: 180, ellipsis: true },
            {
              title: '操作',
              width: 160,
              render: (_, row) => (
                <Space size={0}>
                  <Button
                    type="link"
                    size="small"
                    disabled={!['ready', 'parsing', 'indexing'].includes(row.parse_status)}
                    onClick={() => {
                      setActiveDocId(row.doc_id);
                      setChunkModalDoc(row);
                    }}
                  >
                    分片管理
                  </Button>
                  <Button type="link" size="small" danger onClick={() => handleDeleteDoc(row)}>
                    删除
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={chunkModalDoc ? `分片管理 — ${chunkModalDoc.filename}` : '分片管理'}
        open={chunkModalDoc != null}
        onCancel={() => setChunkModalDoc(null)}
        footer={null}
        width={1080}
        destroyOnClose
      >
        {chunkModalDoc ? (
          <ChunkTable
            kbId={kbId}
            docId={chunkModalDoc.doc_id}
            onPreview={(chunk) => {
              setPreviewChunk({ docId: chunkModalDoc.doc_id, chunk });
            }}
          />
        ) : null}
      </Modal>

      {previewChunk ? (
        <SourcePreview
          open
          docId={previewChunk.docId}
          page={previewChunk.chunk.page_start ?? 1}
          elementIds={previewChunk.chunk.element_ids ?? []}
          chunkId={previewChunk.chunk.chunk_id}
          onClose={() => setPreviewChunk(null)}
        />
      ) : null}
    </div>
  );
}
