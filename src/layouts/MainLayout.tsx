import { useMemo, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Breadcrumb, Avatar, Dropdown, Button, theme } from 'antd';
import type { MenuProps } from 'antd';
import {
  DatabaseOutlined,
  UserOutlined,
  LogoutOutlined,
  TeamOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  ExperimentOutlined,
  SafetyOutlined,
} from '@ant-design/icons';
import { logoutApi } from '@/api/auth';
import { clearAuth, getUser } from '@/utils/auth';
import { buildBreadcrumb, getMenuSelectedKey, matchKbId } from '@/configs/menu';
import { resolveMenuKbId } from '@/utils/kbContext';

const { Header, Sider, Content } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { token: { colorPrimary } } = theme.useToken();

  const kbId = matchKbId(location.pathname);
  const menuKbId = resolveMenuKbId(kbId);

  const userInfo = useMemo(() => {
    try {
      const raw = getUser();
      return raw ? JSON.parse(raw) : { name: '用户', email: '' };
    } catch {
      return { name: '用户', email: '' };
    }
  }, []);

  const menuItems: MenuItem[] = useMemo(
    () => [
      {
        key: 'knowledge',
        icon: <DatabaseOutlined />,
        label: '知识库管理',
        children: [
          { key: '/knowledge-bases', icon: <DatabaseOutlined />, label: '知识库列表' },
          {
            key: `/knowledge-bases/${menuKbId}/retrieval-test`,
            icon: <ExperimentOutlined />,
            label: '召回测试',
          },
        ],
      },
      {
        key: 'system',
        icon: <SafetyOutlined />,
        label: '系统管理',
        children: [
          { key: '/users', icon: <TeamOutlined />, label: '用户管理' },
          {
            key: `/knowledge-bases/${menuKbId}/permissions`,
            icon: <SafetyOutlined />,
            label: '权限设置',
          },
        ],
      },
    ],
    [menuKbId],
  );

  const selectedKeys = [getMenuSelectedKey(location.pathname)];
  const openKeys = useMemo(() => {
    if (location.pathname.startsWith('/knowledge-bases')) {
      return ['knowledge'];
    }
    if (location.pathname.startsWith('/users') || location.pathname.includes('/permissions')) {
      return ['system'];
    }
    return ['knowledge'];
  }, [location.pathname]);

  const breadcrumbItems = useMemo(
    () => buildBreadcrumb(location.pathname),
    [location.pathname],
  );

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    if (typeof key === 'string') navigate(key);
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
          <div className="kb-content">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
