# Phase 4: Custom Authentication

## 📋 نظرة عامة

هذه المرحلة هي **استبدال نظام authentication من Supabase بنظام مخصص** باستخدام PostgreSQL + bcrypt + JWT. هذه المرحلة حاسمة لأن جميع وظائف التطبيق تعتمد على نظام authentication يعمل بشكل صحيح.

في هذه المرحلة، سننشئ:
- نظام تسجيل دخول وتسجيل جديد
- نظام sessions مخصص
- نظام password reset
- نظام email verification (اختياري)
- جميع functions اللازمة لإدارة المستخدمين

## 🎯 الهدف من المرحلة

بنهاية هذه المرحلة، يجب أن يكون:
1. جميع وظائف authentication تعمل بدون Supabase
2. المستخدمون يمكنهم التسجيل والدخول والخروج
3. نظام sessions يعمل بشكل صحيح
4. جميع صفحات authentication تعمل
5. جميع functions في lib/actions/auth.ts تعمل
6. جميع guards (requireUser, redirectIfAuthenticated) تعمل

## ✅ Prerequisites

- [ ] Phase 1: Infrastructure Setup مكتملة
- [ ] Phase 2: Prisma Schema مكتملة
- [ ] Phase 3: Replace Supabase Client مكتملة
- [ ] جميع ملفات الكود تستخدم Prisma بدلاً من Supabase
- [ ] TypeScript check يمر بدون errors
- [ ] جميع استعلامات قاعدة البيانات تعمل
- [ ] backup كامل لقاعدة بيانات Supabase

**التحقق من prerequisites:**
```bash
# التحقق من أن Prisma يعمل
npx prisma validate
npx prisma generate

# التحقق من عدم وجود imports من Supabase
! grep -r "@supabase" src/ || echo "✅ No Supabase imports"

# التحقق من TypeScript
npm run typecheck
```

## 📦 المخرجات المتوقعة (Deliverables)

### الملفات الجديدة

| الملف | الغرض |
|-------|--------|
| `src/lib/auth.ts` | وظائف authentication الأساسية |
| `src/lib/session.ts` | وظائف إدارة sessions (اختياري - يمكن دمجها في auth.ts) |

### الملفات المعدلة

| الملف | التعديل |
|-------|---------|
| `src/lib/actions/auth.ts` | إعادة كتابة كاملة بنظام auth جديد |
| `src/middleware.ts` | تحديث لاستخدام نظام sessions جديد |
| `src/app/(auth)/layout.tsx` | تحديث لاستخدام نظام auth جديد |
| `src/app/(auth)/login/page.tsx` | تحديث لاستخدام نظام auth جديد |
| `src/app/(auth)/signup/page.tsx` | تحديث لاستخدام نظام auth جديد |
| `src/app/(auth)/forgot-password/page.tsx` | تحديث لاستخدام نظام auth جديد |
| `src/app/(auth)/update-password/page.tsx` | تحديث لاستخدام نظام auth جديد |
| `src/app/(auth)/verify-email/page.tsx` | تحديث لاستخدام نظام auth جديد |
| `src/app/accept-invite/page.tsx` | تحديث لاستخدام نظام auth جديد |
| `package.json` | إضافة dependencies جديدة (bcryptjs, jsonwebtoken, jose) |

### الملفات المحذوفة

| الملف | السبب |
|-------|--------|
| لا يوجد | جميع الملفات قد تم تحديثها بدلاً من حذفها |

## 🔧 خطوات التنفيذ

### الخطوة 4.1: تثبيت dependencies جديدة

**الوصف:** تثبيت dependencies اللازمة لنظام authentication.

**الكود:**
```bash
npm install bcryptjs jsonwebtoken jose @types/bcryptjs @types/jsonwebtoken --save
```

**ملاحظات:**
- `bcryptjs`: لتشفير كلمات المرور (أفضل من bcrypt لأنه لا يتطلب C++ compiler)
- `jsonwebtoken`: لإنشاء وتحقق من JWT tokens
- `jose`: بديل حديث وآمن لـ jsonwebtoken (مفضل)
- `@types/*`: types لـ TypeScript

### الخطوة 4.2: تحديث Prisma Schema لإضافة models جديدة

**الوصف:** إضافة models جديدة لنظام authentication.

**الكود:**
أضف هذه models إلى `prisma/schema.prisma`:

