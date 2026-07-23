import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  InputNumber,
  Popover,
  Row,
  Select,
  Space,
  Table,
  Typography,
} from 'antd';
import {
  AppstoreOutlined,
  ExportOutlined,
  FilePdfOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import SourcePreview from '@/components/knowledge-base/SourcePreview';
import { listKnowledgeBases } from '@/api/knowledgeBases';
import { runRetrievalTest } from '@/api/retrieval';
import type { KnowledgeBase, RetrievalResult } from '@/types/knowledgeBase';
import { setActiveKbId } from '@/utils/kbContext';

const { Title, Text, Paragraph, Link } = Typography;

const QUERY_MAX = 200;

interface RecallSettings {
  score_threshold: number;
  top_k: number;
  rerank_top_k: number;
  retrieval_mode: 'hybrid' | 'dense_only' | 'sparse_only';
}

interface RecallHistoryRow {
  key: string;
  kb_id: string;
  kb_name: string;
  query: string;
  time: string;
  results: RetrievalResult[];
}

const defaultSettings: RecallSettings = {
  score_threshold: 0.5,
  top_k: 20,
  rerank_top_k: 8,
  retrieval_mode: 'hybrid',
};

function formatTime(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function chunkDisplayName(result: RetrievalResult, index: number) {
  const tail = result.chunk_id.replace(/^chunk_?/i, '');
  if (/^\d+$/.test(tail)) return `Chunk-${tail}`;
  return `Chunk-${index + 1}`;
}

export default function RetrievalTestPage() {
  const { kbId: routeKbId } = useParams<{ kbId: string }>();
  const navigate = useNavigate();
  const [kbList, setKbList] = useState<KnowledgeBase[]>([]);
  const [selectedKbId, setSelectedKbId] = useState<string | undefined>(routeKbId);
  const [query, setQuery] = useState('');
  const [settings, setSettings] = useState<RecallSettings>(defaultSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsForm] = Form.useForm<RecallSettings>();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RetrievalResult[]>([]);
  const [history, setHistory] = useState<RecallHistoryRow[]>([]);
  const [preview, setPreview] = useState<RetrievalResult | null>(null);

  useEffect(() => {
    listKnowledgeBases().then((res) => {
      if (res.code === 0) setKbList(res.data.items.filter((k) => k.status === 'active'));
    });
  }, []);

  useEffect(() => {
    if (routeKbId) setSelectedKbId(routeKbId);
  }, [routeKbId]);

  const selectedKb = useMemo(
    () => kbList.find((k) => k.kb_id === selectedKbId),
    [kbList, selectedKbId],
  );

  const visibleResults = useMemo(
    () => results.filter((r) => r.score >= settings.score_threshold),
    [results, settings.score_threshold],
  );

  const handleKbChange = (id: string) => {
    setSelectedKbId(id);
    setActiveKbId(id);
    navigate(`/knowledge-bases/${id}/retrieval-test`);
  };

  const applySettings = (values: RecallSettings) => {
    setSettings(values);
    setSettingsOpen(false);
  };

  const runTest = async () => {
    const text = query.trim();
    if (!text || !selectedKbId) return;
    setLoading(true);
    try {
      const res = await runRetrievalTest(selectedKbId, {
        query: text,
        top_k: settings.top_k,
        rerank_top_k: settings.rerank_top_k,
        retrieval_mode: settings.retrieval_mode,
      });
      if (res.code !== 0) return;
      const filtered = res.data.results.filter((r) => r.score >= settings.score_threshold);
      setResults(filtered);
      const row: RecallHistoryRow = {
        key: `${Date.now()}`,
        kb_id: selectedKbId,
        kb_name: selectedKb?.name ?? selectedKbId,
        query: text,
        time: formatTime(new Date()),
        results: filtered,
      };
      setHistory((prev) => [row, ...prev].slice(0, 20));
    } finally {
      setLoading(false);
    }
  };

  const loadHistoryRow = (row: RecallHistoryRow) => {
    setQuery(row.query);
    if (row.kb_id !== selectedKbId) handleKbChange(row.kb_id);
    setResults(row.results);
  };

  const settingsPopover = (
    <Form
      form={settingsForm}
      layout="vertical"
      initialValues={settings}
      style={{ width: 280 }}
      onFinish={applySettings}
    >
      <Form.Item
        name="score_threshold"
        label="Score 阈值"
        rules={[{ required: true }]}
        tooltip="低于该分数的结果将被过滤"
      >
        <InputNumber min={0} max={1} step={0.01} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item name="top_k" label="Top K" rules={[{ required: true }]}>
        <InputNumber min={1} max={100} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item name="rerank_top_k" label="Rerank Top K" rules={[{ required: true }]}>
        <InputNumber min={1} max={20} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item name="retrieval_mode" label="检索模式">
        <Select
          options={[
            { value: 'hybrid', label: 'hybrid' },
            { value: 'dense_only', label: 'dense_only' },
            { value: 'sparse_only', label: 'sparse_only' },
          ]}
        />
      </Form.Item>
      <Button type="primary" htmlType="submit" block>
        确定
      </Button>
    </Form>
  );

  if (!routeKbId && !selectedKbId) return null;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <Title level={4} style={{ marginBottom: 4 }}>
          召回测试
        </Title>
        <Text type="secondary">根据给定的查询文本测试知识的召回效果。</Text>
      </div>

      <Row gutter={16} align="stretch">
        <Col xs={24} lg={12}>
          <Card styles={{ body: { padding: 16 } }} style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 12 }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 6 }}>
                知识库
              </Text>
              <Select
                style={{ width: '100%' }}
                placeholder="选择知识库"
                value={selectedKbId}
                options={kbList.map((k) => ({ value: k.kb_id, label: k.name }))}
                onChange={handleKbChange}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <Text strong>源文本</Text>
              <Popover
                open={settingsOpen}
                onOpenChange={(open) => {
                  setSettingsOpen(open);
                  if (open) settingsForm.setFieldsValue(settings);
                }}
                trigger="click"
                placement="bottomRight"
                content={settingsPopover}
              >
                <Button type="text" size="small" icon={<AppstoreOutlined />}>
                  召回设置
                </Button>
              </Popover>
            </div>

            <Input.TextArea
              value={query}
              onChange={(e) => setQuery(e.target.value.slice(0, QUERY_MAX))}
              placeholder="输入测试查询，例如：个人信息保护法 核心条款"
              autoSize={{ minRows: 6, maxRows: 10 }}
              style={{ marginBottom: 8 }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {query.length} / {QUERY_MAX}
              </Text>
              <Button type="primary" loading={loading} disabled={!query.trim()} onClick={runTest}>
                测试
              </Button>
            </div>
          </Card>

          <Card title="记录" styles={{ body: { padding: 0 } }}>
            <Table<RecallHistoryRow>
              size="small"
              rowKey="key"
              dataSource={history}
              pagination={{ pageSize: 5, size: 'small' }}
              locale={{ emptyText: '暂无测试记录' }}
              onRow={(row) => ({
                onClick: () => loadHistoryRow(row),
                style: { cursor: 'pointer' },
              })}
              columns={[
                {
                  title: '知识库',
                  dataIndex: 'kb_name',
                  width: 120,
                  ellipsis: true,
                  render: (name: string) => (
                    <Space size={4}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: '#1677ff',
                          display: 'inline-block',
                        }}
                      />
                      <span>{name}</span>
                    </Space>
                  ),
                },
                { title: '文本', dataIndex: 'query', ellipsis: true },
                { title: '时间', dataIndex: 'time', width: 140 },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <div
            style={{
              background: '#f5f5f5',
              borderRadius: 12,
              padding: 16,
              minHeight: 560,
              height: '100%',
            }}
          >
            <Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>
              {visibleResults.length} 个召回段落
            </Title>

            {visibleResults.length === 0 ? (
              <Empty description="执行测试后，召回段落将展示在此处" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {visibleResults.map((item, index) => (
                  <Card
                    key={item.chunk_id}
                    styles={{ body: { padding: '16px 20px' } }}
                    style={{ borderRadius: 12, border: '1px solid #f0f0f0' }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginBottom: 12,
                      }}
                    >
                      <Space size={12}>
                        <Text type="secondary">{chunkDisplayName(item, index)}</Text>
                        <Text type="secondary">{item.content.length} 字符</Text>
                      </Space>
                      <div
                        style={{
                          background: '#1677ff',
                          color: '#fff',
                          borderRadius: 6,
                          padding: '4px 10px',
                          fontSize: 12,
                          fontWeight: 600,
                          lineHeight: 1.2,
                        }}
                      >
                        <div style={{ fontSize: 10, opacity: 0.85 }}>SCORE</div>
                        <div>{item.score.toFixed(2)}</div>
                      </div>
                    </div>

                    <Paragraph style={{ marginBottom: 12, whiteSpace: 'pre-wrap' }}>
                      {item.content}
                    </Paragraph>

                    {item.page_start != null ? (
                      <Link
                        style={{ fontSize: 13, display: 'block', marginBottom: 12 }}
                        onClick={() => setPreview(item)}
                      >
                        {selectedKbId
                          ? `/knowledge-bases/${selectedKbId}/documents/${item.doc_id}#page-${item.page_start}`
                          : `#page-${item.page_start}`}
                      </Link>
                    ) : null}

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderTop: '1px solid #f0f0f0',
                        paddingTop: 12,
                      }}
                    >
                      <Space>
                        <FilePdfOutlined style={{ color: '#cf1322', fontSize: 18 }} />
                        <Text>{item.doc_name}</Text>
                      </Space>
                      <Button
                        type="link"
                        size="small"
                        icon={<ExportOutlined />}
                        onClick={() => setPreview(item)}
                      >
                        打开
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </Col>
      </Row>

      {preview ? (
        <SourcePreview
          open
          docId={preview.doc_id}
          page={preview.page_start ?? 1}
          elementIds={preview.element_ids ?? []}
          chunkId={preview.chunk_id}
          onClose={() => setPreview(null)}
        />
      ) : null}
    </div>
  );
}
