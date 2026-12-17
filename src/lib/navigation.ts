import { ViewType } from '../types';

// Map app views to their route paths
export const VIEW_PATHS: Record<ViewType, string> = {
  projects: '/',
  writing: '/writing',
  codex: '/codex',
  graph: '/graph',
  timeline: '/timeline',
  analytics: '/?tab=analytics',
};

export function viewToPath(view: ViewType): string {
  return VIEW_PATHS[view];
}

export function pathToView(pathname: string): ViewType {
  if (pathname.startsWith('/writing')) return 'writing';
  if (pathname.startsWith('/codex')) return 'codex';
  if (pathname.startsWith('/graph')) return 'graph';
  if (pathname.startsWith('/timeline')) return 'timeline';
  if (pathname.startsWith('/analytics')) return 'analytics';
  return 'projects';
}

export function projectWritingPath(projectId: string): string {
  return `/writing/${projectId}`;
}