```prisma
// ============================================
// AUTHENTICATION MODELS (add to existing schema)
// ============================================

/// Password reset tokens
model PasswordResetToken {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  token     String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  
  @@index([userId])
  @@index([token])
  @@map("password_reset_tokens")
}

/// Email verification tokens
model EmailVerificationToken {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  token     String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  
  @@index([userId])
  @@index([token])
  @@map("email_verification_tokens")
}
```

**ملاحظات:**
- هذه models ضرورية لنظام password reset و email verification
- يجب تشغيل migration بعد إضافة هذه models:
  ```bash
  npx prisma migrate dev --name add-auth-models
  ```

### الخطوة 4.3: إنشاء ملف auth.ts

**الوصف:** إنشاء ملف يحتوي على جميع وظائف authentication الأساسية.

**الكود:**
أنشئ ملف `src/lib/auth.ts` بالمحتوى التالي (تم إنشاؤه مسبقاً في الخطوات السابقة):

```typescript
// src/lib/auth.ts
import { prisma } from './prisma'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { SignJWT, jwtVerify } from 'jose'

// Configuration
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret-key-change-in-production')
const JWT_EXPIRES_IN = '7d'
const PASSWORD_SALT_ROUNDS = 12
const SESSION_TOKEN_LENGTH = 32
const SESSION_EXPIRES_IN = 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds

// Session management functions
export async function createSession(userId: string): Promise<string> { /* ... */ }
export async function validateSession(token: string | undefined | null) { /* ... */ }
export async function deleteSession(token: string) { /* ... */ }
export async function deleteAllSessions(userId: string) { /* ... */ }

// User management functions
export async function createUser(email: string, password: string, metadata: Record<string, any> = {}) { /* ... */ }
export async function verifyPassword(password: string, hash: string): Promise<boolean> { /* ... */ }
export async function updatePassword(userId: string, newPassword: string) { /* ... */ }
export async function getUserByEmail(email: string) { /* ... */ }
export async function getUserById(id: string) { /* ... */ }
export async function updateUserEmail(userId: string, newEmail: string) { /* ... */ }

// JWT functions
export async function generateJWT(userId: string): Promise<string> { /* ... */ }
export async function verifyJWT(token: string): Promise<string | null> { /* ... */ }

// Password reset functions
export async function createPasswordResetToken(email: string): Promise<string> { /* ... */ }
export async function validatePasswordResetToken(token: string): Promise<string | null> { /* ... */ }
export async function deletePasswordResetToken(token: string) { /* ... */ }

// Email verification functions
export async function createEmailVerificationToken(userId: string): Promise<string> { /* ... */ }
export async function validateEmailVerificationToken(token: string): Promise<string | null> { /* ... */ }
export async function verifyUserEmail(userId: string) { /* ... */ }

// Utility functions
export async function getCurrentUser() { /* ... */ }
export async function getCurrentSession() { /* ... */ }
export async function isAdminUser(userId: string): Promise<boolean> { /* ... */ }
```

**ملاحظات:**
- هذا الملف يحتوي على جميع وظائف authentication
- يستخدم `jose` بدلاً من `jsonwebtoken` لأمان أفضل
- جميع functions معدة للعمل في server components

### الخطوة 4.4: تحديث lib/actions/auth.ts

**الوصف:** إعادة كتابة ملف auth.ts باستخدام النظام الجديد.

