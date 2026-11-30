import * as core from '../auth-core'
import type { ApiCtx } from '../context'
import type { Handler } from '../rpc'

export const authHandlers: Record<string, Handler> = {
  createSession: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.createSession as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  validateSession: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.validateSession as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  deleteSession: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.deleteSession as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  deleteAllSessions: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.deleteAllSessions as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  createUser: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.createUser as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  verifyPassword: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.verifyPassword as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  updatePassword: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.updatePassword as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getUserByEmail: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.getUserByEmail as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getUserById: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.getUserById as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  updateUserEmail: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.updateUserEmail as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  generateJWT: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.generateJWT as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  verifyJWT: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.verifyJWT as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  createPasswordResetToken: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.createPasswordResetToken as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  validatePasswordResetToken: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.validatePasswordResetToken as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  deletePasswordResetToken: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.deletePasswordResetToken as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  createEmailVerificationToken: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.createEmailVerificationToken as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  validateEmailVerificationToken: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.validateEmailVerificationToken as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  verifyUserEmail: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.verifyUserEmail as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  isAdminUser: (async (_ctx: ApiCtx | null, ...a: unknown[]) => (core.isAdminUser as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  me: (async (ctx: ApiCtx | null) => ctx?.user ?? null) as Handler,
  currentSession: (async (_ctx: ApiCtx | null, token: unknown) => {
    if (!token) return null
    const { prisma } = await import('@/lib/prisma')
    return prisma.session.findUnique({ where: { token: core.hashToken(String(token)) }, include: { user: true } })
  }) as Handler,
}
