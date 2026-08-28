# Phase 2: Prisma Schema

## 📋 نظرة عامة

هذه المرحلة هي **نقل قاعدة البيانات من Supabase إلى Prisma**. سنقوم بتحديد جميع الجداول الموجودة في Supabase وإنشاء models مقابلة لها في Prisma schema. هذه المرحلة حاسمة لأن جميع الكود في المراحل اللاحقة يعتمد على schema صحيح وكامل.

في هذه المرحلة، سننقل:
- جميع الجداول من Supabase (50+ جدول)
- العلاقات بين الجداول
- القيود (constraints) مثل unique, required, etc.
- الفهرسات (indexes) لأداء أفضل

## 🎯 الهدف من المرحلة

بنهاية هذه المرحلة، يجب أن يكون لديك:
1. ملف `prisma/schema.prisma` كامل يحتوي على جميع models
2. القدرة على تشغيل `prisma generate` بنجاح
3. القدرة على فتح Prisma Studio والتحقق من schema
4. جميع العلاقات بين الجداول مضبوطة بشكل صحيح
5. ملف seed.ts لملء قاعدة البيانات ببيانات أولية

## ✅ Prerequisites

- [ ] Phase 1: Infrastructure Setup مكتملة
- [ ] Docker containers تعمل (خصوصاً PostgreSQL)
- [ ] القدرة على الاتصال بقاعدة البيانات
- [ ] backup كامل لقاعدة بيانات Supabase
- [ ] قائمة كاملة بجميع الجداول في Supabase
- [ ] فهم لعلاقات الجداول في Supabase

**التحقق من prerequisites:**
```bash
# التحقق من أن PostgreSQL يعمل
docker-compose ps

# التحقق من القدرة على الاتصال
docker-compose exec db psql -U postgres -d marketos -c "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';"

# التحقق من وجود Prisma CLI
npx prisma --version
```

## 📦 المخرجات المتوقعة (Deliverables)

### الملفات الجديدة

| الملف | الغرض |
|-------|--------|
| `prisma/schema.prisma` | ملف schema الرئيسي يحتوي على جميع models |
| `prisma/seed.ts` | script لملء قاعدة البيانات ببيانات أولية |

### الملفات المعدلة

| الملف | التعديل |
|-------|---------|
| `package.json` | إضافة `prisma` كـ devDependency (إذا لم يتم في Phase 1) |

### الملفات المحذوفة

| الملف | السبب |
|-------|--------|
| لا يوجد | لا يوجد ملفات محذوفة في هذه المرحلة |

## 🔧 خطوات التنفيذ

### الخطوة 2.1: تثبيت Prisma CLI

**الوصف:** تثبيت Prisma CLI إذا لم يتم في Phase 1.

**الكود:**
```bash
npm install prisma --save-dev
```

**ملاحظات:**
- سيقوم هذا بتثبيت Prisma CLI في node_modules/.bin/
- تأكد من أن version هو 5.7.0 أو أعلى
- التحقق:
  ```bash
  npx prisma --version
  ```

### الخطوة 2.2: تهئية Prisma

**الوصف:** تهئية Prisma في المشروع إذا لم يتم في Phase 1.

**الكود:**
```bash
npx prisma init
```

**ملاحظات:**
- سيطلب منك تحديد database provider - اختر PostgreSQL
- سيطلب منك URL لقاعدة البيانات - أدخل:
  ```
  postgresql://postgres:postgres@localhost:5432/marketos?schema=public
  ```
- إذا لم يسأل، تأكد من أن ملف schema.prisma يحتوي على:
  ```prisma
  datasource db {
    provider = "postgresql"
    url      = env("DATABASE_URL")
  }
  
  generator client {
    provider = "prisma-client-js"
  }
  ```

### الخطوة 2.3: إنشاء ملف schema.prisma الكامل

**الوصف:** إنشاء ملف schema.prisma مع جميع models من Supabase.

**الكود:**
أنشئ ملف `prisma/schema.prisma` بالمحتوى الكامل من ملف schema.prisma الذي تم إنشاؤه مسبقاً.

**ملاحظات:**
- جميع models مقسمة إلى أقسام منطقية (Auth, Workspace, Content, etc.)
- كل model يحتوي على:
  - جميع الحقول (fields) من Supabase
  - العلاقات (relations) الصحيحة
  - الفهرسات (indexes) لأداء أفضل
  - @map لربط اسم الجدول في قاعدة البيانات
- بعض الحقول تم تغيير نوعها ليتناسب مع Prisma:
  - `jsonb` → `Json`
  - `timestamp with time zone` → `DateTime`
  - `uuid` → `String` مع @default(cuid())