**الكود:**
```typescript
// src/lib/actions/auth.ts
'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getServerLang, pick } from '@/lib/i18n/server'
import { cookies } from 'next/headers'
import {
  createSession,
  deleteSession,
  createUser,
  verifyPassword,
  getUserByEmail,
  updatePassword,
  createPasswordResetToken,
  validatePasswordResetToken,
  deletePasswordResetToken,
  isAdminUser,
} from '@/lib/auth'
import { getSiteUrl, getSafeRedirect } from '@/lib/urls'
import { requireUser, requireWorkspaceOwner, requireContentOwner, requireWorkspaceAccess } from './members'

export { requireUser, requireWorkspaceOwner, requireContentOwner, requireWorkspaceAccess }

/**
 * User signup
 */
export async function signup(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const displayName = formData.get('displayName') as string
  const ref = formData.get('ref') as string

  if (!email || !password) {
    return { error: pick(await getServerLang(), 'Email and password are required', 'البريد الإلكتروني وكلمة المرور مطلوبان') }
  }

  if (password.length < 6) {
    return { error: pick(await getServerLang(), 'Password must be at least 6 characters', 'يجب أن تكون كلمة المرور 6 أحرف على الأقل') }
  }

  // Check if user already exists
  const existingUser = await getUserByEmail(email)
  if (existingUser) {
    return { error: pick(await getServerLang(), 'User with this email already exists', 'هذا البريد الإلكتروني مسجل مسبقاً') }
  }

  const metadata: Record<string, string> = { display_name: displayName || email.split('@')[0] }
  if (ref) {
    metadata.referred_by = ref
  }

  try {
    const user = await createUser(email, password, metadata)

    // Create session
    const sessionToken = await createSession(user.id)

    // Set session cookie
    const cookieStore = await cookies()
    cookieStore.set('session_token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    })

    // Check if user is admin
    if (await isAdminUser(user.id)) {
      revalidatePath('/', 'layout')
      redirect('/admin')
    }

    const redirectTarget = getSafeRedirect(formData.get('redirect') as string, '/workspace/create')
    revalidatePath('/', 'layout')
    redirect(redirectTarget)
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Signup failed' }
  }
}

/**
 * User login
 */
export async function login(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: pick(await getServerLang(), 'Email and password are required', 'البريد الإلكتروني وكلمة المرور مطلوبان') }
  }

  const user = await getUserByEmail(email)
  if (!user) {
    return { error: pick(await getServerLang(), 'Invalid email or password', 'البريد الإلكتروني أو كلمة المرور غير صحيحة') }
  }

  const isValidPassword = await verifyPassword(password, user.passwordHash || '')
  if (!isValidPassword) {
    return { error: pick(await getServerLang(), 'Invalid email or password', 'البريد الإلكتروني أو كلمة المرور غير صحيحة') }
  }

  // Create session
  const sessionToken = await createSession(user.id)

  // Set session cookie
  const cookieStore = await cookies()
  cookieStore.set('session_token', sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/',
  })

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  })

  // Check if user is admin
  if (await isAdminUser(user.id)) {
    revalidatePath('/', 'layout')
    redirect('/admin')
  }

  const redirectTarget = getSafeRedirect(formData.get('redirect') as string, '/workspace')
  revalidatePath('/', 'layout')
  redirect(redirectTarget)
}

/**
 * User logout
 */
export async function signout() {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('session_token')?.value

  if (sessionToken) {
    await deleteSession(sessionToken)
  }

  // Clear session cookie
  cookieStore.delete('session_token')

  redirect('/login')
}

/**
 * Reset password request
 */
export async function resetPassword(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const email = formData.get('email') as string

  if (!email) {
    return { error: pick(await getServerLang(), 'Email is required', 'البريد الإلكتروني مطلوب') }
  }

  try {
    const token = await createPasswordResetToken(email)
    
    // In production, send email with reset link
    // For now, just return success
    const resetUrl = `${getSiteUrl()}/update-password?token=${token}`
    console.log(`[DEV] Password reset URL: ${resetUrl}`)

    return { success: pick(await getServerLang(), 'Check your email for the reset link', 'تحقق من بريدك الإلكتروني للحصول على رابط إعادة التعيين') }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Reset failed' }
  }
}

/**
 * Update password with token
 */
export async function updatePasswordWithToken(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const token = formData.get('token') as string
  const password = formData.get('password') as string

  if (!token || !password) {
    return { error: pick(await getServerLang(), 'Token and password are required', 'الرمز وكلمة المرور مطلوبان') }
  }

  if (password.length < 6) {
    return { error: pick(await getServerLang(), 'Password must be at least 6 characters', 'يجب أن تكون كلمة المرور 6 أحرف على الأقل') }
  }

  const userId = await validatePasswordResetToken(token)
  if (!userId) {
    return { error: pick(await getServerLang(), 'Invalid or expired token', 'الرمز غير صالح أو منتهي الصلاحية') }
  }

  try {
    await updatePassword(userId, password)
    await deletePasswordResetToken(token)

    return { success: pick(await getServerLang(), 'Password updated successfully', 'تم تحديث كلمة المرور بنجاح') }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Update failed' }
  }
}

/**
 * Update password for authenticated user
 */
export async function updatePasswordAuthenticated(_prevState: { error?: string; success?: string } | undefined, formData: FormData) {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('session_token')?.value

  const session = await validateSession(sessionToken)
  if (!session) {
    redirect('/login')
  }

  const currentPassword = formData.get('currentPassword') as string
  const newPassword = formData.get('newPassword') as string

  if (!currentPassword || !newPassword) {
    return { error: pick(await getServerLang(), 'Current and new password are required', 'كلمة المرور الحالية والجديدة مطلوبان') }
  }

  if (newPassword.length < 6) {
    return { error: pick(await getServerLang(), 'Password must be at least 6 characters', 'يجب أن تكون كلمة المرور 6 أحرف على الأقل') }
  }

  const user = await getUserById(session.id)
  if (!user) {
    return { error: pick(await getServerLang(), 'User not found', 'المستخدم غير موجود') }
  }

  const isValidPassword = await verifyPassword(currentPassword, user.passwordHash || '')
  if (!isValidPassword) {
    return { error: pick(await getServerLang(), 'Current password is incorrect', 'كلمة المرور الحالية غير صحيحة') }
  }

  try {
    await updatePassword(user.id, newPassword)
    await deleteAllSessions(user.id)

    // Create new session
    const newSessionToken = await createSession(user.id)
    cookieStore.set('session_token', newSessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    })

    return { success: pick(await getServerLang(), 'Password updated successfully', 'تم تحديث كلمة المرور بنجاح') }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Update failed' }
  }
}
```

