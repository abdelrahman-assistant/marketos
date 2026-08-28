# Phase 3: Replace Supabase Client

## 📋 نظرة عامة

هذه المرحلة هي **استبدال جميع استخدامات Supabase Client ب Prisma Client**. سنقوم بتحديث جميع الملفات التي تستخدم `supabase.from()` أو `supabase.auth.*` لاستخدام Prisma بدلاً من ذلك.

هذه المرحلة هي **أكبر مرحلة** في عملية migration، حيث أنها تتطلب تعديل عشرات الملفات. يجب القيام بها بعناية لتجنب كسر أي وظيفة.

## 🎯 الهدف من المرحلة

بنهاية هذه المرحلة، يجب أن يكون:
1. جميع imports من `@supabase/supabase-js` و `@supabase/ssr` قد تم حذفها
2. جميع استعلامات قاعدة البيانات تستخدم Prisma
3. جميع وظائف authentication تستخدم النظام الجديد
4. جميع الملفات تعمل بدون errors

## ✅ Prerequisites

- [ ] Phase 1: Infrastructure Setup مكتملة
- [ ] Phase 2: Prisma Schema مكتملة
- [ ] Prisma Client يعمل ويولّد بنجاح
- [ ] جميع tables موجودة في قاعدة البيانات
- [ ] جميع relations تعمل بشكل صحيح
- [ ] backup كامل لقاعدة بيانات Supabase
- [ ] commit جميع التغييرات الحالية في Git

**التحقق من prerequisites:**
```bash
# التحقق من أن Prisma يعمل
npx prisma validate
npx prisma generate

# التحقق من أن قاعدة البيانات تحتوي على tables
npx prisma db execute --stdin << 'EOF'
SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';
EOF
```

## 📦 المخرجات المتوقعة (Deliverables)

### الملفات الجديدة

| الملف | الغرض |
|-------|--------|
| `src/lib/prisma.ts` | Prisma client singleton |

### الملفات المعدلة

| الملف | التعديل |
|-------|---------|
| `src/middleware.ts` | استبدال Supabase client ب Prisma |
| `src/lib/workspace.ts` | استبدال جميع استعلامات Supabase ب Prisma |
| `src/lib/platform.ts` | استبدال جميع استعلامات Supabase ب Prisma |
| `src/lib/payments/paymob.ts` | استبدال جميع استعلامات Supabase ب Prisma |
| `src/lib/actions/*.ts` | استبدال جميع استعلامات Supabase ب Prisma (20+ ملف) |
| `src/app/**/*.tsx` | استبدال جميع استعلامات Supabase ب Prisma |
| `src/components/**/*.tsx` | استبدال جميع استعلامات Supabase ب Prisma |
| `package.json` | حذف `@supabase/supabase-js` و `@supabase/ssr` |

### الملفات المحذوفة

| الملف | السبب |
|-------|--------|
| `src/lib/supabase/server.ts` | استبدال ب Prisma |
| `src/lib/supabase/client.ts` | استبدال ب Prisma |
| `src/lib/supabase/guards.ts` | استبدال ب نظام auth جديد |
| `src/lib/supabase/` | المجلد بأكمله |

## 🔧 خطوات التنفيذ

### الخطوة 3.1: إنشاء ملف prisma.ts

**الوصف:** إنشاء Prisma client singleton لاستخدامه في جميع أنحاء التطبيق.

**الكود:**
```typescript
// src/lib/prisma.ts
import { PrismaClient } from '@prisma/client'

// PrismaClient is attached to the `global` object in development to prevent
// exhausting your database connection limit.
// Learn more: https://pris.ly/d/help/next-js-best-practices

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export default prisma
```

**ملاحظات:**
- هذا pattern يضمن أن هناك instance واحدة فقط من PrismaClient
- في development، يتم حفظ instance في global object لتجنب إنشاء connections متعددة
- في production، يتم إنشاء instance جديدة لكل request (ولكن Next.js يضمن ذلك)

### الخطوة 3.2: جدول مراسلة Supabase إلى Prisma