**التحقق من schema:**
```bash
# التحقق من syntax
npx prisma validate

# توليد client
npx prisma generate
```

### الخطوة 2.4: شرح decisions مهم في Schema

#### لماذا @default(cuid())؟
- Supabase يستخدم UUIDs كـ primary keys
- Prisma's `cuid()` يولد identifiers فريدة مشابهة ل UUIDs
- أفضل من `autoincrement` لأن:
  - لا يمكن تخمين IDs
  - آمن أكثر لأمان قاعدة البيانات
  - متوافق مع distributed systems

#### لماذا @updatedAt؟
- يتيح تحديث تلقائي ل timestamp عند أي تغيير في السجل
- مفيد للمزامنة والتاريخ

#### لماذا @index على العديد من الحقول؟
- تحسين أداء الاستعلامات (queries)
- خصوصاً للحقول المستخدمة في WHERE clauses
- مثال: index على `workspaceId` لأن معظم الاستعلامات ستستخدمه

#### لماذا Json instead of String؟
- العديد من الحقول في Supabase هي `jsonb`
- Prisma's `Json` type هو أفضل تمثيل لها
- يتيح حفظ واسترجاع data structured

### الخطوة 2.5: إنشاء ملف seed.ts

**الوصف:** إنشاء script لملء قاعدة البيانات ببيانات أولية.