**ملاحظات:**
- جميع functions تستخدم النظام الجديد
- `signup` و `login` تنشئ sessions جديدة
- `signout` تحذف session
- `resetPassword` تنشئ token لإعادة تعيين كلمة المرور
- `updatePasswordWithToken` تستخدم token لإعادة تعيين كلمة المرور
- `updatePasswordAuthenticated` للمستخدمين المسجلين

### الخطوة 4.5: إنشاء guards جديدة

**الوصف:** إنشاء functions للguards (requireUser, redirectIfAuthenticated).

**الكود:**
```typescript
// src/lib/guards.ts
import { redirect } from 'next/navigation'
import { validateSession } from './auth'
import { cookies } from 'next/headers'

/**
 * Gets the current user from session
 */
export async function getUser() {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('session_token')?.value
  return validateSession(sessionToken)
}

/**
 * Requires a user to be authenticated
 * Redirects to /login if not authenticated
 */
export async function requireUser() {
  const user = await getUser()
  if (!user) redirect('/login')
  return user
}

/**
 * Redirects if user is already authenticated
 * Used for login/signup pages
 */
export async function redirectIfAuthenticated() {
  const user = await getUser()
  if (user) redirect('/')
}

/**
 * Requires a user to NOT be authenticated
 * Redirects to / if authenticated
 */
export async function requireUnauthenticated() {
  const user = await getUser()
  if (user) redirect('/')
}
```

**ملاحظات:**
- هذه functions تستبدل functions الموجودة في `src/lib/supabase/guards.ts`
- `getUser()` تحصل على user من session
- `requireUser()` تتحقق من أن user مسجل، إذا لا، توجه إلى /login
- `redirectIfAuthenticated()` توجه إلى / إذا كان user مسجلاً (لصفحات تسجيل الدخول)

### الخطوة 4.6: تحديث lib/actions/members.ts

**الوصف:** تحديث functions في members.ts لاستخدام النظام الجديد.

**التغييرات الرئيسية:**

**قبل:**
```typescript
import { createClient } from '@/lib/supabase/server'

export async function requireUser() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  return { supabase, user }
}
```

**بعد:**
```typescript
import { getUser } from '@/lib/guards'
import { prisma } from '@/lib/prisma'

export async function requireUser() {
  const user = await getUser()
  if (!user) throw new Error('Unauthorized')
  return { prisma, user }
}
```

**ملاحظات:**
- استبدل `supabase` ب `prisma`
- استخدم `getUser()` من guards.ts

### الخطوة 4.7: تحديث middleware.ts

**الوصف:** تحديث middleware.ts لاستخدام النظام الجديد.

