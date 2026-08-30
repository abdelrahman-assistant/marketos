export const WORKSPACE_MODULES = {
  dashboard: 'Dashboard',
  tasks: 'Tasks',
  content: 'Content',
  library: 'Content Library',
  media: 'Files',
  swot: 'SWOT',
  strategy: 'Strategy',
  planning: 'Planning',
  calendar: 'Marketing Calendar',
  analytics: 'Analytics',
  reports: 'Reports',
  members: 'Members',
  settings: 'Workspace Settings',
  billing: 'Billing',
} as const

export type WorkspaceModuleKey = keyof typeof WORKSPACE_MODULES

export function workspaceModuleTitle(segment: string): string {
  return WORKSPACE_MODULES[segment as WorkspaceModuleKey] ?? 'Workspace'
}