**الكود:**
```typescript
// prisma/seed.ts
import { PrismaClient, type User, type Workspace, type Plan } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // 1. Create default admin user
  const adminPassword = await bcrypt.hash('admin123', 12)
  const adminUser: User = await prisma.user.upsert({
    where: { email: 'admin@marktos.online' },
    update: {},
    create: {
      email: 'admin@marktos.online',
      passwordHash: adminPassword,
      displayName: 'Admin User',
      isAdmin: true,
      emailVerified: true,
      metadata: { display_name: 'Admin User', is_admin: true },
    },
  })

  // 2. Create default plans
  const plans: Plan[] = await Promise.all([
    prisma.plan.upsert({
      where: { name: 'free' },
      update: {},
      create: {
        name: 'free',
        description: 'Free plan with basic features',
        price: 0,
        currency: 'EGP',
        interval: 'month',
        isActive: true,
        sortOrder: 0,
        features: {
          workspaces: 1,
          content: 10,
          strategies: 5,
          aiFeatures: false,
        },
      },
    }),
    prisma.plan.upsert({
      where: { name: 'starter' },
      update: {},
      create: {
        name: 'starter',
        description: 'Starter plan for small teams',
        price: 300,
        currency: 'EGP',
        interval: 'month',
        isActive: true,
        sortOrder: 1,
        features: {
          workspaces: 3,
          content: 50,
          strategies: 20,
          aiFeatures: true,
          aiTokens: 10000,
        },
      },
    }),
    prisma.plan.upsert({
      where: { name: 'pro' },
      update: {},
      create: {
        name: 'pro',
        description: 'Professional plan for growing teams',
        price: 600,
        currency: 'EGP',
        interval: 'month',
        isActive: true,
        sortOrder: 2,
        features: {
          workspaces: 10,
          content: 200,
          strategies: 100,
          aiFeatures: true,
          aiTokens: 50000,
        },
      },
    }),
  ])

  console.log('✅ Created plans:', plans.map(p => p.name))

  // 3. Create admin workspace
  const adminWorkspace: Workspace = await prisma.workspace.upsert({
    where: { slug: 'admin-workspace' },
    update: {},
    create: {
      name: 'Admin Workspace',
      slug: 'admin-workspace',
      description: 'Default workspace for admin user',
      ownerId: adminUser.id,
      settings: {
        theme: 'dark',
        language: 'en',
      },
    },
  })

  // 4. Create workspace member for admin
  await prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: adminWorkspace.id,
        userId: adminUser.id,
      },
    },
    update: {},
    create: {
      workspaceId: adminWorkspace.id,
      userId: adminUser.id,
      email: adminUser.email,
      role: 'admin',
      invitedBy: adminUser.id,
      invitedAt: new Date(),
      acceptedAt: new Date(),
    },
  })

  // 5. Create admin profile
  await prisma.profile.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      displayName: adminUser.displayName || 'Admin User',
      avatarUrl: null,
      isAdmin: true,
    },
  })

  // 6. Create system settings
  await prisma.systemSetting.upsert({
    where: { key: 'platform.name' },
    update: {},
    create: {
      key: 'platform.name',
      value: { en: 'MarketOS', ar: 'ماركت أو إس' },
    },
  })

  await prisma.systemSetting.upsert({
    where: { key: 'platform.description' },
    update: {},
    create: {
      key: 'platform.description',
      value: { en: 'All-in-one marketing platform', ar: 'منصة تسويق شاملة' },
    },
  })

  console.log('✅ Created system settings')

  // 7. Create sample subscription for admin
  await prisma.subscription.upsert({
    where: { id: crypto.randomUUID() },
    update: {},
    create: {
      userId: adminUser.id,
      planId: plans.find(p => p.name === 'pro')!.id,
      status: 'active',
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      amountEgp: 600,
      paymentProvider: 'manual',
    },
  })

  console.log('✅ Created sample subscription for admin')

  console.log('🎉 Seeding completed!')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

**ملاحظات:**
- هذا الملف ينشئ:
  - مستخدم admin افتراضي
  - 3 خطط (free, starter, pro)
  - workspace افتراضي للمستخدم admin
  - إعدادات النظام الأساسية
  - اشتراك افتراضي للمستخدم admin
- كلمة مرور المستخدم admin هي `admin123` (في بيئة التطوير فقط)
- يجب تغييرها في بيئة الإنتاج

**التحقق:**
```bash
# تشغيل seed
npm run db:seed
```

### الخطوة 2.6: تطبيق Schema على قاعدة البيانات

**الوصف:** تطبيق schema على قاعدة البيانات باستخدام Prisma migrations.

**الكود:**
```bash
# توليد migration
npx prisma migrate dev --name init
```

**ملاحظات:**
- سيقوم هذا بإنشاء:
  - مجلد `prisma/migrations/` مع migration الأول
  - تطبيق migration على قاعدة البيانات
- إذا كان هناك error، قد تحتاج إلى:
  ```bash
  # حذف قاعدة البيانات الحالية
  docker-compose down -v
  docker-compose up -d db
  
  # ثم حاول مرة أخرى
  npx prisma migrate dev --name init
  ```

### الخطوة 2.7: توليد Prisma Client

**الوصف:** توليد Prisma Client بعد تطبيق schema.

**الكود:**
```bash
npx prisma generate
```

**ملاحظات:**
- سيقوم هذا بإنشاء:
  - `node_modules/@prisma/client/` - client generated
  - `node_modules/.prisma/client/` - types generated
- يجب تشغيل هذا بعد أي تغيير في schema

### الخطوة 2.8: فتح Prisma Studio

**الوصف:** فتح Prisma Studio للتأكد من schema.

**الكود:**
```bash
npx prisma studio
```

**ملاحظات:**
- سيفتح على http://localhost:5555
- تحقق من:
  - جميع tables موجودة
  - جميع relations صحيحة
  - يمكنك إضافة وتعديل وحذف البيانات

## ⚠️ نقاط تحتاج انتباه

| المشكلة | السبب | الحل |
|---------|--------|------|
| **Migration fails** | قاعدة البيانات تحتوي على بيانات غير متوافقة | حذف قاعدة البيانات وبدء من جديد |
| **Relation errors** | علاقة غير صحيحة في schema | تصحيح relation في schema.prisma |
| **Type mismatch** | نوع بيانات غير متوافق | تصحيح type في schema |
| **Unique constraint violation** | بيانات مكررة | حذف البيانات المكررة أو تعديل schema |
| **Prisma generate fails** | error في schema | تصحيح syntax errors في schema |
| **Connection refused** | قاعدة البيانات غير تعمل | التحقق من أن PostgreSQL يعمل |
| **Authentication errors** | بيانات اعتماد غير صحيحة | التحقق من DATABASE_URL |

## 🧪 الاختبارات

### Unit Tests

**اختبار 1: التحقق من Prisma Client**
```typescript
// __tests__/prisma.test.ts
import { prisma } from '@/lib/prisma'
import { expect, test } from 'vitest'

test('Prisma client is defined', () => {
  expect(prisma).toBeDefined()
})

test('Can connect to database', async () => {
  const result = await prisma.$queryRaw`SELECT 1`
  expect(result).toEqual([{ '?column?': 1 }])
})
```

### Integration Tests

**اختبار 2: التحقق من جميع Models**
```typescript
// __tests__/prisma-models.test.ts
import { prisma } from '@/lib/prisma'
import { expect, test, describe, beforeAll, afterAll } from 'vitest'

