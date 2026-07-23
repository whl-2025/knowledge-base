import { useEffect, useState } from 'react';
import { Button, Form, Input, Modal, Select, Space, Table, message } from 'antd';
import PageHeader from '@/components/common/PageHeader';
import { createUser, deleteUser, listUsers } from '@/api/users';
import type { AdminUser } from '@/types/knowledgeBase';

export default function UserListPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const res = await listUsers();
      if (res.code === 0) setUsers(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (values: {
    email: string;
    name: string;
    password: string;
    role: string;
  }) => {
    const res = await createUser(values);
    if (res.code !== 0) {
      message.error(res.message || '创建失败');
      return;
    }
    message.success('用户已创建');
    setCreateOpen(false);
    form.resetFields();
    load();
  };

  return (
    <div>
      <PageHeader
        title="用户管理"
        description="管理系统用户与角色（后置能力）"
        extra={
          <Button type="primary" onClick={() => setCreateOpen(true)}>
            新建用户
          </Button>
        }
      />

      <Table
        rowKey="user_id"
        loading={loading}
        dataSource={users}
        columns={[
          { title: '姓名', dataIndex: 'name' },
          { title: '邮箱', dataIndex: 'email' },
          { title: '角色', dataIndex: 'role', width: 120 },
          {
            title: '操作',
            width: 100,
            render: (_, row) => (
              <Button
                type="link"
                danger
                onClick={() => {
                  Modal.confirm({
                    title: '确认删除用户？',
                    onOk: async () => {
                      await deleteUser(row.user_id);
                      load();
                    },
                  });
                }}
              >
                删除
              </Button>
            ),
          },
        ]}
      />

      <Modal
        title="新建用户"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="邮箱" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, min: 6 }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item name="role" label="角色" initialValue="viewer" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'admin', label: 'admin' },
                { value: 'editor', label: 'editor' },
                { value: 'viewer', label: 'viewer' },
              ]}
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button onClick={() => setCreateOpen(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                创建
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