| Supabase Method | Prisma Equivalent | مثال |
|----------------|-------------------|------|
| `supabase.from('table').select('*')` | `prisma.table.findMany()` | `prisma.user.findMany()` |
| `supabase.from('table').select('*').eq('id', 1)` | `prisma.table.findUnique({ where: { id: '1' } })` | `prisma.user.findUnique({ where: { id: '1' } })` |
| `supabase.from('table').select('*').eq('field', value)` | `prisma.table.findMany({ where: { field: value } })` | `prisma.user.findMany({ where: { email: 'test@example.com' } })` |
| `supabase.from('table').insert({ data })` | `prisma.table.create({ data })` | `prisma.user.create({ data: { email: 'test@example.com' } })` |
| `supabase.from('table').update({ data }).eq('id', 1)` | `prisma.table.update({ where: { id: '1' }, data })` | `prisma.user.update({ where: { id: '1' }, data: { displayName: 'New Name' } })` |
| `supabase.from('table').delete().eq('id', 1)` | `prisma.table.delete({ where: { id: '1' } })` | `prisma.user.delete({ where: { id: '1' } })` |
| `supabase.from('table').select('count')` | `prisma.table.count()` | `prisma.user.count()` |
| `supabase.from('table').select('*').order('field', { ascending: true })` | `prisma.table.findMany({ orderBy: { field: 'asc' } })` | `prisma.user.findMany({ orderBy: { createdAt: 'asc' } })` |
| `supabase.from('table').select('*').limit(10)` | `prisma.table.findMany({ take: 10 })` | `prisma.user.findMany({ take: 10 })` |
| `supabase.from('table').select('*').range(0, 9)` | `prisma.table.findMany({ skip: 0, take: 10 })` | `prisma.user.findMany({ skip: 0, take: 10 })` |
| `supabase.from('table').select('*').maybeSingle()` | `prisma.table.findFirst()` | `prisma.user.findFirst()` |
| `supabase.from('table').select('field1, field2')` | `prisma.table.findMany({ select: { field1: true, field2: true } })` | `prisma.user.findMany({ select: { id: true, email: true } })` |
| `supabase.from('table').select('*, otherTable(*)')` | `prisma.table.findMany({ include: { otherTable: true } })` | `prisma.user.findMany({ include: { workspaces: true } })` |

### الخطوة 3.3: حذف مجلد supabase

**الوصف:** حذف مجلد supabase القديم.

**الكود:**
```bash
rm -rf src/lib/supabase/
```

**ملاحظات:**
- تأكد من أن جميع الملفات التي كانت تستورد من هذا المجلد قد تم تحديثها
- يمكنك استخدام grep للتأكد:
  ```bash
  grep -r "from '@/lib/supabase" src/
  ```

### الخطوة 3.4: تحديث middleware.ts

**الوصف:** تحديث middleware.ts لاستخدام Prisma بدلاً من Supabase.

**الكود:**
```typescript
// src/middleware.ts
import { NextResponse, type NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'

// User-facing routes an admin should be kept out of. /admin is the exception.
const ADMIN_REDIRECT_PREFIXES = [
  '/workspace',
  '/analytics',
  '/calendar',
  '/content',
  '/plans',
  '/settings',
  '/strategy',
  '/swot',
  '/media',
  '/publishing',
  '/planning',
]

function isUserFacing(pathname: string): boolean {
  if (pathname === '/') return true
  return ADMIN_REDIRECT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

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
  const session = await prisma.session.findUnique({
    where: { token: sessionToken },
    include: { user: true },
  })

  if (!session || session.expiresAt < new Date()) {
    // Clear invalid session cookie
    response.cookies.delete('session_token')
    return response
  }

  const user = session.user

  // Not authenticated: let the pages handle auth (e.g. redirect to /login).
  if (!user) {
    return response
  }

  // Admin check mirrors isAdminUser: profiles.is_admin OR user_metadata.is_admin.
  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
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

export const config = {
  matcher: [
    '/',
    '/admin/:path*',
    '/workspace/:path*',
    '/analytics/:path*',
    '/calendar/:path*',
    '/content/:path*',
    '/plans/:path*',
    '/settings/:path*',
    '/strategy/:path*',
    '/swot/:path*',
    '/media/:path*',
    '/publishing/:path*',
    '/planning/:path*',
  ],
}
```

**ملاحظات:**
- تم استبدال Supabase client ب Prisma
- تم استبدال `supabase.auth.getUser()` ب validation session من قاعدة البيانات
- تم استبدال استعلام profiles ب Prisma

### الخطوة 3.5: تحديث lib/workspace.ts

**الوصف:** تحديث workspace.ts لاستخدام Prisma.

