import { useEffect, useState } from 'react';
import { Button, Table, Tag } from 'antd';
import { listChunks } from '@/api/chunks';
import type { ChunkItem } from '@/types/knowledgeBase';

interface ChunkTableProps {
  kbId: string;
  docId: string;
  onPreview?: (chunk: ChunkItem) => void;
}

const chunkTypeLabel: Record<string, string> = {
  document_title: '全文标题',
  chapter: '章',
  section: '节',
  article: '条',
};

export default function ChunkTable({ docId, onPreview }: ChunkTableProps) {
  const [data, setData] = useState<ChunkItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await listChunks(docId);
      if (res.code === 0) setData(res.data.items);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [docId]);

  return (
    <Table
      rowKey="chunk_id"
      loading={loading}
      dataSource={data}
      pagination={{ pageSize: 10 }}
      columns={[
        { title: '序号', dataIndex: 'chunk_index', width: 64 },
        {
          title: '类型',
          dataIndex: 'chunk_type',
          width: 100,
          render: (t: string | null | undefined) =>
            t ? chunkTypeLabel[t] ?? t : '—',
        },
        {
          title: '分片 ID',
          dataIndex: 'chunk_id',
          width: 120,
          ellipsis: true,
        },
        { title: '内容', dataIndex: 'content', ellipsis: true },
        {
          title: '页码',
          width: 100,
          render: (_, row) => {
            const start = row.page_start ?? '—';
            const end = row.page_end;
            if (end != null && end !== row.page_start) return `${start}-${end}`;
            return start;
          },
        },
        {
          title: '状态',
          dataIndex: 'status',
          width: 90,
          render: (s: string | undefined) => <Tag>{s ?? 'active'}</Tag>,
        },
        {
          title: '操作',
          width: 100,
          render: (_, row) => (
            <Button type="link" size="small" onClick={() => onPreview?.(row)}>
              溯源预览
            </Button>
          ),
        },
      ]}
    />
  );
}
