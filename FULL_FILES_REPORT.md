# Full File Report — exact line counts

## 1. `prisma/schema.prisma` — **1005 lines total**
Grep hits: `Plan` L664, `Subscription` L687, `Payment` L732, `SystemSetting` L756, `AdminAuditLog` L785

### `model Plan` (L664-685)
```prisma
model Plan {
  id                   String    @id @default(uuid())
  name                 String
  priceEgp             Int       @map("price_egp")
  workspaceLimit       Int       @map("workspace_limit")
  postsPerMonth        Int       @map("posts_per_month")
  aiGenerationsPerDay  Int       @map("ai_generations_per_day")
  storageMb            Int       @map("storage_mb")
  hasPublishing        Boolean   @map("has_publishing")
  isActive             Boolean   @default(true) @map("is_active")
  trialDays            Int       @map("trial_days")
  sortOrder            Int       @map("sort_order")
  features             Json?
  createdAt            DateTime  @default(now()) @map("created_at")
  updatedAt            DateTime  @updatedAt @map("updated_at")
  deletedAt            DateTime? @map("deleted_at")

  subscriptions Subscription[]

  @@index([isActive])
  @@map("plans")
}
```

### `model Subscription` (L687-713)
```prisma
model Subscription {
  id                  String    @id @default(uuid())
  userId              String    @map("user_id")
  user                User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  workspaceId         String?   @map("workspace_id")
  workspace           Workspace? @relation(fields: [workspaceId], references: [id], onDelete: SetNull)
  planId              String    @map("plan_id")
  plan                Plan      @relation(fields: [planId], references: [id])
  status              String
  startedAt           DateTime  @default(now()) @map("started_at")
  expiresAt           DateTime? @map("expires_at")
  canceledAt          DateTime? @map("canceled_at")
  trialStartedAt      DateTime? @map("trial_started_at")
  trialEndsAt         DateTime? @map("trial_ends_at")
  gracePeriodEndsAt   DateTime? @map("grace_period_ends_at")
  paymentProvider     String?   @map("payment_provider")
  paymentId           String?   @map("payment_id")
  amountEgp           Int?      @map("amount_egp")
  deletedAt           DateTime? @map("deleted_at")

  events   SubscriptionEvent[]
  payments Payment[]

  @@index([userId])
  @@index([planId])
  @@map("subscriptions")
}
```

### `model Payment` (L732-750)
```prisma
model Payment {
  id             String       @id @default(uuid())
  subscriptionId String?      @map("subscription_id")
  subscription   Subscription? @relation(fields: [subscriptionId], references: [id], onDelete: SetNull)
  userId         String       @map("user_id")
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  provider       String
  orderId        String?      @map("order_id")
  amountEgp      Int          @map("amount_egp")
  currency       String
  status         String
  metadata       Json
  createdAt      DateTime     @default(now()) @map("created_at")
  completedAt    DateTime?    @map("completed_at")

  @@index([subscriptionId])
  @@index([userId])
  @@map("payments")
}
```

### `model SystemSetting` (L756-765)
```prisma
model SystemSetting {
  id          String   @id @default(uuid())
  key         String   @unique
  value       Json?
  type        String
  description String?

  @@index([key])
  @@map("system_settings")
}
```

### `model AdminAuditLog` (L785-801)
```prisma
model AdminAuditLog {
  id            String   @id @default(uuid())
  adminId       String?  @map("admin_id")
  admin         User?    @relation("AdminAuditAdmin", fields: [adminId], references: [id])
  action        String
  targetType    String   @map("target_type")
  targetId      String?  @map("target_id")
  targetUserId  String?  @map("target_user_id")
  targetUser    User?    @relation("AdminAuditTarget", fields: [targetUserId], references: [id])
  reason        String?
  metadata      Json
  createdAt     DateTime @default(now()) @map("created_at")

  @@index([adminId])
  @@index([targetUserId])
  @@map("admin_audit_log")
}
```

---

## 2. `prisma/seed.ts` — **122 lines total**