**الكود:**
```typescript
// src/lib/workspace.ts
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import type { Workspace } from '@/types'

const ACTIVE_WORKSPACE_COOKIE = 'active_workspace'

async function getActiveWorkspaceId(userId: string): Promise<string | null> {
  const cookieStore = await cookies()
  const activeId = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value
  if (!activeId) return null

  const owned = await prisma.workspace.findFirst({
    where: {
      id: activeId,
      ownerId: userId,
      deletedAt: null,
    },
    select: { id: true },
  })

  if (owned?.id) return owned.id

  const member = await prisma.workspaceMember.findFirst({
    where: {
      workspaceId: activeId,
      userId: userId,
      acceptedAt: { not: null },
    },
    select: { workspaceId: true },
  })

  return member?.workspaceId || null
}

export async function getUserWorkspaceId(): Promise<string | null> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('session_token')?.value

  if (!sessionToken) return null

  const session = await prisma.session.findUnique({
    where: { token: sessionToken },
    include: { user: true },
  })

  if (!session?.user) return null

  const activeId = await getActiveWorkspaceId(session.user.id)
  if (activeId) return activeId

  const owned = await prisma.workspace.findFirst({
    where: {
      ownerId: session.user.id,
      deletedAt: null,
    },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  })

  if (owned?.id) return owned.id

  const memberWorkspaces = await prisma.workspaceMember.findFirst({
    where: {
      userId: session.user.id,
      acceptedAt: { not: null },
    },
    select: { workspaceId: true },
    orderBy: { invitedAt: 'asc' },
  })

  return memberWorkspaces?.workspaceId || null
}

export async function getWorkspace(): Promise<Workspace | null> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get('session_token')?.value

  if (!sessionToken) return null

  const session = await prisma.session.findUnique({
    where: { token: sessionToken },
    include: { user: true },
  })

  if (!session?.user) return null

  const activeId = await getActiveWorkspaceId(session.user.id)
  if (activeId) {
    const active = await prisma.workspace.findUnique({
      where: {
        id: activeId,
        deletedAt: null,
      },
    })
    if (active) return active as Workspace
  }

  const owned = await prisma.workspace.findFirst({
    where: {
      ownerId: session.user.id,
      deletedAt: null,
    },
    orderBy: { createdAt: 'asc' },
  })

  if (owned) return owned as Workspace

  const memberWorkspaces = await prisma.workspaceMember.findFirst({
    where: {
      userId: session.user.id,
      acceptedAt: { not: null },
    },
    select: { workspaceId: true },
    orderBy: { invitedAt: 'asc' },
  })

  if (memberWorkspaces?.workspaceId) {
    const workspace = await prisma.workspace.findUnique({
      where: {
        id: memberWorkspaces.workspaceId,
        deletedAt: null,
      },
    })
    return workspace as Workspace | null
  }

  return null
}
```

### الخطوة 3.6: تحديث lib/platform.ts

**الوصف:** تحديث platform.ts لاستخدام Prisma.

**الكود:**
```typescript
// src/lib/platform.ts
import { cache } from 'react'
import { prisma } from '@/lib/prisma'

export const getPlatformName = cache(async () => {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: 'platform.name' },
    })

    const name = setting?.value as { en?: string; ar?: string } | null
    if (name?.en) return name.en
    if (name?.ar) return name.ar
  } catch {
    // fall through to env/default
  }

  return process.env.NEXT_PUBLIC_APP_NAME || 'PortfolioHub'
})
```

### الخطوة 3.7: تحديث lib/payments/paymob.ts

**الوصف:** تحديث paymob.ts لاستخدام Prisma.

**الكود:**
```typescript
// src/lib/payments/paymob.ts
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import type { PaymobConfig } from './types'

const PAYMOB_API = 'https://accept.paymob.com/api'

async function getConfig(): Promise<PaymobConfig> {
  let apiKey = process.env.PAYMOB_API_KEY
  let hmacSecret = process.env.PAYMOB_HMAC_SECRET
  let integrationId = process.env.PAYMOB_INTEGRATION_ID
  let iframeId = process.env.PAYMOB_IFRAME_ID

  if (!apiKey || !hmacSecret || !integrationId || !iframeId) {
    const settings = await prisma.systemSetting.findMany({
      where: {
        key: {
          in: [
            'paymob.api_key',
            'paymob.hmac_secret',
            'paymob.integration_id',
            'paymob.iframe_id',
          ],
        },
      },
    })

    if (settings) {
      for (const s of settings) {
        const val = s.value as string
        if (!val) continue
        if (s.key === 'paymob.api_key') apiKey = val
        else if (s.key === 'paymob.hmac_secret') hmacSecret = val
        else if (s.key === 'paymob.integration_id') integrationId = val
        else if (s.key === 'paymob.iframe_id') iframeId = val
      }
    }
  }

  if (!apiKey || !hmacSecret || !integrationId || !iframeId) {
    throw new Error('PAYMOB_API_KEY, PAYMOB_HMAC_SECRET, PAYMOB_INTEGRATION_ID, and PAYMOB_IFRAME_ID must be set in env or system_settings')
  }

  return { apiKey, hmacSecret, integrationId: parseInt(integrationId, 10), iframeId }
}

// ... بقية الكود تبقى كما هي
```