describe('Prisma Models', () => {
  beforeAll(async () => {
    // Clean database
    await prisma.$executeRaw`TRUNCATE TABLE "User" CASCADE`
  })

  afterAll(async () => {
    // Clean up
    await prisma.$executeRaw`TRUNCATE TABLE "User" CASCADE`
  })

  test('User model works', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        displayName: 'Test User',
      },
    })
    
    expect(user.id).toBeDefined()
    expect(user.email).toBe('test@example.com')
    expect(user.displayName).toBe('Test User')
    
    // Clean up
    await prisma.user.delete({ where: { id: user.id } })
  })

  test('Workspace model works', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'workspace-test@example.com',
        displayName: 'Workspace Test User',
      },
    })
    
    const workspace = await prisma.workspace.create({
      data: {
        name: 'Test Workspace',
        slug: 'test-workspace',
        ownerId: user.id,
      },
    })
    
    expect(workspace.id).toBeDefined()
    expect(workspace.name).toBe('Test Workspace')
    expect(workspace.ownerId).toBe(user.id)
    
    // Clean up
    await prisma.workspace.delete({ where: { id: workspace.id } })
    await prisma.user.delete({ where: { id: user.id } })
  })

  test('WorkspaceMember model works', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'member-test@example.com',
        displayName: 'Member Test User',
      },
    })
    
    const workspace = await prisma.workspace.create({
      data: {
        name: 'Member Test Workspace',
        slug: 'member-test-workspace',
        ownerId: user.id,
      },
    })
    
    const member = await prisma.workspaceMember.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        email: user.email,
        role: 'admin',
        invitedBy: user.id,
        invitedAt: new Date(),
        acceptedAt: new Date(),
      },
    })
    
    expect(member.id).toBeDefined()
    expect(member.workspaceId).toBe(workspace.id)
    expect(member.userId).toBe(user.id)
    expect(member.role).toBe('admin')
    
    // Clean up
    await prisma.workspaceMember.delete({ where: { id: member.id } })
    await prisma.workspace.delete({ where: { id: workspace.id } })
    await prisma.user.delete({ where: { id: user.id } })
  })
})
```

### Manual Verification Steps

- [ ] تحقق من أن جميع tables موجودة في Prisma Studio
- [ ] تحقق من أن جميع relations تعمل بشكل صحيح
- [ ] حاول إضافة سجل في كل جدول
- [ ] حاول تعديل سجل في كل جدول
- [ ] حاول حذف سجل في كل جدول
- [ ] تحقق من أن cascade delete يعمل
- [ ] تحقق من أن unique constraints تعمل
- [ ] تحقق من أن required fields تعمل

**أوامر التحقق:**
```bash
# التحقق من جميع tables
npx prisma db execute --stdin << 'EOF'
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
EOF

# التحقق من عدد السجلات في كل جدول
npx prisma db execute --stdin << 'EOF'
SELECT table_name, (xpath('/row/cnt/text()', query_to_xml(format('SELECT COUNT(*) AS cnt FROM %I.%I', table_schema, table_name), false, true, '')))[1]::text::int AS count
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
EOF

# التحقق من relations
npx prisma db execute --stdin << 'EOF'
SELECT 
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM 
    information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu 
      ON tc.constraint_name = kcu.constraint_name
    JOIN information_schema.constraint_column_usage AS ccu 
      ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY';
EOF
```

## ✔️ Definition of Done

- [ ] ملف `prisma/schema.prisma` كامل ومفصل
- [ ] جميع الجداول من Supabase قد تم نقلها
- [ ] جميع العلاقات بين الجداول مضبوطة بشكل صحيح
- [ ] جميع الفهرسات (indexes) مضبوطة لأداء أفضل
- [ ] `npx prisma validate` يعمل بدون errors
- [ ] `npx prisma generate` يعمل بدون errors
- [ ] `npx prisma migrate dev` يعمل بدون errors
- [ ] Prisma Studio يفتح ويعمل بشكل صحيح
- [ ] ملف `prisma/seed.ts` ينشئ بيانات أولية صحيحة
- [ ] جميع اختبارات integration تمر
- [ ] backup لقاعدة بيانات Supabase لا يزال موجود
- [ ] commit جميع التغييرات في Git

## ⏱️ الوقت المتوقع

| Task | الوقت |
|------|-------|
| تثبيت Prisma CLI | 15 دقيقة |
| تهئية Prisma | 15 دقيقة |
| إنشاء schema.prisma | 2-3 ساعات |
| إنشاء seed.ts | 30 دقيقة |
| تطبيق migrations | 30 دقيقة |
| توليد client | 15 دقيقة |
| التحقق من schema | 1 ساعة |
| الاختبارات | 1 ساعة |
| **الإجمالي** | **4-6 ساعات** |

## 🔗 المرحلة التالية

**المرحلة التالية:** [Phase 3: Replace Supabase Client](PHASE-03-replace-supabase-client.md)

**أول خطوة:** استبدال جميع imports من `@/lib/supabase/*` ب imports من `@/lib/prisma`

**Prerequisites من هذه المرحلة:**
- ملف schema.prisma كامل وصحيح
- Prisma Client يعمل ويولّد بنجاح
- قاعدة البيانات تحتوي على جميع tables اللازمة
- جميع relations تعمل بشكل صحيح