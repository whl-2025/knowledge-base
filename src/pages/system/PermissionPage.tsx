import { useEffect, useState } from 'react';
import { Button, Select, Space, Table, message } from 'antd';
import { useParams } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import { getKbPermissions, listUsers, updateKbPermissions } from '@/api/users';
import type { AdminUser, KbPermissionEntry } from '@/types/knowledgeBase';

export default function PermissionPage() {
  const { kbId } = useParams<{ kbId: string }>();
  const [permissions, setPermissions] = useState<KbPermissionEntry[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!kbId) return;
    setLoading(true);
    Promise.all([getKbPermissions(kbId), listUsers()])
      .then(([permRes, userRes]) => {
        if (permRes.code === 0) setPermissions(permRes.data);
        if (userRes.code === 0) setUsers(userRes.data);
      })
      .finally(() => setLoading(false));
  }, [kbId]);

  if (!kbId) return null;

  const addUser = (userId: string) => {
    const user = users.find((u) => u.user_id === userId);
    if (!user || permissions.some((p) => p.user_id === userId)) return;
    setPermissions([
      ...permissions,
      { user_id: user.user_id, user_name: user.name, role: 'viewer' },
    ]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await updateKbPermissions(kbId, permissions);
      if (res.code === 0) message.success('权限已保存');
      else message.error(res.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="权限设置"
        description={`知识库 ${kbId} 的访问角色配置`}
        extra={
          <Button type="primary" loading={saving} onClick={handleSave}>
            保存
          </Button>
        }
      />

      <Space style={{ marginBottom: 16 }}>
        <Select
          placeholder="添加用户"
          style={{ width: 240 }}
          options={users
            .filter((u) => !permissions.some((p) => p.user_id === u.user_id))
            .map((u) => ({ value: u.user_id, label: `${u.name} (${u.email})` }))}
          onSelect={(userId: string) => addUser(userId)}
        />
      </Space>

      <Table
        rowKey="user_id"
        loading={loading}
        dataSource={permissions}
        pagination={false}
        columns={[
          { title: '用户', dataIndex: 'user_name' },
          { title: '用户 ID', dataIndex: 'user_id', ellipsis: true },
          {
            title: '角色',
            dataIndex: 'role',
            render: (role, _, index) => (
              <Select
                value={role}
                style={{ width: 120 }}
                options={[
                  { value: 'admin', label: 'admin' },
                  { value: 'editor', label: 'editor' },
                  { value: 'viewer', label: 'viewer' },
                ]}
                onChange={(v) => {
                  const next = [...permissions];
                  next[index] = { ...next[index], role: v };
                  setPermissions(next);
                }}
              />
            ),
          },
          {
            title: '操作',
            width: 100,
            render: (_, row) => (
              <Button
                type="link"
                danger
                onClick={() => setPermissions(permissions.filter((p) => p.user_id !== row.user_id))}
              >
                移除
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}
