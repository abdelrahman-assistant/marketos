import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'

export interface AuditEntryInput {
  adminId?: string | null
  action: string
  targetType: string
  targetId?: string | null
  targetUserId?: string | null
  reason?: string | null
  metadata?: Record<string, unknown>
}

export async function logAudit(input: AuditEntryInput): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminId: input.adminId || null,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId || null,
        targetUserId: input.targetUserId || null,
        reason: input.reason ?? null,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
        createdAt: new Date(),
      },
    })
  } catch (error) {
    console.error('[admin] failed to write audit log:', error)
  }
}
