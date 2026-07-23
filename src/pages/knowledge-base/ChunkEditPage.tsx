import { useEffect, useState } from 'react';
import { Button, Card, Form, Input, Space, message } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import { deleteChunk, getChunk, updateChunk } from '@/api/chunks';

export default function ChunkEditPage() {
  const { kbId, docId, chunkId } = useParams<{
    kbId: string;
    docId: string;
    chunkId: string;
  }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<{ content: string }>();

  useEffect(() => {
    if (!chunkId) return;
    getChunk(chunkId).then((res) => {
      if (res.code === 0) form.setFieldsValue({ content: res.data.content });
      setLoading(false);
    });
  }, [chunkId, form]);

  if (!kbId || !docId || !chunkId) return null;

  const handleSave = async (values: { content: string }) => {
    setSaving(true);
    try {
      const res = await updateChunk(chunkId, values.content);
      if (res.code === 0) {
        message.success('分片已更新');
        navigate(`/knowledge-bases/${kbId}/documents`);
      } else {
        message.error(res.message || '保存失败');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const res = await deleteChunk(chunkId);
    if (res.code === 0) {
      message.success('分片已删除');
      navigate(`/knowledge-bases/${kbId}/documents`);
    }
  };

  return (
    <div>
      <PageHeader
        title="分片治理"
        description={`编辑分片 ${chunkId}`}
        extra={
          <Button onClick={() => navigate(`/knowledge-bases/${kbId}/documents`)}>
            返回文档管理
          </Button>
        }
      />

      <Card loading={loading}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="content" label="分片内容" rules={[{ required: true }]}>
            <Input.TextArea rows={12} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={saving}>
                保存
              </Button>
              <Button danger onClick={handleDelete}>
                删除分片
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