**الكود:**
```typescript
// src/middleware.ts
import { NextResponse, type NextRequest } from 'next/server'
import { validateSession } from '@/lib/auth'
import { cookies } from 'next/headers'

// ... (keep ADMIN_REDIRECT_PREFIXES and isUserFacing as is)

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Never redirect away from the admin panel (prevents loops).
  if (pathname === '/admin') {
    return NextResponse.next()
  }

  let response = NextResponse.next({ request })

  // Get session token from cookies
  const sessionToken = request.cookies.get('session_token')?.value

  if (!sessionToken) {
    return response
  }

  // Validate session
  const user = await validateSession(sessionToken)

  if (!user) {
    // Clear invalid session cookie
    response.cookies.delete('session_token')
    return response
  }

  // Not authenticated: let the pages handle auth (e.g. redirect to /login).
  if (!user) {
    return response
  }

  // Admin check
  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
    select: { isAdmin: true },
  })

  const isAdmin = profile?.isAdmin === true || user.isAdmin === true

  if (!isAdmin) {
    return response
  }

  // Admins are not shown user-facing surfaces.
  if (isUserFacing(pathname)) {
    return NextResponse.redirect(new URL('/admin', request.url))
  }

  return response
}

// ... (keep config as is)
```

### الخطوة 4.8: تحديث صفحات Authentication

**الوصف:** تحديث صفحات تسجيل الدخول والتسجيل.

**ملفات يجب تحديثها:**
- `src/app/(auth)/layout.tsx`
- `src/app/(auth)/login/page.tsx`
- `src/app/(auth)/signup/page.tsx`
- `src/app/(auth)/forgot-password/page.tsx`
- `src/app/(auth)/update-password/page.tsx`
- `src/app/(auth)/verify-email/page.tsx`

**مثال لتحديث page.tsx:**

**قبل:**
```typescript
import { redirectIfAuthenticated } from '@/lib/supabase/guards'
```

**بعد:**
```typescript
import { redirectIfAuthenticated } from '@/lib/guards'
```

**ملاحظات:**
- استبدل جميع imports من `@/lib/supabase/*` ب `@/lib/*`
- تأكد من أن جميع functions تعمل بشكل صحيح

### الخطوة 4.9: تحديث accept-invite page

**الوصف:** تحديث صفحة قبول الدعوة.

**الكود:**
```typescript
// src/app/accept-invite/page.tsx
'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { acceptInvite } from '@/lib/actions/members'

export default function AcceptInvitePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function handleInvite() {
      try {
        if (token) {
          const result = await acceptInvite(token)
          router.push(`/workspace/${result.workspaceId}`)
        } else {
          router.push('/workspace')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to accept invite')
        setLoading(false)
      }
    }

    handleInvite()
  }, [token, router])

  if (loading) {
    return <div>Loading...</div>
  }

  if (error) {
    return <div>Error: {error}</div>
  }

  return <div>Redirecting...</div>
}
```

### الخطوة 4.10: تحديث all functions التي تستخدم Supabase Auth

**الوصف:** البحث عن جميع الأماكن التي تستخدم `supabase.auth.*` واستبدالها.

**أوامر البحث:**
```bash
# البحث عن جميع استخدامات supabase.auth
grep -r "supabase\.auth" src/

# البحث عن جميع استخدامات createClient
grep -r "createClient" src/
```

**ملاحظات:**
- استبدل جميع `supabase.auth.getUser()` ب `getUser()` من guards.ts
- استبدل جميع `supabase.auth.signUp()` ب `createUser()` من auth.ts
- استبدل جميع `supabase.auth.signInWithPassword()` ب `login()` من actions/auth.ts
- استبدل جميع `supabase.auth.signOut()` ب `signout()` من actions/auth.ts
- استبدل جميع `supabase.auth.resetPasswordForEmail()` ب `resetPassword()` من actions/auth.ts
- استبدل جميع `supabase.auth.updateUser()` ب `updateUserEmail()` أو `updatePassword()` من auth.ts

## 📊 Sequence Diagrams للنظام الجديد

### Signup Flow
```
User -> /signup (GET) -> Show signup form
User -> /signup (POST) -> signup() action
  -> validate input
  -> check if user exists
  -> createUser()
    -> hash password
    -> create user in DB
    -> create profile in DB
  -> createSession()
    -> generate token
    -> create session in DB
  -> set session cookie
  -> redirect to /workspace/create
```

### Login Flow
```
User -> /login (GET) -> Show login form
User -> /login (POST) -> login() action
  -> validate input
  -> getUserByEmail()
  -> verifyPassword()
  -> createSession()
    -> delete old sessions
    -> generate token
    -> create session in DB
  -> set session cookie
  -> update lastLoginAt
  -> check if admin
  -> redirect to /admin or /workspace
```

### Logout Flow
```
User -> /logout (action) -> signout()
  -> get session token from cookie
  -> deleteSession()
    -> delete session from DB
  -> delete session cookie
  -> redirect to /login
```

