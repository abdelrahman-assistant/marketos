import { cache } from 'react'
import { cookies } from 'next/headers'
import { rpc } from '@/lib/api-client'
import type * as C from '@/api/auth-core'
export { SESSION_EXPIRES_IN, JWT_EXPIRES_IN, PASSWORD_SALT_ROUNDS } from '@/lib/auth-constants'

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/

function revive<T>(value: T): T {
  if (Array.isArray(value)) return value.map(revive) as unknown as T
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = typeof v === 'string' && /At$/.test(k) && ISO.test(v) ? new Date(v) : revive(v)
    }
    return out as T
  }
  return value
}

async function call<T>(fn: string, ...args: unknown[]): Promise<T> {
  return revive(await rpc<T>('auth', fn, ...args))
}

type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never
export const createSession = (...a: Parameters<typeof C.createSession>) => call<R<typeof C.createSession>>('createSession', ...a)
export const validateSession = (...a: Parameters<typeof C.validateSession>) => call<R<typeof C.validateSession>>('validateSession', ...a)
export const deleteSession = (...a: Parameters<typeof C.deleteSession>) => call<R<typeof C.deleteSession>>('deleteSession', ...a)
export const deleteAllSessions = (...a: Parameters<typeof C.deleteAllSessions>) => call<R<typeof C.deleteAllSessions>>('deleteAllSessions', ...a)
export const createUser = (...a: Parameters<typeof C.createUser>) => call<R<typeof C.createUser>>('createUser', ...a)
export const verifyPassword = (...a: Parameters<typeof C.verifyPassword>) => call<R<typeof C.verifyPassword>>('verifyPassword', ...a)
export const updatePassword = (...a: Parameters<typeof C.updatePassword>) => call<R<typeof C.updatePassword>>('updatePassword', ...a)
export const getUserByEmail = (...a: Parameters<typeof C.getUserByEmail>) => call<R<typeof C.getUserByEmail>>('getUserByEmail', ...a)
export const getUserById = (...a: Parameters<typeof C.getUserById>) => call<R<typeof C.getUserById>>('getUserById', ...a)
export const updateUserEmail = (...a: Parameters<typeof C.updateUserEmail>) => call<R<typeof C.updateUserEmail>>('updateUserEmail', ...a)
export const generateJWT = (...a: Parameters<typeof C.generateJWT>) => call<R<typeof C.generateJWT>>('generateJWT', ...a)
export const verifyJWT = (...a: Parameters<typeof C.verifyJWT>) => call<R<typeof C.verifyJWT>>('verifyJWT', ...a)
export const createPasswordResetToken = (...a: Parameters<typeof C.createPasswordResetToken>) => call<R<typeof C.createPasswordResetToken>>('createPasswordResetToken', ...a)
export const validatePasswordResetToken = (...a: Parameters<typeof C.validatePasswordResetToken>) => call<R<typeof C.validatePasswordResetToken>>('validatePasswordResetToken', ...a)
export const deletePasswordResetToken = (...a: Parameters<typeof C.deletePasswordResetToken>) => call<R<typeof C.deletePasswordResetToken>>('deletePasswordResetToken', ...a)
export const createEmailVerificationToken = (...a: Parameters<typeof C.createEmailVerificationToken>) => call<R<typeof C.createEmailVerificationToken>>('createEmailVerificationToken', ...a)
export const validateEmailVerificationToken = (...a: Parameters<typeof C.validateEmailVerificationToken>) => call<R<typeof C.validateEmailVerificationToken>>('validateEmailVerificationToken', ...a)
export const verifyUserEmail = (...a: Parameters<typeof C.verifyUserEmail>) => call<R<typeof C.verifyUserEmail>>('verifyUserEmail', ...a)
export const isAdminUser = (...a: Parameters<typeof C.isAdminUser>) => call<R<typeof C.isAdminUser>>('isAdminUser', ...a)

// One lookup per request (deduped), validated by the API against the sessions table.
export const getCurrentUser = cache(async () => call<R<typeof C.validateSession>>('me'))

export async function getCurrentSession() {
  const token = (await cookies()).get(process.env.SESSION_COOKIE_NAME || 'session_token')?.value
  if (!token) return null
  return call<Awaited<ReturnType<typeof import('@/lib/prisma').prisma.session.findUnique>> | null>('currentSession', token)
}