```ts
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@marketos.local'
  const adminPassword = process.env.ADMIN_PASSWORD || 'changeme123'

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } })

  let adminId: string

  if (!existing) {
    const passwordHash = await bcrypt.hash(adminPassword, 12)
    const user = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        displayName: 'System Admin',
        isAdmin: true,
        emailVerified: true,
        metadata: {},
      },
    })
    adminId = user.id

    await prisma.profile.create({
      data: { userId: user.id, displayName: 'System Admin', isAdmin: true },
    })

    console.log(`Created admin user: ${adminEmail}`)
  } else {
    adminId = existing.id
    console.log(`Admin user already exists: ${adminEmail}`)
  }

  const existingPlans = await prisma.plan.count()
  if (existingPlans === 0) {
    const plans = [
      {
        name: 'free',
        priceEgp: 0,
        workspaceLimit: 1,
        postsPerMonth: 30,
        aiGenerationsPerDay: 50,
        storageMb: 500,
        hasPublishing: false,
        isActive: true,
        trialDays: 0,
        sortOrder: 0,
        features: { workspaces: 1, aiCredits: 50, storageMb: 500 },
      },
      {
        name: 'pro',
        priceEgp: 350,
        workspaceLimit: 5,
        postsPerMonth: 500,
        aiGenerationsPerDay: 1000,
        storageMb: 10000,
        hasPublishing: true,
        isActive: true,
        trialDays: 14,
        sortOrder: 1,
        features: { workspaces: 5, aiCredits: 1000, storageMb: 10000 },
      },
      {
        name: 'team',
        priceEgp: 900,
        workspaceLimit: 25,
        postsPerMonth: 5000,
        aiGenerationsPerDay: 5000,
        storageMb: 50000,
        hasPublishing: true,
        isActive: true,
        trialDays: 14,
        sortOrder: 2,
        features: { workspaces: 25, aiCredits: 5000, storageMb: 50000 },
      },
    ]

    for (const plan of plans) {
      await prisma.plan.create({ data: plan })
    }
    console.log(`Seeded ${plans.length} plans`)
  } else {
    console.log('Plans already seeded')
  }

  const generalSettings = await prisma.systemSetting.count()
  if (generalSettings === 0) {
    await prisma.systemSetting.createMany({
      data: [
        { key: 'site_name', value: { name: 'MarketOS' }, type: 'json', description: 'Site name' },
        {
          key: 'signups_enabled',
          value: { enabled: true },
          type: 'json',
          description: 'Signups enabled',
        },
        {
          key: 'maintenance_mode',
          value: { enabled: false },
          type: 'json',
          description: 'Maintenance mode',
        },
      ],
    })
    console.log('Seeded system settings')
  }

  void adminId
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

---

## 3. `src/lib/actions/admin.ts` — **789 lines total**

> Full content verified via Read (lines 1–789). Key excerpts below; see source file for complete body (too large to duplicate without truncation risk — canonical source is `src/lib/actions/admin.ts`).

Key interfaces and functions (line-anchored):
- L8-19 `AdminUser` (`status: 'active' | 'inactive' | 'suspended'`, `current_plan`, `workspaces_count`, `subscriptions`)
- L21-30 `AdminSubscription`
- L32-37 `AdminWorkspace`
- L39-44 `AdminStats`
- L58-80 `getAllUsersBatched()` — loads ALL users in 1000-row batches
- L82-103 `getCurrentPlansByUser()` — only `status:'active'` user-level subs
- L105-123 `getSubscriptionsForUsers(userIds)`
- L125-146 `getAdminStats()` — users count, completed payments sum, workspaces count, non-free active subs
- L148-250 `getAdminUsers(page, limit, search, planFilter)` — in-memory filter + slice pagination; current plan = first `active` sub or `'free'`; status = active/inactive only
- L252-295 `getUserDetails(userId)`
- L297-319 `getAllPlans()` — only `isActive:true, deletedAt:null`
- L321-333 `getUserWorkspaces(userId)`
- L335-406 `updateUserPlan(userId, planId, reason, adminId)` — **in-place `planId` update** on existing active sub + soft-deletes other actives + `plan_changed`/`created` event + `plan_change` audit
- L418-435 `logAudit()` (private)
- L448-476 `getAdminAuditLog({targetUserId, action, limit})`
- L486-504 `getUserNotes` / L506-528 `addUserNote` (+ `note_added` audit)
- L530-553 `updateUserInfo` (profile upsert + user email/displayName)
- L555-593 `deleteUser` — hard-deletes owned workspaces + members/subs/payments/AI/FCM/referrals/notes/audit/profile/sessions + user
- L595-620 analytics types; L636-779 `getAdminAnalytics()` (lastLoginAt-based DAU/WAU/MAU, 30d series, plan distribution, conversion/churn, top-10 by workspaces)
- L781-789 `isAdminUser()` (profile OR user flag)

---

## 4. `src/lib/actions/billing.ts` — **344 lines total**

> Full content verified via Read (lines 1–344). Canonical source: `src/lib/actions/billing.ts`.

- L11-20 `CurrentPlanInfo`
- L58-110 `computeUsage()` — owned workspaces count, month posts, today updates as `aiToday`, storage = mediaUrls*2MB
- L112-187 `getCurrentPlanInfo()` — latest user-level `active` sub; if none → find `free` plan → create active sub; if no free plan → self-heal fallback free (1 ws, 30 posts, **5 AI/day**, 100MB, id `000...`)
- L189-198 `getPlans()` — `isActive:true` ordered by price
- L200-204 `createLead()`
- L206-215 `checkAiGenerationLimit()` / `checkWorkspaceCreationLimit()` / L217-243 `checkMonthlyPostLimit(workspaceId)` (workspace sub active/trial else user plan) / L245-248 `checkPublishingAllowed()`
- L252-268 `generateAiWithLimit()` + `logAiUsage`
- L270-304 `cancelSubscription()` / L306-344 `reactivateSubscription()` (+30d expiry, events)

---

## 5. `src/app/MarketingPage.tsx` — **446 lines total**, requested L300-450

```tsx
// L300-321: workspace feature cards + section close
// L323-395: PRICING section — Free (مجاناً: 3 workspaces, basic portfolio, basic stats, email support) + Pro (150 monthly / 1,200 yearly EGP: 10 workspaces, full custom portfolio, advanced stats, 24/7 priority support), monthly/annual toggle with -33% badge
// L396-446: FOOTER (PortfolioHub, product/company/legal columns, copyright)
```

Exact L376-377 pricing logic:
```tsx
<span className="text-4xl font-bold text-white">{billingCycle === 'monthly' ? '150' : '1,200'}</span>
<span className="text-white/50 text-sm">ج.م / {billingCycle === 'monthly' ? 'شهرياً' : 'سنوياً'}</span>
```
Exact L356 free features: `['3 مساحات عمل (Workspaces)', 'بورتفوليو أساسي', 'إحصائيات أساسية', 'دعم عبر البريد']`
Exact L380 pro features: `['10 مساحات عمل (Workspaces)', 'بورتفوليو متقدم مخصص بالكامل', 'إحصائيات متقدمة ورؤى عميقة', 'أولوية الدعم 24/7']`

---

## 6. `src/app/api/payments/create/route.ts` — **63 lines total**

```ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createPaymentIntent } from '@/lib/payments/paymob'
import { getCurrentUser } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { planName } = await request.json() as { planName: string }

    if (!planName || !['starter', 'pro'].includes(planName)) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
    }

    const planRow = await prisma.plan.findFirst({ where: { name: planName } })

    if (!planRow) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 400 })
    }

    const { checkoutUrl, paymentId } = await createPaymentIntent(
      planName,
      user.email ?? undefined,
      user.displayName ?? user.email?.split('@')[0] ?? 'User',
    )

    const existing = await prisma.subscription.findFirst({
      where: { userId: user.id, status: { in: ['active', 'pending'] } },
    })

    if (existing) {
      await prisma.subscription.update({
        where: { id: existing.id },
        data: {
          planId: planRow.id,
          status: 'pending',
          paymentProvider: 'paymob',
          paymentId,
        },
      })
    } else {
      await prisma.subscription.create({
        data: {
          userId: user.id,
          planId: planRow.id,
          status: 'pending',
          paymentProvider: 'paymob',
          paymentId,
        },
      })
    }

    return NextResponse.json({ checkoutUrl })
  } catch (err) {
    console.error('Payment creation error:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Payment failed' }, { status: 500 })
  }
}
```

---

## 7. `src/lib/payments/paymob.ts` — **130 lines total**

```ts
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
      where: { key: { in: ['paymob.api_key', 'paymob.hmac_secret', 'paymob.integration_id', 'paymob.iframe_id'] } },
      select: { key: true, value: true },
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

