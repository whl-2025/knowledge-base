import type { ParseJobResponse } from '@/types/knowledgeBase';

export function parseJobProgressPercent(job: ParseJobResponse): number {
  if (job.status === 'completed') return 100;
  if (!job.steps?.length) return job.status === 'running' ? 10 : 0;
  const total = job.steps.length;
  const completed = job.steps.filter((s) => s.status === 'completed').length;
  const running = job.steps.some((s) => s.status === 'running') ? 0.5 : 0;
  return Math.min(99, Math.round(((completed + running) / total) * 100));
}

export function isDocumentParseInProgress(parseStatus: string): boolean {
  return ['uploaded', 'queued', 'parsing', 'indexing'].includes(parseStatus);
}