### Password Reset Flow
```
User -> /forgot-password (POST) -> resetPassword()
  -> validate email
  -> createPasswordResetToken()
    -> generate token
    -> create token in DB
  -> send email with link (in production)
  -> show success message

User -> /update-password?token=XXX (GET) -> Show form
User -> /update-password (POST) -> updatePasswordWithToken()
  -> validate token
  -> validate input
  -> validatePasswordResetToken()
  -> updatePassword()
    -> hash new password
    -> update user in DB
  -> deletePasswordResetToken()
  -> show success message
```

## ⚠️ نقاط تحتاج انتباه

| المشكلة | السبب | الحل |
|---------|--------|------|
| **Session fixation** | نفس session token يستخدم لأكثر من user | حذف جميع sessions القديمة عند إنشاء session جديد |
| **Session hijacking** | session token يمكن سرقته | استخدام httpOnly, secure, sameSite cookies |
| **Password brute force** | هجوم بقوة غاشمة | استخدام rate limiting + bcrypt مع cost عالي |
| **Token leakage** | tokens يمكن تسريبها في logs | عدم تسجيل tokens في logs |
| **CSRF attacks** | هجوم CSRF | استخدام sameSite cookies + CSRF tokens |
| **Session expiration** | sessions لا تنتهي | استخدام expiration time مناسب |
| **Concurrent sessions** | نفس user يمكن أن يكون له sessions متعددة | حذف sessions القديمة عند إنشاء جديد |

## 🔐 Security Decisions

### لماذا bcrypt؟
- **موثوق**: خوارزمية موثوقة ومختبرة
- **بطيء**: مصمم ليكون بطيئاً لتجنب brute force attacks
- **آمن**: يستخدم salt تلقائياً
- **متوافق**: يعمل في جميع البيئات (بخلاف bcrypt الذي يتطلب C++ compiler)

### لماذا bcryptjs بدلاً من bcrypt؟
- **لا يتطلب compilation**: bcrypt يتطلب node-gyp لبناء C++ addon
- **أسرع في installation**: لا يتطلب tools إضافية
- **متوافق مع جميع platforms**: يعمل على Alpine Linux (المستخدم في Docker)

### لماذا JWT + Session Tokens؟
- **JWT**: جيد لـ stateless authentication (APIs)
- **Session Tokens**: جيد لـ stateful authentication (web apps)
- **مزايا Session Tokens**:
  - يمكن إلغاء الصلاحية بسهولة (حذف من DB)
  - أكثر أماناً (يمكن التحقق من صلاحيته في DB)
  - يمكن إدارة multiple sessions
  - يمكن tracking نشاط المستخدم

### لماذا 7 أيام لـ Session Expiration؟
- **توازن**: طويل بما يكفي للمستخدمين، قصير بما يكفي للأمان
- **معمول**: معظم التطبيقات تستخدم 7-30 يوم
- **يمكن تغييره**: يمكن تعديل SESSION_EXPIRES_IN حسب احتياجات التطبيق

### لماذا 12 لـ bcrypt Salt Rounds؟
- **توازن**: 12 هو default موصى به
- **أمان**: 12 sufficient لأغلب التطبيقات
- **أداء**: 12 لا يستهلك الكثير من CPU
- **يمكن زيادة**: يمكن زيادة إلى 14-16 لأمان أكبر (ولكن سيؤثر على أداء)

## 🧪 الاختبارات

### Unit Tests

