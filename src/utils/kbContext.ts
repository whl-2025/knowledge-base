const KB_ACTIVE_KEY = 'kb_active_id';
const DOC_ACTIVE_KEY = 'kb_active_doc_id';

export function setActiveKbId(kbId: string) {
  sessionStorage.setItem(KB_ACTIVE_KEY, kbId);
}

export function getActiveKbId(): string | undefined {
  return sessionStorage.getItem(KB_ACTIVE_KEY) ?? undefined;
}

export function setActiveDocId(docId: string) {
  sessionStorage.setItem(DOC_ACTIVE_KEY, docId);
}

export function getActiveDocId(): string | undefined {
  return sessionStorage.getItem(DOC_ACTIVE_KEY) ?? undefined;
}

/** 侧栏菜单跳转用的 kbId：URL > 最近选中 > Mock 默认 */
export function resolveMenuKbId(pathKbId?: string): string {
  return pathKbId ?? getActiveKbId() ?? 'kb_demo_001';
}

export function resolveMenuDocId(pathDocId?: string): string {
  return pathDocId ?? getActiveDocId() ?? 'doc_001';
}
