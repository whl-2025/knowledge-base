import { useEffect, useRef, useState } from 'react';
import { Button, Progress, Space, Typography } from 'antd';
import { getParseJob, retryParse, startParse } from '@/api/documents';
import { PARSE_STATUS_POLL_MS } from '@/constants/parsePoll';
import type { DocumentParseStatus, ParseJobResponse } from '@/types/knowledgeBase';
import { parseJobProgressPercent } from '@/utils/parseJob';

const { Text } = Typography;

interface DocumentParseCellProps {
  docId: string;
  parseStatus?: DocumentParseStatus;
}

export default function DocumentParseCell({ docId, parseStatus }: DocumentParseCellProps) {
  const [job, setJob] = useState<ParseJobResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const autoStartRef = useRef(false);

  const load = async () => {
    const res = await getParseJob(docId);
    if (res.code === 0) setJob(res.data);
  };

  useEffect(() => {
    autoStartRef.current = false;
    load();
  }, [docId]);

  useEffect(() => {
    if (autoStartRef.current) return;
    const shouldAutoStart =
      parseStatus === 'uploaded' ||
      (job != null && job.status === 'queued' && !job.job_id);
    if (!shouldAutoStart) return;

    autoStartRef.current = true;
    setLoading(true);
    startParse(docId, { parse_mode: 'policy_parse' })
      .then(() => load())
      .finally(() => setLoading(false));
  }, [docId, job, parseStatus]);

  useEffect(() => {
    if (!job || job.status === 'completed' || job.status === 'failed') return undefined;
    const timer = window.setInterval(load, PARSE_STATUS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [job?.status, docId]);

  const handleRetry = async () => {
    setLoading(true);
    try {
      await retryParse(docId);
      await load();
    } finally {
      setLoading(false);
    }
  };

  if (parseStatus === 'uploaded' && (!job || !job.job_id)) {
    return (
      <Space direction="vertical" size={4} style={{ width: '100%', minWidth: 160 }}>
        <Progress percent={loading ? 5 : 0} size="small" status="active" />
        <Text type="secondary" style={{ fontSize: 12 }}>
          等待自动解析…
        </Text>
      </Space>
    );
  }

  if (!job || (job.status === 'queued' && !job.job_id)) {
    return (
      <Space direction="vertical" size={4} style={{ width: '100%', minWidth: 160 }}>
        <Progress percent={loading ? 8 : 0} size="small" status="active" />
        <Text type="secondary" style={{ fontSize: 12 }}>
          排队中…
        </Text>
      </Space>
    );
  }

  if (job.status === 'completed') {
    return <Text type="success">已完成</Text>;
  }

  if (job.status === 'failed') {
    return (
      <Space>
        <Text type="danger">失败</Text>
        <Button size="small" loading={loading} onClick={handleRetry}>
          重试
        </Button>
      </Space>
    );
  }

  const percent = parseJobProgressPercent(job);

  return (
    <Space direction="vertical" size={4} style={{ width: '100%', minWidth: 160 }}>
      <Progress percent={percent} size="small" status="active" />
      <Text type="secondary" style={{ fontSize: 12 }}>
        {job.current_step ?? 'running'}
      </Text>
    </Space>
  );
}