**اختبار 1: اختبار functions في auth.ts**
```typescript
// __tests__/lib/auth.test.ts
import { expect, test, describe, beforeAll, afterAll, vi } from 'vitest'
import {
  createUser,
  verifyPassword,
  createSession,
  validateSession,
  deleteSession,
  generateJWT,
  verifyJWT,
  createPasswordResetToken,
  validatePasswordResetToken,
  isAdminUser,
} from '@/lib/auth'
import { prisma } from '@/lib/prisma'

describe('Auth Functions', () => {
  beforeAll(async () => {
    // Clean database
    await prisma.$executeRaw`TRUNCATE TABLE "User" CASCADE`
  })

  afterAll(async () => {
    // Clean up
    await prisma.$executeRaw`TRUNCATE TABLE "User" CASCADE`
  })

  test('createUser creates a user with hashed password', async () => {
    const user = await createUser('test@example.com', 'password123', {
      displayName: 'Test User',
    })

    expect(user.id).toBeDefined()
    expect(user.email).toBe('test@example.com')
    expect(user.displayName).toBe('Test User')
    expect(user.passwordHash).not.toBe('password123')
    expect(user.passwordHash).toBeDefined()

    // Clean up
    await prisma.user.delete({ where: { id: user.id } })
  })

  test('verifyPassword returns true for correct password', async () => {
    const user = await createUser('password-test@example.com', 'password123')

    const isValid = await verifyPassword('password123', user.passwordHash!)
    expect(isValid).toBe(true)

    // Clean up
    await prisma.user.delete({ where: { id: user.id } })
  })

  test('verifyPassword returns false for incorrect password', async () => {
    const user = await createUser('password-test2@example.com', 'password123')

    const isValid = await verifyPassword('wrongpassword', user.passwordHash!)
    expect(isValid).toBe(false)

    // Clean up
    await prisma.user.delete({ where: { id: user.id } })
  })

  test('createSession creates a valid session', async () => {
    const user = await createUser('session-test@example.com', 'password123')

    const token = await createSession(user.id)
    expect(token).toBeDefined()

    const session = await validateSession(token)
    expect(session).not.toBeNull()
    expect(session?.id).toBe(user.id)

    // Clean up
    await prisma.session.deleteMany({ where: { userId: user.id } })
    await prisma.user.delete({ where: { id: user.id } })
  })

  test('validateSession returns null for invalid token', async () => {
    const session = await validateSession('invalid-token')
    expect(session).toBeNull()
  })

  test('deleteSession removes session', async () => {
    const user = await createUser('delete-session-test@example.com', 'password123')
    const token = await createSession(user.id)

    await deleteSession(token)

    const session = await validateSession(token)
    expect(session).toBeNull()

    // Clean up
    await prisma.user.delete({ where: { id: user.id } })
  })

  test('JWT functions work correctly', async () => {
    const user = await createUser('jwt-test@example.com', 'password123')

    const token = await generateJWT(user.id)
    expect(token).toBeDefined()

    const userId = await verifyJWT(token)
    expect(userId).toBe(user.id)

    const invalidToken = 'invalid.jwt.token'
    const invalidUserId = await verifyJWT(invalidToken)
    expect(invalidUserId).toBeNull()

    // Clean up
    await prisma.user.delete({ where: { id: user.id } })
  })

  test('isAdminUser returns correct value', async () => {
    // Create non-admin user
    const user = await createUser('non-admin@example.com', 'password123')
    const isAdmin = await isAdminUser(user.id)
    expect(isAdmin).toBe(false)

    // Create admin user
    const admin = await createUser('admin@example.com', 'password123', {
      isAdmin: true,
    })
    const isAdmin2 = await isAdminUser(admin.id)
    expect(isAdmin2).toBe(true)

    // Clean up
    await prisma.user.delete({ where: { id: user.id } })
    await prisma.user.delete({ where: { id: admin.id } })
  })
})
```

### Integration Tests

**اختبار 2: اختبار flows كاملة**
```typescript
// __tests__/auth-flows.test.ts
import { expect, test, describe, beforeAll, afterAll } from 'vitest'
import { signup, login, signout, resetPassword, updatePasswordWithToken } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'

// Mock cookies
vi.mock('next/headers', () => ({
  cookies: () => ({
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  }),
}))

describe('Auth Flows', () => {
  beforeAll(async () => {
    await prisma.$executeRaw`TRUNCATE TABLE "User" CASCADE`
  })

  afterAll(async () => {
    await prisma.$executeRaw`TRUNCATE TABLE "User" CASCADE`
  })

  test('signup flow works', async () => {
    const formData = new FormData()
    formData.append('email', 'signup-flow@example.com')
    formData.append('password', 'password123')
    formData.append('displayName', 'Signup Flow User')

    const result = await signup(undefined, formData)
    expect(result.error).toBeUndefined()

    // Check user was created
    const user = await prisma.user.findUnique({
      where: { email: 'signup-flow@example.com' },
    })
    expect(user).not.toBeNull()

    // Clean up
    await prisma.user.delete({ where: { id: user!.id } })
  })

  test('login flow works', async () => {
    // Create user first
    await prisma.user.create({
      data: {
        email: 'login-flow@example.com',
        passwordHash: '$2a$12$N9qo8uLOickgx2ZMRZoMy.MrqQ7v5XaJm6Y2A3Z5J9K3t4J8L2M6N', // hash of 'password123'
        displayName: 'Login Flow User',
      },
    })

    const formData = new FormData()
    formData.append('email', 'login-flow@example.com')
    formData.append('password', 'password123')

    const result = await login(undefined, formData)
    expect(result.error).toBeUndefined()

    // Clean up
    await prisma.user.delete({ where: { email: 'login-flow@example.com' } })
  })

  test('reset password flow works', async () => {
    // Create user first
    await prisma.user.create({
      data: {
        email: 'reset-flow@example.com',
        passwordHash: '$2a$12$N9qo8uLOickgx2ZMRZoMy.MrqQ7v5XaJm6Y2A3Z5J9K3t4J8L2M6N',
        displayName: 'Reset Flow User',
      },
    })

    const formData = new FormData()
    formData.append('email', 'reset-flow@example.com')

    const result = await resetPassword(undefined, formData)
    expect(result.error).toBeUndefined()
    expect(result.success).toBeDefined()

    // Clean up
    await prisma.user.delete({ where: { email: 'reset-flow@example.com' } })
  })
})
```

