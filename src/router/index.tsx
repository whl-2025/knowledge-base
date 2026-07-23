import { Navigate, useRoutes } from 'react-router-dom';
import { isAuthenticated } from '@/utils/auth';
import MainLayout from '@/layouts/MainLayout';
import LoginPage from '@/pages/Login';
import { kbRouteChildren } from '@/routes/kbRoutes';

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
      element: isAuthenticated() ? <Navigate to="/knowledge-bases" replace /> : <LoginPage />,
    },
    {
      path: '/',
      element: (
        <AuthGuard>
          <MainLayout />
        </AuthGuard>
      ),
      children: [
        { index: true, element: <Navigate to="/knowledge-bases" replace /> },
        ...kbRouteChildren,
      ],
    },
    { path: '*', element: <Navigate to="/knowledge-bases" replace /> },
  ]);

  return routes;
}
