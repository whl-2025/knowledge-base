import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Descriptions, Form, Input, Modal, Select, Space, Table, Tag, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import {
  createKnowledgeBase,
  deleteKnowledgeBase,
  getKnowledgeBase,
  listKnowledgeBases,
  updateKnowledgeBase,
} from '@/api/knowledgeBases';
import type { CreateKnowledgeBaseParams, KnowledgeBase, KnowledgeBaseUpdate } from '@/types/knowledgeBase';

type KbFormValues = CreateKnowledgeBaseParams & { strategy_type: string };
import { setActiveKbId } from '@/utils/kbContext';

export default function KnowledgeBaseListPage() {
  const navigate = useNavigate();
  const [list, setList] = useState<KnowledgeBase[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [detailKbId, setDetailKbId] = useState<string | null>(null);
  const [detail, setDetail] = useState<KnowledgeBase | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editingKbId, setEditingKbId] = useState<string | null>(null);
  const [form] = Form.useForm<KbFormValues>();
  const [editForm] = Form.useForm<KbFormValues>();

  const loadList = useCallback(async () => {
    setListLoading(true);
    try {
      const res = await listKnowledgeBases();
      if (res.code === 0) setList(res.data.items);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const loadDetail = async (id: string) => {
    setDetailKbId(id);
    setDetailLoading(true);
    try {
      const res = await getKnowledgeBase(id);
      if (res.code === 0) setDetail(res.data);
    } finally {
      setDetailLoading(false);
    }
  };

  const goDocuments = (id: string) => {
    setActiveKbId(id);
    navigate(`/knowledge-bases/${id}/documents`);
  };

  const handleCreate = async (values: KbFormValues) => {
    setCreateLoading(true);
    try {
      const res = await createKnowledgeBase({
        name: values.name,
        description: values.description,
        embedding_model: values.embedding_model,
        rerank_model: values.rerank_model,
        visibility: values.visibility,
        chunk_strategy: {
          strategy_type: values.strategy_type as 'policy_default' | 'fixed_size',
          config: {
            max_chunk_size: 1024,
            table_enhancement: true,
            summary_enhancement: true,
            structure_rebuild: true,
          },
        },
      });
      if (res.code !== 0) {
        message.error(res.message || '创建失败');
        return;
      }
      message.success('知识库已创建');
      setCreateOpen(false);
      form.resetFields();
      await loadList();
      goDocuments(res.data.kb_id);
    } finally {
      setCreateLoading(false);
    }
  };

  const openEdit = async (record: KnowledgeBase) => {
    setEditingKbId(record.kb_id);
    setEditOpen(true);
    editForm.setFieldsValue({
      name: record.name,
      description: record.description ?? '',
      embedding_model: record.embedding_model,
      rerank_model: record.rerank_model,
      visibility: record.visibility,
      strategy_type: 'policy_default',
    });
    const res = await getKnowledgeBase(record.kb_id);
    if (res.code === 0) {
      editForm.setFieldsValue({
        name: res.data.name,
        description: res.data.description ?? '',
        embedding_model: res.data.embedding_model,
        rerank_model: res.data.rerank_model,
        visibility: res.data.visibility,
      });
    }
  };

  const handleUpdate = async (values: KbFormValues) => {
    if (!editingKbId) return;
    const kbId = editingKbId;
    setEditLoading(true);
    try {
      const payload: KnowledgeBaseUpdate = {
        name: values.name,
        description: values.description,
        embedding_model: values.embedding_model,
        rerank_model: values.rerank_model,
        visibility: values.visibility,
        chunk_strategy: {
          strategy_type: values.strategy_type as 'policy_default' | 'fixed_size',
          config: {
            max_chunk_size: 1024,
            table_enhancement: true,
            summary_enhancement: true,
            structure_rebuild: true,
          },
        },
      };
      const res = await updateKnowledgeBase(kbId, payload);
      if (res.code !== 0) {
        message.error(res.message || '修改失败');
        return;
      }
      message.success('知识库已更新');
      setEditOpen(false);
      setEditingKbId(null);
      editForm.resetFields();
      await loadList();
      if (detailKbId === kbId) {
        setDetail(res.data);
      }
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = (record: KnowledgeBase) => {
    Modal.confirm({
      title: '确认删除知识库？',
      content: `将删除「${record.name}」及其关联文件与索引。`,
      okType: 'danger',
      onOk: async () => {
        const res = await deleteKnowledgeBase(record.kb_id);
        if (res.code !== 0) {
          message.error(res.message || '删除失败');
          return;
        }
        message.success('已删除');
        if (detailKbId === record.kb_id) {
          setDetailKbId(null);
          setDetail(null);
        }
        loadList();
      },
    });
  };

  return (
    <div>
      <PageHeader
        title="知识库列表"
        description="管理知识库基础信息；点击名称进入文档子页进行上传与解析"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            创建知识库
          </Button>
        }
      />

      <Card>
        <Table
          rowKey="kb_id"
          loading={listLoading}
          dataSource={list}
          pagination={{ pageSize: 8 }}
          rowClassName={(record) => (record.kb_id === detailKbId ? 'ant-table-row-selected' : '')}
          columns={[
            {
              title: '名称',
              dataIndex: 'name',
              render: (name: string, record) => (
                <Button type="link" style={{ padding: 0 }} onClick={() => goDocuments(record.kb_id)}>
                  {name}
                </Button>
              ),
            },
            { title: '描述', dataIndex: 'description', ellipsis: true },
            { title: '文件数', dataIndex: 'doc_count', width: 80 },
            { title: '分片数', dataIndex: 'chunk_count', width: 80 },
            {
              title: '状态',
              dataIndex: 'status',
              width: 90,
              render: (s: string) => (
                <Tag color={s === 'active' ? 'success' : 'default'}>{s}</Tag>
              ),
            },
            { title: 'Embedding', dataIndex: 'embedding_model', width: 100, ellipsis: true },
            { title: 'Rerank', dataIndex: 'rerank_model', width: 140, ellipsis: true },
            {
              title: '操作',
              width: 200,
              render: (_, record) => (
                <Space size={0}>
                  <Button type="link" size="small" onClick={() => loadDetail(record.kb_id)}>
                    详情
                  </Button>
                  <Button type="link" size="small" onClick={() => openEdit(record)}>
                    修改
                  </Button>
                  <Button type="link" danger size="small" onClick={() => handleDelete(record)}>
                    删除
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      {detailKbId ? (
        <Card title="知识库详情" loading={detailLoading} style={{ marginTop: 16 }}>
          {detail ? (
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="名称">{detail.name}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag>{detail.status}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Embedding">{detail.embedding_model}</Descriptions.Item>
              <Descriptions.Item label="Rerank">{detail.rerank_model}</Descriptions.Item>
              <Descriptions.Item label="文件数">{detail.doc_count ?? 0}</Descriptions.Item>
              <Descriptions.Item label="分片数">{detail.chunk_count ?? 0}</Descriptions.Item>
              <Descriptions.Item label="可见性">
                {detail.visibility === 'private' ? '私有' : '公开'}
              </Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>
                {detail.description}
              </Descriptions.Item>
            </Descriptions>
          ) : null}
        </Card>
      ) : null}

      <Modal
        title="修改知识库"
        open={editOpen}
        onCancel={() => {
          setEditOpen(false);
          setEditingKbId(null);
          editForm.resetFields();
        }}
        footer={null}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" onFinish={handleUpdate}>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="支付制度知识库" />
          </Form.Item>
          <Form.Item name="description" label="描述" rules={[{ required: true }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="embedding_model" label="Embedding 模型" rules={[{ required: true }]}>
            <Select options={[{ value: 'bge-m3', label: 'bge-m3' }]} />
          </Form.Item>
          <Form.Item name="rerank_model" label="Rerank 模型" rules={[{ required: true }]}>
            <Select options={[{ value: 'qwen3-reranker-0.6B', label: 'qwen3-reranker-0.6B' }]} />
          </Form.Item>
          <Form.Item name="strategy_type" label="分片策略" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'policy_default', label: 'policy_default' },
                { value: 'fixed_size', label: 'fixed_size' },
              ]}
            />
          </Form.Item>
          <Form.Item name="visibility" label="可见性" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'private', label: '私有' },
                { value: 'public', label: '公开' },
              ]}
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button
                onClick={() => {
                  setEditOpen(false);
                  setEditingKbId(null);
                  editForm.resetFields();
                }}
              >
                取消
              </Button>
              <Button type="primary" htmlType="submit" loading={editLoading}>
                保存
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="创建知识库"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            embedding_model: 'bge-m3',
            strategy_type: 'policy_default',
            rerank_model: 'qwen3-reranker-0.6B',
            visibility: 'private',
          }}
          onFinish={handleCreate}
        >
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="支付制度知识库" />
          </Form.Item>
          <Form.Item name="description" label="描述" rules={[{ required: true }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="embedding_model" label="Embedding 模型" rules={[{ required: true }]}>
            <Select options={[{ value: 'bge-m3', label: 'bge-m3' }]} />
          </Form.Item>
          <Form.Item name="rerank_model" label="Rerank 模型" rules={[{ required: true }]}>
            <Select options={[{ value: 'qwen3-reranker-0.6B', label: 'qwen3-reranker-0.6B' }]} />
          </Form.Item>
          <Form.Item name="strategy_type" label="分片策略" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'policy_default', label: 'policy_default' },
                { value: 'fixed_size', label: 'fixed_size' },
              ]}
            />
          </Form.Item>
          <Form.Item name="visibility" label="可见性" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'private', label: '私有' },
                { value: 'public', label: '公开' },
              ]}
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button onClick={() => setCreateOpen(false)}>取消</Button>
              <Button type="primary" htmlType="submit" loading={createLoading}>
                创建
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
