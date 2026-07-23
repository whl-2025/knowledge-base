export function matchKbId(pathname: string): string | undefined {
  const m = pathname.match(/^\/knowledge-bases\/([^/]+)/);
  return m?.[1];
}

export function matchDocId(pathname: string): string | undefined {
  const m = pathname.match(/^\/knowledge-bases\/[^/]+\/documents\/([^/]+)/);
  return m?.[1];
}

/** 文档子页路由（无单独侧栏菜单项，仍显示左侧栏） */
export function isKbDocumentsWorkspace(pathname: string): boolean {
  return /^\/knowledge-bases\/[^/]+\/documents(\/|$)/.test(pathname);
}

export function documentsWorkspacePath(kbId: string): string {
  return `/knowledge-bases/${kbId}/documents`;
}

export function getMenuSelectedKey(pathname: string): string {
  if (isKbDocumentsWorkspace(pathname)) {
    return '/knowledge-bases';
  }
  if (pathname === '/knowledge-bases') return '/knowledge-bases';
  if (pathname.includes('/retrieval-test')) {
    const kbId = matchKbId(pathname);
    return kbId ? `/knowledge-bases/${kbId}/retrieval-test` : '/knowledge-bases';
  }
  if (pathname.includes('/permissions')) {
    const kbId = matchKbId(pathname);
    return kbId ? `/knowledge-bases/${kbId}/permissions` : '/knowledge-bases';
  }
  if (pathname.includes('/chunks/') && pathname.includes('/edit')) {
    return '/knowledge-bases';
  }
  if (pathname === '/users') return '/users';
  return pathname;
}

export function buildBreadcrumb(pathname: string): { title: string }[] {
  const items: { title: string }[] = [{ title: '首页' }];
  if (isKbDocumentsWorkspace(pathname)) {
    items.push({ title: '知识库管理' }, { title: '知识库列表' }, { title: '文档管理' });
    return items;
  }
  if (pathname.startsWith('/knowledge-bases') || pathname === '/knowledge-bases') {
    items.push({ title: '知识库管理' });
    if (pathname === '/knowledge-bases') {
      items.push({ title: '知识库列表' });
    } else if (pathname.includes('/retrieval-test')) {
      items.push({ title: '召回测试' });
    } else if (pathname.includes('/permissions')) {
      items.push({ title: '权限设置' });
    } else if (pathname.includes('/chunks/') && pathname.includes('/edit')) {
      items.push({ title: '知识库列表' }, { title: '文档管理' }, { title: '编辑分片' });
    }
  } else if (pathname === '/users') {
    items.push({ title: '系统管理' }, { title: '用户管理' });
  }
  return items;
}