### الخطوة 3.8: تحديث lib/actions/admin.ts

**الوصف:** تحديث admin.ts لاستخدام Prisma بدلاً من Supabase.

**ملاحظات:**
هذا الملف كبير جداً (900+ سطر). سنقوم بتحديث الأجزاء الرئيسية:

**أمثلة للتغييرات:**

**قبل:**
```typescript
const supabase = createAdminClient()
const { data: usersRes, error } = await supabase.auth.admin.listUsers({
  page: listPage,
  perPage,
})
```

**بعد:**
```typescript
const users = await prisma.user.findMany({
  skip: (listPage - 1) * perPage,
  take: perPage,
  orderBy: { createdAt: 'desc' },
})
```

**قبل:**
```typescript
const { data: profile } = await supabase
  .from('profiles')
  .select('is_admin')
  .eq('id', userId)
  .maybeSingle()
```

**بعد:**
```typescript
const profile = await prisma.profile.findUnique({
  where: { userId },
  select: { isAdmin: true },
})
```

**قبل:**
```typescript
const { data: workspaces } = await supabase
  .from('workspaces')
  .select('id, name, owner_id, created_at')
  .eq('owner_id', userId)
  .is('deleted_at', null)
```

**بعد:**
```typescript
const workspaces = await prisma.workspace.findMany({
  where: {
    ownerId: userId,
    deletedAt: null,
  },
  select: {
    id: true,
    name: true,
    ownerId: true,
    createdAt: true,
  },
})
```

**ملاحظات:**
- يجب تحديث جميع استعلامات Supabase في هذا الملف
- بعض الاستعلامات معقدة وقد تتطلب إعادة كتابة كاملة
- تأكد من أن جميع relations تعمل بشكل صحيح

### الخطوة 3.9: تحديث lib/actions/members.ts

**الوصف:** تحديث members.ts لاستخدام Prisma.

**أمثلة للتغييرات:**

**قبل:**
```typescript
const { data: { user } } = await supabase.auth.getUser()
```

**بعد:**
```typescript
// في نظام auth الجديد، سنحصل على user من session
const session = await getCurrentSession()
const user = session?.user
```

**قبل:**
```typescript
const { data: workspace } = await supabase
  .from('workspaces')
  .select('owner_id')
  .eq('id', workspaceId)
  .single()
```

**بعد:**
```typescript
const workspace = await prisma.workspace.findUnique({
  where: { id: workspaceId },
  select: { ownerId: true },
})
```

**قبل:**
```typescript
const { data: member } = await supabase
  .from('workspace_members')
  .select('role, accepted_at')
  .eq('workspace_id', workspaceId)
  .eq('user_id', user.id)
  .maybeSingle()
```

**بعد:**
```typescript
const member = await prisma.workspaceMember.findFirst({
  where: {
    workspaceId,
    userId: user.id,
  },
  select: {
    role: true,
    acceptedAt: true,
  },
})
```

### الخطوة 3.10: تحديث lib/actions/auth.ts

**الوصف:** هذا الملف سيتم تحديثه بشكل كبير في Phase 4. في هذه المرحلة، سنقوم فقط بإزالة الاعتماد على Supabase.

**ملاحظات:**
- في هذه المرحلة، سنترك ملف auth.ts كما هو، ولكن سنقوم بإزالة imports من Supabase
- في Phase 4، سنقوم بإعادة كتابة هذا الملف بالكامل بنظام auth جديد

### الخطوة 3.11: تحديث جميع ملفات actions الأخرى

**الوصف:** تحديث جميع ملفات actions لاستخدام Prisma.

