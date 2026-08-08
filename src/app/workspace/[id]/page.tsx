import { redirect } from 'next/navigation'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceRootPage({ params }: PageProps) {
  const { id } = await params
  redirect(`/workspace/${id}/dashboard`)
}