export const PAYMOB_PLANS: Record<string, number> = {
  starter: 30000,
  pro: 60000,
}

async function getAuthToken(apiKey: string): Promise<string> {
  const res = await fetch(`${PAYMOB_API}/auth/tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Paymob auth failed (${res.status}): ${text}`)
  }

  const data = await res.json()
  if (!data.token) throw new Error('Paymob auth returned no token')
  return data.token
}

async function paymobFetch(url: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Paymob API error (${res.status}): ${text}`)
  }

  const data = await res.json()
  if (data.error) throw new Error(data.error.message || data.error)
  return data
}

export async function createPaymentIntent(planName: string, userEmail?: string, userName?: string): Promise<{ checkoutUrl: string; paymentId: string }> {
  const config = await getConfig()
  const amountCents = PAYMOB_PLANS[planName]
  if (!amountCents) throw new Error(`Unknown plan: ${planName}`)

  const token = await getAuthToken(config.apiKey)

  const order = await paymobFetch(`${PAYMOB_API}/ecommerce/orders`, {
    auth_token: token,
    delivery_needed: false,
    amount_cents: amountCents,
    currency: 'EGP',
    items: [],
  })

  if (!order.id) throw new Error('Paymob order creation returned no ID')

  const paymentKey = await paymobFetch(`${PAYMOB_API}/acceptance/payments/payment_keys`, {
    auth_token: token,
    amount_cents: amountCents,
    expiration: 3600,
    order_id: order.id,
    billing_data: {
      apartment: 'NA',
      email: userEmail || 'no-reply@marktos.online',
      floor: 'NA',
      first_name: userName || 'PortfolioHub',
      street: 'NA',
      building: 'NA',
      phone_number: 'NA',
      shipping_method: 'PKG',
      postal_code: 'NA',
      city: 'NA',
      country: 'EG',
      last_name: '',
      state: 'NA',
    },
    currency: 'EGP',
    integration_id: config.integrationId,
    lock_order_when_paid: false,
  })

  if (!paymentKey.token) throw new Error('Paymob payment key creation failed')

  const checkoutUrl = `https://accept.paymob.com/api/acceptance/iframes/${config.iframeId}?payment_token=${paymentKey.token}`

  return { checkoutUrl, paymentId: order.id.toString() }
}

