import { prisma } from '@/lib/prisma'

/**
 * Accounts of a workspace that publish through Upload-Post. Their externalId is
 * "<profile>:<platform>". A publish job's `provider` is the network name, never
 * "uploadpost", so jobs are found through their account.
 */
export async function uploadPostAccountIds(workspaceId: string): Promise<string[]> {
  const rows = await prisma.socialAccount.findMany({ where: { workspaceId: String(workspaceId), externalId: { startsWith: 'ws_' } }, select: { id: true } })
  return rows.map((r) => r.id)
}
