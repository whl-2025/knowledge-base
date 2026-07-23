import { useEffect, useState } from 'react';
import { Alert, Button, Spin, Steps, Tag } from 'antd';
import { getParseJob, retryParse } from '@/api/documents';
import { PARSE_STATUS_POLL_MS } from '@/constants/parsePoll';
import type { ParseJobResponse } from '@/types/knowledgeBase';

interface ParseStatusTimelineProps {
  docId: string;
}

function statusTag(status: ParseJobResponse['status']) {
  const map = {
    queued: { color: 'default', text: '排队中' },
    running: { color: 'processing', text: '解析中' },
    completed: { color: 'success', text: '已完成' },
    failed: { color: 'error', text: '失败' },
  } as const;
  const item = map[status];
  return <Tag color={item.color}>{item.text}</Tag>;
}

export default function ParseStatusTimeline({ docId }: ParseStatusTimelineProps) {
  const [job, setJob] = useState<ParseJobResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);

  const load = async () => {
    try {
      const res = await getParseJob(docId);
      if (res.code === 0) setJob(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    load();
  }, [docId]);

  useEffect(() => {
    if (!job || job.status === 'completed' || job.status === 'failed') return undefined;
    const timer = window.setInterval(load, PARSE_STATUS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [job?.status, docId]);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const res = await retryParse(docId);
      if (res.code === 0) setJob(res.data);
    } finally {
      setRetrying(false);
    }
  };

  if (loading && !job) {
    return <Spin />;
  }

  if (!job) return null;

  const steps = job.steps ?? [];
  const currentIndex = steps.findIndex((s) => s.status === 'running');
  const current = currentIndex >= 0 ? currentIndex : steps.filter((s) => s.status === 'completed').length;

  return (
    <div>
      <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        任务 {job.job_id || '-'} {statusTag(job.status)}
        {job.retry_count != null ? (
          <span style={{ color: '#999', fontSize: 12 }}>
            重试 {job.retry_count}/{job.max_retries ?? 3}
          </span>
        ) : null}
      </div>
      {steps.length > 0 ? (
        <Steps
          size="small"
          direction="vertical"
          current={current}
          status={job.status === 'failed' ? 'error' : undefined}
          items={steps.map((s) => ({
            title: s.step_name,
            description: s.status,
          }))}
        />
      ) : null}
      {job.status === 'failed' ? (
        <Alert
          style={{ marginTop: 16 }}
          type="error"
          showIcon
          message={`步骤 ${job.current_step ?? '-'} 失败`}
          action={
            <Button size="small" loading={retrying} onClick={handleRetry}>
              重试解析
            </Button>
          }
        />
      ) : null}
    </div>
  );
}
