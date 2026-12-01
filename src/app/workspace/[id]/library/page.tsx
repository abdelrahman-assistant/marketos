import { ContentLibraryManager } from '@/components/library/ContentLibraryManager'
import { listContentItems } from '@/lib/actions/content-library'
import { must, type ActionData } from '@/lib/action-result'
import { getWorkspaceRole } from '@/lib/actions/members'
import { isContentItemType } from '@/types'

interface PageProps {
  params: Promise<{ id: string }>
  searchParams: Promise<{ type?: string }>
}

export default async function WorkspaceLibraryPage({ params, searchParams }: PageProps) {
  const { id } = await params
  const { type } = await searchParams
  const role = await getWorkspaceRole(id)

  const initialType = isContentItemType(type) ? type : null

  let items: ActionData<Awaited<ReturnType<typeof listContentItems>>> = []
  let initialError: string | null = null
  try {
    items = must(await listContentItems(id))
  } catch (err) {
    initialError = err instanceof Error ? err.message : 'تعذر تحميل المحتوى'
  }

  return (
    <ContentLibraryManager
      workspaceId={id}
      role={role}
      initialType={initialType}
      initialItems={items}
      initialError={initialError}
    />
  )
}