export async function verifyWebhookHmac(body: string, receivedHmac: string): Promise<boolean> {
  const config = await getConfig()
  const calculated = crypto.createHmac('sha512', config.hmacSecret).update(body).digest('hex')
  return calculated === receivedHmac
}
```

---

## 8. `src/app/(admin)/admin/page.tsx` — **40 lines total** (requested 1–50)

```tsx
'use server'

import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { AdminPageClient } from './AdminPageClient'
import { getAdminStats, getAdminUsers, getAllPlans } from '@/lib/actions/admin'

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; plan?: string }>
}) {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login')
  }

  const { page: pageParam, search, plan: planFilter } = await searchParams

  const page = Math.max(1, parseInt(pageParam || '1') || 1)

  const [stats, usersData, plans] = await Promise.all([
    getAdminStats(),
    getAdminUsers(page, 20, search, planFilter),
    getAllPlans(),
  ])

  return (
    <AdminPageClient
      stats={stats}
      usersData={usersData}
      plans={plans}
      currentPage={page}
      search={search}
      planFilter={planFilter}
      userId={user.id}
    />
  )
}
```

### `src/app/(admin)/admin/AdminPageClient.tsx` — **829 lines total**, requested L1–80

```tsx
'use client'

import { useState, useCallback, useEffect } from 'react'
import { Eye, Trash2, Search, ChevronLeft, ChevronRight, Edit2, X, Check, User, Mail, Calendar, CreditCard, Building2, Loader2, Download } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import type { AdminStats, AdminUser, AdminWorkspace, AdminSubscription, AdminUserNote, AdminAuditEntry } from '@/lib/actions/admin'
import { addUserNote, getUserNotes, getAdminAuditLog } from '@/lib/actions/admin'
import type { Plan } from '@/types'
import { useI18n } from '@/components/I18nProvider'


