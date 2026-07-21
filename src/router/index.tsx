import { Navigate, useRoutes } from 'react-router-dom';
import { isAuthenticated } from '@/utils/auth';
import MainLayout from '@/layouts/MainLayout';
import LoginPage from '@/pages/Login';
import PlaceholderPage from '@/pages/Placeholder';
import PolicyQaPage from '@/pages/PolicyQa';

function AuthGuard({ children }: { children: React.ReactNode }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export default function AppRouter() {
  const routes = useRoutes([
    {
      path: '/login',
      element: isAuthenticated() ? <Navigate to="/" replace /> : <LoginPage />,
    },
    {
      path: '/',
      element: (
        <AuthGuard>
          <MainLayout />
        </AuthGuard>
      ),
      children: [
        { index: true, element: <Navigate to="/policy-qa" replace /> },
        { path: 'policy-qa', element: <PolicyQaPage /> },
        { path: 'knowledge/documents', element: <PlaceholderPage title="文档管理" description="文档列表与管理功能，后续迭代开发" /> },
        { path: 'knowledge/settings', element: <PlaceholderPage title="知识库设置" description="向量库配置、切片策略等设置，后续迭代开发" /> },
        { path: 'system/users', element: <PlaceholderPage title="用户管理" description="用户权限管理，后续迭代开发" /> },
      ],
    },
    { path: '*', element: <Navigate to="/" replace /> },
  ]);

  return routes;
}
