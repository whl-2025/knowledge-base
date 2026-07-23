import { useEffect, useState } from 'react';
import { Modal, Spin, Typography } from 'antd';
import { fetchDocumentSource } from '@/api/retrieval';
import type { SourcePreviewResponse } from '@/types/knowledgeBase';

const { Text } = Typography;

interface SourcePreviewProps {
  open: boolean;
  docId: string;
  page: number;
  elementIds: string[];
  chunkId?: string;
  onClose: () => void;
}

export default function SourcePreview({
  open,
  docId,
  page,
  elementIds,
  chunkId,
  onClose,
}: SourcePreviewProps) {
  const [data, setData] = useState<SourcePreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetchDocumentSource(docId, { page, element_ids: elementIds, chunk_id: chunkId })
      .then((res) => {
        if (res.code === 0) setData(res.data);
      })
      .finally(() => setLoading(false));
  }, [open, docId, page, elementIds.join(','), chunkId]);

  return (
    <Modal
      title={`文件预览 · 第 ${page} 页`}
      open={open}
      onCancel={onClose}
      footer={null}
      width={880}
      destroyOnClose
    >
      {loading ? (
        <Spin />
      ) : data ? (
        <div>
          <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}>
            <img
              src={data.preview_url}
              alt="preview"
              style={{ maxWidth: '100%', border: '1px solid #f0f0f0' }}
            />
            {data.highlights.map((h) => (
              <div
                key={h.element_id}
                title={h.text}
                style={{
                  position: 'absolute',
                  left: `${h.bbox[0] / 8}px`,
                  top: `${h.bbox[1] / 8}px`,
                  width: `${(h.bbox[2] - h.bbox[0]) / 8}px`,
                  height: `${(h.bbox[3] - h.bbox[1]) / 8}px`,
                  border: '2px solid #1677ff',
                  background: 'rgba(22, 119, 255, 0.15)',
                  pointerEvents: 'none',
                }}
              />
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            {data.highlights.map((h) => (
              <div key={h.element_id}>
                <Text type="secondary">{h.element_id}: </Text>
                <Text>{h.text}</Text>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
