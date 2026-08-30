export function wsPath(workspaceId: string | null | undefined, path: string) {
  return workspaceId ? `/workspace/${workspaceId}/${path}` : `/${path}`
}

export function wsContentPath(workspaceId: string | null | undefined, contentId: string) {
  return wsPath(workspaceId, `content/${contentId}`)
}

export function wsPlanningPath(workspaceId: string | null | undefined, documentId: string) {
  return wsPath(workspaceId, `planning/${documentId}`)
}

export function wsStrategyPath(workspaceId: string | null | undefined, strategyId: string) {
  return wsPath(workspaceId, `strategy/${strategyId}`)
}

export function wsLibraryPath(workspaceId: string | null | undefined) {
  return wsPath(workspaceId, 'library')
}