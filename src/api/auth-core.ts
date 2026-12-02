import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { SignJWT, jwtVerify } from 'jose'
import { SESSION_EXPIRES_IN, JWT_EXPIRES_IN, PASSWORD_SALT_ROUNDS } from '@/lib/auth-constants'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'dev-secret-key-change-in-production',
)
const SESSION_TOKEN_LENGTH = 32

/** Only a SHA-256 of session / reset / verification tokens is stored; the raw value lives in the cookie or email link. */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

// ============================================================
// SESSION MANAGEMENT
// ============================================================

export async function createSession(userId: string): Promise<string> {
  await prisma.session.deleteMany({ where: { userId } })

  const token = crypto.randomBytes(SESSION_TOKEN_LENGTH).toString('hex')
  const expiresAt = new Date(Date.now() + SESSION_EXPIRES_IN)

  await prisma.session.create({
    data: { userId, token: hashToken(token), expiresAt },
  })

  return token
}

// Short-lived in-memory cache: every RPC re-validates the session, and a
// page load makes several RPCs. 10s keeps DB load flat while a logout,
// password reset or role change still takes effect almost immediately
// (deleteSession/deleteAllSessions evict right away in this process).
const SESSION_CACHE_TTL_MS = 10_000
const SESSION_CACHE_MAX = 5000
type SessionUser = NonNullable<Awaited<ReturnType<typeof loadSessionUser>>>
const sessionCache = new Map<string, { user: SessionUser; exp: number }>()

async function loadSessionUser(token: string) {
  const session = await prisma.session.findUnique({
    where: { token: hashToken(token) },
    include: { user: true },
  })

  if (!session) return null
  if (session.expiresAt < new Date()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {})
    return null
  }
  if (session.user.suspendedAt) {
    await prisma.session.deleteMany({ where: { userId: session.user.id } }).catch(() => {})
    return null
  }

  return session.user
}

export async function validateSession(token: string | undefined | null) {
  if (!token) return null

  const hit = sessionCache.get(token)
  if (hit && hit.exp > Date.now()) return hit.user

  const user = await loadSessionUser(token)
  if (!user) {
    sessionCache.delete(token)
    return null
  }
  if (sessionCache.size >= SESSION_CACHE_MAX) {
    const first = sessionCache.keys().next().value
    if (first !== undefined) sessionCache.delete(first)
  }
  sessionCache.set(token, { user, exp: Date.now() + SESSION_CACHE_TTL_MS })
  return user
}

export function evictSessionCache(userId?: string, token?: string) {
  if (token) sessionCache.delete(token)
  if (userId) {
    for (const [k, v] of sessionCache) if (v.user.id === userId) sessionCache.delete(k)
  }
  if (!token && !userId) sessionCache.clear()
}

export async function deleteSession(token: string) {
  evictSessionCache(undefined, token)
  await prisma.session.deleteMany({ where: { token: hashToken(token) } })
}

export async function deleteAllSessions(userId: string) {
  evictSessionCache(userId)
  await prisma.session.deleteMany({ where: { userId } })
}

// ============================================================
// USER MANAGEMENT
// ============================================================

export async function createUser(
  email: string,
  password: string,
  metadata: Record<string, unknown> = {},
) {
  const normalizedEmail = email.trim().toLowerCase()

  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
  if (existing) throw new Error('User with this email already exists')

  const passwordHash = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS)

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        displayName: (metadata.displayName as string) || normalizedEmail.split('@')[0],
        isAdmin: Boolean(metadata.isAdmin || false),
        emailVerified: Boolean(metadata.emailVerified || false),
        metadata: metadata as Prisma.InputJsonValue,
      },
    })

    await tx.profile.create({
      data: {
        userId: created.id,
        displayName: created.displayName || undefined,
        avatarUrl: (metadata.avatarUrl as string) || undefined,
        isAdmin: created.isAdmin,
      },
    })

    // Every account starts on the free plan so admin stats and analytics count it
    // from day one (previously the row was only created lazily on first billing view).
    const freePlan = await tx.plan.findFirst({ where: { name: 'free', isActive: true }, select: { id: true } })
    if (freePlan) {
      await tx.subscription.create({ data: { userId: created.id, planId: freePlan.id, status: 'active' } })
    }

    return created
  })

  return user
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!hash) return false
  return bcrypt.compare(password, hash)
}

export async function updatePassword(userId: string, newPassword: string) {
  const passwordHash = await bcrypt.hash(newPassword, PASSWORD_SALT_ROUNDS)
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } })
}

export async function getUserByEmail(email: string) {
  if (!email) return null
  const normalizedEmail = email.trim().toLowerCase()
  return prisma.user.findUnique({ where: { email: normalizedEmail } })
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({ where: { id } })
}

export async function updateUserEmail(userId: string, newEmail: string) {
  const normalizedEmail = newEmail.trim().toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
  if (existing && existing.id !== userId) {
    throw new Error('User with this email already exists')
  }
  await prisma.user.update({ where: { id: userId }, data: { email: normalizedEmail } })
}

// ============================================================
// JWT (API AUTH)
// ============================================================

export async function generateJWT(userId: string): Promise<string> {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRES_IN)
    .sign(JWT_SECRET)
}

export async function verifyJWT(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return (payload.userId as string) ?? null
  } catch {
    return null
  }
}

// ============================================================
// PASSWORD RESET
// ============================================================

export async function createPasswordResetToken(email: string): Promise<string> {
  const user = await getUserByEmail(email)
  if (!user) return crypto.randomBytes(32).toString('hex')

  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } })

  const token = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1h

  await prisma.passwordResetToken.create({ data: { userId: user.id, token: hashToken(token), expiresAt } })
  return token
}

export async function validatePasswordResetToken(token: string): Promise<string | null> {
  const record = await prisma.passwordResetToken.findUnique({ where: { token: hashToken(token) } })
  if (!record) return null
  if (record.expiresAt < new Date()) {
    await prisma.passwordResetToken.delete({ where: { id: record.id } }).catch(() => {})
    return null
  }
  return record.userId
}

export async function deletePasswordResetToken(token: string) {
  await prisma.passwordResetToken.deleteMany({ where: { token: hashToken(token) } })
}

// ============================================================
// EMAIL VERIFICATION
// ============================================================

export async function createEmailVerificationToken(userId: string): Promise<string> {
  await prisma.emailVerificationToken.deleteMany({ where: { userId } })
  const token = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h
  await prisma.emailVerificationToken.create({ data: { userId, token: hashToken(token), expiresAt } })
  return token
}

export async function validateEmailVerificationToken(token: string): Promise<string | null> {
  const record = await prisma.emailVerificationToken.findUnique({ where: { token: hashToken(token) } })
  if (!record) return null
  if (record.expiresAt < new Date()) {
    await prisma.emailVerificationToken.delete({ where: { id: record.id } }).catch(() => {})
    return null
  }
  return record.userId
}

export async function verifyUserEmail(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { emailVerified: true } })
  await prisma.emailVerificationToken.deleteMany({ where: { userId } })
}

// ============================================================
// UTILITIES
// ============================================================

export async function isAdminUser(userId: string): Promise<boolean> {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    select: { isAdmin: true },
  })
  if (profile?.isAdmin) return true
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isAdmin: true } })
  return user?.isAdmin === true
}

export { SESSION_EXPIRES_IN, JWT_EXPIRES_IN, PASSWORD_SALT_ROUNDS }