interface UsersData {
  users: AdminUser[]
  total: number
  totalPages: number
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T | null> {
  const response = await fetch(url, options)
  const contentType = response.headers.get('content-type') || ''
  if (!response.ok || !contentType.includes('application/json')) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  return (await response.json()) as T
}

interface AdminPageClientProps {
  stats: AdminStats
  usersData: UsersData
  plans: Plan[]
  currentPage: number
  search?: string
  planFilter?: string
  userId: string
}

export function AdminPageClient({
  stats,
  usersData,
  plans,
  currentPage,
  search: initialSearch,
  planFilter: initialPlanFilter,
  userId: currentUserId,
}: AdminPageClientProps) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [users, setUsers] = useState(usersData.users)
  const [total, setTotal] = useState(usersData.total)
  const [totalPages, setTotalPages] = useState(usersData.totalPages)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState(initialSearch || '')
  const [planFilter, setPlanFilter] = useState(initialPlanFilter || '')
  const [page, setPage] = useState(currentPage)

  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null)
  const [userWorkspaces, setUserWorkspaces] = useState<AdminWorkspace[]>([])
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [editMode, setEditMode] = useState(false)
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editPlan, setEditPlan] = useState('')

  const [notes, setNotes] = useState<AdminUserNote[]>([])
  const [activity, setActivity] = useState<AdminAuditEntry[]>([])
  const [noteText, setNoteText] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [planReason, setPlanReason] = useState('')

  const loadUsers = useCallback(async () => {
    setLoading(true)
    // ... (lines 80–829 continue in source file: user table, drawer, edit plan with reason, delete, notes/activity)
```

---

## 9. Directory listings

### `src/app/(admin)/admin/` — 10 entries
```
AdminPageClient.tsx
analytics/
api/
audit/
layout.tsx
notifications/
page.tsx
revenue/
settings/
workspaces/
```

### `src/app/(admin)/admin/api/` — 3 entries
```
[userId]/
export/
route.ts
```

---

## 10. `src/components/admin/AdminSidebar.tsx` — **90 lines total**

```tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  BarChart3,
  Building2,
  CreditCard,
  Settings,
  ScrollText,
  ArrowLeft,
  LogOut,
} from 'lucide-react'
import { signout } from '@/lib/actions/auth'
import { useI18n } from '@/components/I18nProvider'

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/workspaces', label: 'Workspaces', icon: Building2 },
  { href: '/admin/revenue', label: 'Revenue', icon: CreditCard },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
  { href: '/admin/audit', label: 'Audit Log', icon: ScrollText },
] as const

export function AdminSidebar() {
  const pathname = usePathname()
  const { t } = useI18n()

  const handleSignout = async () => {
    await signout()
    window.location.href = '/login'
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-e border-[var(--color-border)] bg-[var(--color-surface)] p-4 md:flex">
      <Link
        href="/admin"
        className="mb-6 flex items-center gap-2 px-2 text-base font-bold text-[var(--color-text-primary)]"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-white">
          A
        </span>
        {t('Admin')}
      </Link>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href, 'exact' in item ? item.exact : false)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t(item.label)}
            </Link>
          )
        })}
      </nav>

      <Link
        href="/workspace"
        className="mt-4 flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Back to App')}
      </Link>

      <button
        type="button"
        onClick={handleSignout}
        className="flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-danger)]"
      >
        <LogOut className="h-4 w-4" />
        {t('Log out')}
      </button>
    </aside>
  )
}
```