**ملفات actions التي يجب تحديثها:**
- `src/lib/actions/strategy-templates.ts`
- `src/lib/actions/strategy-shares.ts`
- `src/lib/actions/strategy-comments.ts`
- `src/lib/actions/strategy.ts`
- `src/lib/actions/planning.ts`
- `src/lib/actions/planning-documents.ts`
- `src/lib/actions/media.ts`
- `src/lib/actions/content-workflow.ts`
- `src/lib/actions/content-shares.ts`
- `src/lib/actions/content.ts`
- `src/lib/actions/calendar.ts`
- `src/lib/actions/campaign.ts`
- `src/lib/actions/analytics.ts`
- `src/lib/actions/billing.ts`
- `src/lib/actions/subscriptions.ts`
- `src/lib/actions/swot.ts`
- `src/lib/actions/tasks.ts`
- `src/lib/actions/referrals.ts`
- `src/lib/actions/publishing.ts`
- `src/lib/actions/shared-links.ts`
- `src/lib/actions/ai-usage.ts`

**نصائح للتحديث:**
1. استبدل جميع `supabase.from('table')` ب `prisma.table`
2. استبدل جميع `.eq()` ب `where: { field: value }`
3. استبدل جميع `.select()` ب `select: { field1: true, field2: true }`
4. استبدل جميع `.maybeSingle()` ب `findFirst()` أو `findUnique()`
5. استبدل جميع `.single()` ب `findUnique()`
6. استبدل جميع `.insert()` ب `create()`
7. استبدل جميع `.update()` ب `update()`
8. استبدل جميع `.delete()` ب `delete()`

### الخطوة 3.12: تحديث جميع ملفات API routes

**الوصف:** تحديث جميع ملفات API routes لاستخدام Prisma.

**ملفات API التي يجب تحديثها:**
- `src/app/api/auth/*`
- `src/app/api/payments/*`
- `src/app/api/cron/*`
- `src/app/(admin)/admin/api/*`

**نصائح:**
- نفس نصائح تحديث ملفات actions تنطبق هنا
- تأكد من أن جميع imports من Supabase قد تم حذفها

### الخطوة 3.13: تحديث جميع ملفات app/

**الوصف:** تحديث جميع ملفات app/ لاستخدام Prisma.

**ملفات app التي يجب تحديثها:**
- `src/app/page.tsx`
- `src/app/(auth)/layout.tsx`
- `src/app/(dashboard)/layout.tsx`
- `src/app/(dashboard)/**/*.tsx`
- `src/app/(admin)/admin/**/*.tsx`
- `src/app/workspace/**/*.tsx`
- `src/app/accept-invite/page.tsx`

### الخطوة 3.14: تحديث جميع ملفات components/

**الوصف:** تحديث جميع ملفات components التي تستخدم Supabase.

**ملفات components التي يجب تحديثها:**
- `src/components/DashboardShell.tsx`
- `src/components/strategy-studio/StrategyStudio.tsx`
- أي ملف آخر يستورد من `@/lib/supabase/*`

### الخطوة 3.15: حذف dependencies من package.json

**الوصف:** حذف dependencies غير اللازمة.

**الكود:**
```bash
npm uninstall @supabase/supabase-js @supabase/ssr
```

**ملاحظات:**
- تأكد من أن جميع الملفات التي كانت تستخدم هذه dependencies قد تم تحديثها
- يمكنك استخدام grep للتأكد:
  ```bash
  grep -r "@supabase" src/
  ```

### الخطوة 3.16: تشغيل TypeScript check

**الوصف:** التأكد من عدم وجود errors في TypeScript.

**الكود:**
```bash
npm run typecheck
```

**ملاحظات:**
- قد تكون هناك errors بسبب التغييرات الكبيرة
- يجب إصلاح جميع errors قبل الانتقال إلى المرحلة التالية

## ⚠️ نقاط تحتاج انتباه

| المشكلة | السبب | الحل |
|---------|--------|------|
| **Type errors** | Prisma types مختلفة عن Supabase types | تصحيح types أو استخدام type assertions |
| **Missing fields** | بعض الحقول غير موجودة في Prisma schema | تحديث schema.prisma أو الكود |
| **Relation errors** | علاقة غير صحيحة في schema | تصحيح relation في schema |
| **Query syntax errors** | syntax Prisma مختلف عن Supabase | استخدام جدول المراسلة |
| **Performance issues** | استعلامات بطيئة | إضافة indexes أو تحسين queries |
| **Connection errors** | اتصال بقاعدة البيانات فاشل | التحقق من DATABASE_URL |
| **Session errors** | نظام sessions غير يعمل | التأكد من أن نظام auth جديد يعمل |

