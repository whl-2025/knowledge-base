import { useState, useMemo } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Breadcrumb, Avatar, Dropdown, Button, theme } from 'antd';
import type { MenuProps } from 'antd';
import {
  DatabaseOutlined,
  FileTextOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  TeamOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  CommentOutlined,
} from '@ant-design/icons';
import { logoutApi } from '@/api/auth';
import { clearAuth, getUser } from '@/utils/auth';

const { Header, Sider, Content } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

const menuItems: MenuItem[] = [
  {
    key: 'knowledge',
    icon: <DatabaseOutlined />,
    label: '知识库管理',
    children: [
      { key: '/knowledge/documents', icon: <FileTextOutlined />, label: '文档管理' },
      { key: '/knowledge/settings', icon: <SettingOutlined />, label: '知识库设置' },
    ],
  },
  {
    key: 'policy-qa',
    icon: <CommentOutlined />,
    label: '制度问答',
    children: [
      { key: '/policy-qa', icon: <CommentOutlined />, label: '智能问答' },
    ],
  },
  {
    key: 'system',
    icon: <SettingOutlined />,
    label: '系统管理',
    children: [{ key: '/system/users', icon: <TeamOutlined />, label: '用户管理' }],
  },
];

const breadcrumbMap: Record<string, string> = {
  '/knowledge/documents': '文档管理',
  '/knowledge/settings': '知识库设置',
  '/policy-qa': '智能问答',
  '/system/users': '用户管理',
};

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { token: { colorPrimary } } = theme.useToken();

  const userInfo = useMemo(() => {
    try {
      const raw = getUser();
      return raw ? JSON.parse(raw) : { name: '用户', email: '' };
    } catch {
      return { name: '用户', email: '' };
    }
  }, []);

  const selectedKeys = [location.pathname];
  const openKeys = useMemo(() => {
    if (location.pathname.startsWith('/knowledge')) return ['knowledge'];
    if (location.pathname.startsWith('/policy-qa')) return ['policy-qa'];
    if (location.pathname.startsWith('/system')) return ['system'];
    return [];
  }, [location.pathname]);

  const breadcrumbItems = useMemo(() => {
    const items = [{ title: '首页' }];
    if (location.pathname.startsWith('/knowledge')) {
      items.push({ title: '知识库管理' });
    } else if (location.pathname.startsWith('/policy-qa')) {
      items.push({ title: '制度问答' });
    } else if (location.pathname.startsWith('/system')) {
      items.push({ title: '系统管理' });
    }
    const pageName = breadcrumbMap[location.pathname];
    if (pageName) items.push({ title: pageName });
    return items;
  }, [location.pathname]);

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key);
  };

  const handleLogout = async () => {
    try {
      await logoutApi();
    } finally {
      clearAuth();
      navigate('/login', { replace: true });
    }
  };

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'info',
      label: (
        <div style={{ padding: '4px 0' }}>
          <div style={{ fontWeight: 500 }}>{userInfo.name}</div>
          <div style={{ fontSize: 12, color: '#999' }}>{userInfo.email}</div>
        </div>
      ),
      disabled: true,
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  return (
    <Layout className="kb-layout">
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        trigger={null}
        theme="light"
        width={220}
        style={{ borderRight: '1px solid #f0f0f0' }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: collapsed ? '0 12px' : '0 16px',
            borderBottom: '1px solid #f0f0f0',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
            <DatabaseOutlined style={{ fontSize: 24, color: colorPrimary, flexShrink: 0 }} />
            {!collapsed && (
              <span
                style={{
                  fontWeight: 600,
                  fontSize: 16,
                  color: colorPrimary,
                  whiteSpace: 'nowrap',
                }}
              >
                知识库管理系统
              </span>
            )}
          </div>
          <Button
            type="text"
            size="small"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ flexShrink: 0, color: '#666' }}
          />
        </div>
        <Menu
          mode="inline"
          selectedKeys={selectedKeys}
          defaultOpenKeys={openKeys}
          items={menuItems}
          onClick={handleMenuClick}
          style={{ border: 'none' }}
        />
      </Sider>

      <Layout>
        <Header className="kb-header">
          <Breadcrumb items={breadcrumbItems} />
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar
                style={{ backgroundColor: colorPrimary }}
                icon={<UserOutlined />}
              />
              <span>{userInfo.name}</span>
            </div>
          </Dropdown>
        </Header>

        <Content style={{ background: '#f5f5f5' }}>
          <div className={`kb-content${location.pathname.startsWith('/policy-qa') ? ' kb-content--flush' : ''}`}>
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