### Manual Verification Steps

- [ ] حاول تسجيل مستخدم جديد:
  ```bash
  # من خلال واجهة المستخدم
  # أو باستخدام cURL
  curl -X POST http://localhost:3000/signup \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "email=test@example.com&password=password123&displayName=Test+User"
  ```

- [ ] حاول تسجيل دخول:
  ```bash
  curl -X POST http://localhost:3000/login \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "email=test@example.com&password=password123"
  ```

- [ ] حاول تسجيل خروج:
  ```bash
  curl -X POST http://localhost:3000/signout
  ```

- [ ] تحقق من أن session cookie يتم تعيينها:
  ```bash
  # بعد تسجيل الدخول
  curl -I http://localhost:3000/
  # يجب أن ترى Set-Cookie header
  ```

- [ ] تحقق من أن المستخدم يمكن الوصول إلى صفحات محمية:
  ```bash
  # مع session cookie
  curl http://localhost:3000/workspace -H "Cookie: session_token=YOUR_TOKEN"
  ```

- [ ] تحقق من أن المستخدم غير مسجل لا يمكن الوصول إلى صفحات محمية:
  ```bash
  # بدون session cookie
  curl http://localhost:3000/workspace
  # يجب أن يتم التوجيه إلى /login
  ```

## ✔️ Definition of Done

- [ ] جميع dependencies الجديدة مثبتة
- [ ] ملف `src/lib/auth.ts` موجود وكامل
- [ ] ملف `src/lib/guards.ts` موجود وكامل
- [ ] ملف `src/lib/actions/auth.ts` محدث
- [ ] جميع صفحات authentication محدثة
- [ ] middleware.ts محدث
- [ ] جميع functions تعمل بدون errors
- [ ] جميع اختبارات unit تمر
- [ ] جميع اختبارات integration تمر
- [ ] جميع flows تعمل بشكل صحيح:
  - Signup
  - Login
  - Logout
  - Password reset
  - Email verification (إذا تم تطبيقها)
- [ ] نظام sessions يعمل بشكل صحيح
- [ ] TypeScript check يمر بدون errors
- [ ] backup لقاعدة بيانات Supabase لا يزال موجود
- [ ] commit جميع التغييرات في Git

## ⏱️ الوقت المتوقع

| Task | الوقت |
|------|-------|
| تثبيت dependencies | 15 دقيقة |
| تحديث Prisma schema | 30 دقيقة |
| إنشاء auth.ts | 1-2 ساعة |
| تحديث actions/auth.ts | 1-2 ساعة |
| إنشاء guards.ts | 30 دقيقة |
| تحديث middleware.ts | 30 دقيقة |
| تحديث صفحات authentication | 1-2 ساعة |
| تحديث accept-invite | 30 دقيقة |
| استبدال جميع supabase.auth | 1-2 ساعة |
| الاختبارات | 1-2 ساعة |
| **الإجمالي** | **4-6 ساعات** |

## 🔗 المرحلة التالية

**المرحلة التالية:** [Phase 5: Docker Configuration](PHASE-05-docker-configuration.md)

**أول خطوة:** تحديث docker-compose.yml مع جميع services اللازمة

**Prerequisites من هذه المرحلة:**
- نظام authentication جديد يعمل بشكل كامل
- جميع صفحات تسجيل الدخول والتسجيل تعمل
- جميع functions في lib/actions/auth.ts تعمل
- جميع guards تعمل بشكل صحيح