import KnowledgeBaseListPage from '@/pages/knowledge-base/KnowledgeBaseListPage';
import KnowledgeBaseDocumentsPage from '@/pages/knowledge-base/KnowledgeBaseDocumentsPage';
import RetrievalTestPage from '@/pages/knowledge-base/RetrievalTestPage';
import UserListPage from '@/pages/system/UserListPage';
import PermissionPage from '@/pages/system/PermissionPage';
import ChunkEditPage from '@/pages/knowledge-base/ChunkEditPage';

export const kbRouteChildren = [
  { path: 'knowledge-bases', element: <KnowledgeBaseListPage /> },
  { path: 'knowledge-bases/:kbId/documents', element: <KnowledgeBaseDocumentsPage /> },
  {
    path: 'knowledge-bases/:kbId/retrieval-test',
    element: <RetrievalTestPage />,
  },
  { path: 'users', element: <UserListPage /> },
  {
    path: 'knowledge-bases/:kbId/permissions',
    element: <PermissionPage />,
  },
  {
    path: 'knowledge-bases/:kbId/documents/:docId/chunks/:chunkId/edit',
    element: <ChunkEditPage />,
  },
];