## 🧪 الاختبارات

### Unit Tests

**اختبار 1: التحقق من عدم وجود imports من Supabase**
```bash
# التحقق من عدم وجود imports من @supabase
! grep -r "from '@supabase" src/ || echo "✅ No Supabase imports found"
! grep -r "from '@/lib/supabase" src/ || echo "✅ No local Supabase imports found"
```

### Integration Tests

**اختبار 2: التحقق من أن جميع ملفات actions تعمل**
```typescript
// __tests__/actions-integration.test.ts
import { expect, test, describe } from 'vitest'
import * as workspaceActions from '@/lib/actions/workspace'
import * as contentActions from '@/lib/actions/content'
import * as strategyActions from '@/lib/actions/strategy'

describe('Actions Integration', () => {
  test('workspace actions can be imported', () => {
    expect(workspaceActions).toBeDefined()
  })

  test('content actions can be imported', () => {
    expect(contentActions).toBeDefined()
  })

  test('strategy actions can be imported', () => {
    expect(strategyActions).toBeDefined()
  })
})
```

### Manual Verification Steps

- [ ] تحقق من أن جميع ملفات actions تعمل بدون errors
- [ ] تحقق من أن جميع ملفات API routes تعمل
- [ ] تحقق من أن جميع صفحات التطبيق تعمل
- [ ] تحقق من أن جميع components تعمل
- [ ] تحقق من أن TypeScript check يمر بدون errors
- [ ] تحقق من أن جميع استعلامات قاعدة البيانات تعمل
- [ ] تحقق من أن جميع relations تعمل بشكل صحيح

**أوامر التحقق:**
```bash
# التحقق من TypeScript
npm run typecheck

# التحقق من Lint
npm run lint

# التحقق من بناء التطبيق
npm run build
```

## ✔️ Definition of Done

- [ ] جميع imports من `@supabase/supabase-js` و `@supabase/ssr` قد تم حذفها
- [ ] جميع استعلامات قاعدة البيانات تستخدم Prisma
- [ ] ملف `src/lib/prisma.ts` موجود ويعمل
- [ ] جميع ملفات actions قد تم تحديثها
- [ ] جميع ملفات API routes قد تم تحديثها
- [ ] جميع ملفات app/ قد تم تحديثها
- [ ] جميع ملفات components/ قد تم تحديثها
- [ ] `npm run typecheck` يمر بدون errors
- [ ] `npm run lint` يمر بدون errors
- [ ] `npm run build` يعمل بنجاح
- [ ] جميع اختبارات integration تمر
- [ ] backup لقاعدة بيانات Supabase لا يزال موجود
- [ ] commit جميع التغييرات في Git

## ⏱️ الوقت المتوقع

| Task | الوقت |
|------|-------|
| إنشاء prisma.ts | 15 دقيقة |
| حذف مجلد supabase | 10 دقائق |
| تحديث middleware.ts | 30 دقيقة |
| تحديث lib/workspace.ts | 30 دقيقة |
| تحديث lib/platform.ts | 15 دقيقة |
| تحديث lib/payments/paymob.ts | 15 دقيقة |
| تحديث lib/actions/admin.ts | 2-3 ساعات |
| تحديث lib/actions/members.ts | 1-2 ساعة |
| تحديث lib/actions/auth.ts | 30 دقيقة |
| تحديث جميع ملفات actions الأخرى (20+ ملف) | 4-6 ساعات |
| تحديث جميع ملفات API routes | 2-3 ساعات |
| تحديث جميع ملفات app/ | 2-3 ساعات |
| تحديث جميع ملفات components/ | 1-2 ساعة |
| حذف dependencies | 10 دقائق |
| اختبار TypeScript | 30 دقيقة |
| **الإجمالي** | **8-12 ساعة** |

## 🔗 المرحلة التالية

**المرحلة التالية:** [Phase 4: Custom Auth](PHASE-04-custom-auth.md)

**أول خطوة:** إنشاء نظام authentication جديد باستخدام Prisma

**Prerequisites من هذه المرحلة:**
- جميع ملفات الكود تستخدم Prisma بدلاً من Supabase
- TypeScript check يمر بدون errors
- جميع استعلامات قاعدة البيانات تعمل
- نظام sessions الجديد يعمل