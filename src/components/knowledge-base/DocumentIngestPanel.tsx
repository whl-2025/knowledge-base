import { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Radio,
  Select,
  Space,
  Steps,
  Table,
  Typography,
} from 'antd';
import { CheckCircleFilled } from '@ant-design/icons';
import FileUploader from '@/components/knowledge-base/FileUploader';
import { listChunks } from '@/api/chunks';
import { getParseJob, startParse } from '@/api/documents';
import { PARSE_STATUS_POLL_MS } from '@/constants/parsePoll';
import type { ChunkItem } from '@/types/knowledgeBase';

const { Paragraph, Text } = Typography;

const CHUNK_STRATEGIES = [
  {
    value: 'policy_default',
    label: 'policy_default',
    desc: '政策制度默认分片（OpenAPI strategy_type）。',
  },
  {
    value: 'fixed_size',
    label: 'fixed_size',
    desc: '固定 token 窗口分片。',
  },
];

interface DocumentIngestPanelProps {
  kbId: string;
  sessionDocIds: string[];
  docNameMap: Record<string, string>;
  onUpload: (docId: string) => void;
  onFinished: () => void;
  onCancel: () => void;
}

export default function DocumentIngestPanel({
  kbId,
  sessionDocIds,
  docNameMap,
  onUpload,
  onFinished,
  onCancel,
}: DocumentIngestPanelProps) {
  const [step, setStep] = useState(0);
  const [chunkStrategy, setChunkStrategy] = useState('policy_default');
  const [targetDocId, setTargetDocId] = useState<string | null>(null);
  const [chunks, setChunks] = useState<ChunkItem[]>([]);
  const [fileUploading, setFileUploading] = useState(false);
  const [allSessionChunked, setAllSessionChunked] = useState(false);

  useEffect(() => {
    if (!sessionDocIds.length) {
      setAllSessionChunked(false);
      return;
    }
    let cancelled = false;
    const check = async () => {
      const results = await Promise.all(sessionDocIds.map((id) => getParseJob(id)));
      if (cancelled) return;
      const chunked = results.every((r) => {
        if (r.code !== 0) return false;
        if (r.data.status === 'completed') return true;
        const chunkStep = r.data.steps?.find((s) => s.step_name === 'chunk_generate');
        return chunkStep?.status === 'completed';
      });
      setAllSessionChunked(chunked);
    };
    check();
    const timer = window.setInterval(check, PARSE_STATUS_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [sessionDocIds]);

  useEffect(() => {
    if (sessionDocIds.length && !targetDocId) {
      setTargetDocId(sessionDocIds[0]);
    }
  }, [sessionDocIds, targetDocId]);

  useEffect(() => {
    if (step !== 1 || !targetDocId) return;
    listChunks(targetDocId).then((res) => {
      if (res.code === 0) setChunks(res.data.items);
    });
    const timer = window.setInterval(() => {
      listChunks(targetDocId).then((res) => {
        if (res.code === 0) setChunks(res.data.items);
      });
    }, PARSE_STATUS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [step, targetDocId]);

  const ensureParseStarted = async () => {
    await Promise.all(
      sessionDocIds.map(async (docId) => {
        const res = await getParseJob(docId);
        if (res.code !== 0) return;
        if (!res.data.job_id) {
          await startParse(docId, { parse_mode: 'policy_parse' });
        }
      }),
    );
  };

  const goToChunkStep = async () => {
    await ensureParseStarted();
    setStep(1);
  };

  const uploadStepReady =
    sessionDocIds.length > 0 && !fileUploading;

  return (
    <Card
      title="新增文件"
      style={{ marginBottom: 16 }}
      extra={
        <Button type="link" onClick={onCancel}>
          收起
        </Button>
      }
    >
      <Steps
        current={step}
        size="small"
        style={{ marginBottom: 24 }}
        items={[{ title: '上传文件' }, { title: '选择分块' }, { title: '完成' }]}
      />

      {step === 0 ? (
        <div>
          <Paragraph type="secondary">
            上传完成后点击「下一步」；解析与分块在后台自动进行，无需在文件列表手动点击解析。
          </Paragraph>
          <FileUploader
            kbId={kbId}
            onUploadingChange={setFileUploading}
            onUploaded={(docId) => onUpload(docId)}
          />
        </div>
      ) : null}

      {step === 1 ? (
        <div>
          <Paragraph type="secondary">
            选择分块策略并预览分片；分块完成后可进入下一步。
            {!allSessionChunked ? (
              <Text type="warning"> 分块处理中，请稍候…</Text>
            ) : (
              <Text type="success"> 分块已完成。</Text>
            )}
          </Paragraph>
          {sessionDocIds.length > 1 ? (
            <Select
              style={{ width: 280, marginBottom: 16 }}
              placeholder="选择文档"
              value={targetDocId ?? undefined}
              options={sessionDocIds.map((id) => ({
                value: id,
                label: docNameMap[id] ?? id,
              }))}
              onChange={setTargetDocId}
            />
          ) : null}
          <Radio.Group
            value={chunkStrategy}
            onChange={(e) => setChunkStrategy(e.target.value)}
            style={{ width: '100%' }}
          >
            <Space direction="vertical" style={{ width: '100%' }}>
              {CHUNK_STRATEGIES.map((s) => (
                <Radio key={s.value} value={s.value} style={{ alignItems: 'flex-start' }}>
                  <div>
                    <div>{s.label}</div>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {s.desc}
                    </Text>
                  </div>
                </Radio>
              ))}
            </Space>
          </Radio.Group>
          {targetDocId ? (
            <Table
              style={{ marginTop: 16 }}
              rowKey="chunk_id"
              size="small"
              dataSource={chunks}
              pagination={{ pageSize: 5 }}
              locale={{ emptyText: allSessionChunked ? '暂无分片' : '分块生成中…' }}
              columns={[
                { title: '内容', dataIndex: 'content', ellipsis: true },
                { title: '页码', width: 80, render: (_, r) => r.page_start },
              ]}
            />
          ) : null}
        </div>
      ) : null}

      {step === 2 ? (
        <div style={{ padding: '24px 0', textAlign: 'center' }}>
          <CheckCircleFilled style={{ fontSize: 72, color: '#52c41a' }} />
          <div style={{ marginTop: 16, fontSize: 20, fontWeight: 500 }}>处理中</div>
          <Paragraph type="secondary" style={{ marginTop: 8 }}>
            在文件列表查看解析进度。
          </Paragraph>
          <Button type="primary" size="large" onClick={onFinished} style={{ marginTop: 16 }}>
            返回文件列表
          </Button>
        </div>
      ) : null}

      {step < 2 ? (
        <div style={{ marginTop: 24 }}>
          <Space>
            <Button onClick={onCancel}>取消</Button>
            {step > 0 ? <Button onClick={() => setStep((s) => s - 1)}>上一步</Button> : null}
            {step === 0 ? (
              <Button type="primary" disabled={!uploadStepReady} onClick={() => void goToChunkStep()}>
                下一步
              </Button>
            ) : null}
            {step === 1 ? (
              <Button
                type="primary"
                disabled={!allSessionChunked}
                onClick={() => setStep(2)}
              >
                下一步
              </Button>
            ) : null}
          </Space>
        </div>
      ) : null}
    </Card>
  );
}
