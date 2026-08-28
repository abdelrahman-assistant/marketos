# Phase 6: Data Migration

## 📋 نظرة عامة

هذه المرحلة هي **نقل البيانات من Supabase إلى PostgreSQL الجديد**. هذه مرحلة حاسمة يجب القيام بها بعناية لتجنب فقدان أي بيانات.

في هذه المرحلة، سنقوم:
- أخذ backup كامل لقاعدة بيانات Supabase
- نقل البيانات إلى PostgreSQL الجديد
- التحقق من سلامة البيانات
- تطبيق migrations إذا لزم الأمر

## 🎯 الهدف من المرحلة

بنهاية هذه المرحلة، يجب أن يكون:
1. جميع البيانات من Supabase قد تم نقلها إلى PostgreSQL
2. جميع العلاقات بين الجداول تعمل بشكل صحيح
3. جميع البيانات سليمة وغير مفقودة
4. التطبيق يعمل مع البيانات الجديدة

## ✅ Prerequisites

- [ ] Phase 1: Infrastructure Setup مكتملة
- [ ] Phase 2: Prisma Schema مكتملة
- [ ] Phase 3: Replace Supabase Client مكتملة
- [ ] Phase 4: Custom Auth مكتملة
- [ ] Phase 5: Docker Configuration مكتملة
- [ ] Docker containers تعمل
- [ ] PostgreSQL جاهز
- [ ] backup كامل لقاعدة بيانات Supabase
- [ ] جميع ملفات الكود تعمل بدون errors

**التحقق من prerequisites:**
```bash
# التحقق من أن Docker يعمل
docker-compose ps

# التحقق من أن PostgreSQL يعمل
docker-compose exec db psql -U postgres -d marketos -c "SELECT 1;"

# التحقق من أن Prisma يعمل
npx prisma validate
npx prisma generate
```

## 📦 المخرجات المتوقعة (Deliverables)

### الملفات الجديدة

| الملف | الغرض |
|-------|--------|
| `scripts/migrate-supabase-to-postgres.js` | script لنقل البيانات |
| `scripts/verify-migration.js` | script للتحقق من البيانات |
| `backups/supabase_backup_YYYYMMDD.sql` | backup لقاعدة بيانات Supabase |

### الملفات المعدلة

| الملف | التعديل |
|-------|---------|
| لا يوجد | لا يوجد ملفات معدلة في هذه المرحلة |

### الملفات المحذوفة

| الملف | السبب |
|-------|--------|
| لا يوجد | لا يوجد ملفات محذوفة في هذه المرحلة |

## 🔧 خطوات التنفيذ

### الخطوة 6.1: أخذ Backup كامل من Supabase

**الوصف:** أخذ backup كامل لقاعدة بيانات Supabase قبل البدء في migration.

**الطريقة 1: باستخدام pg_dump**
```bash
# من جهازك المحلي
pg_dump -h YOUR_SUPABASE_URL -U postgres -d postgres -n public > backups/supabase_backup_$(date +%Y%m%d_%H%M%S).sql
```

**الطريقة 2: باستخدام Supabase CLI**
```bash
# تثبيت Supabase CLI
npm install -g supabase

# تسجيل الدخول
supabase login

# أخذ backup
supabase db dump --db-url postgresql://postgres:YOUR_PASSWORD@YOUR_SUPABASE_URL:5432/postgres > backups/supabase_backup_$(date +%Y%m%d_%H%M%S).sql
```

**الطريقة 3: باستخدام Supabase Dashboard**
1. اذهب إلى https://app.supabase.com/
2. اختر مشروعك
3. اذهب إلى Table Editor
4. انقر على "Export" أو "Download as SQL"

**ملاحظات:**
- تأكد من أن backup يحتوي على جميع tables
- تأكد من أن backup يحتوي على جميع data
- احفظ backup في مكان آمن
- لا تحذف backup حتى بعد الانتهاء من migration

### الخطوة 6.2: إنشاء مجلد backups

**الوصف:** إنشاء مجلد لحفظ backups.

**الكود:**
```bash
mkdir -p backups
mkdir -p scripts
```

### الخطوة 6.3: استرجاع البيانات من Supabase إلى PostgreSQL

**الخيار A: استرجاع مباشر باستخدام pg_dump (مفضل)**

**الوصف:** استرجاع البيانات مباشرة من Supabase إلى PostgreSQL.

**الخطوات:**

1. أخذ backup من Supabase:
   ```bash
   pg_dump -h YOUR_SUPABASE_URL -U postgres -d postgres -n public > backups/supabase_dump.sql
   ```

2. تعديل backup file:
   - حذف جميع references إلى extensions غير موجودة
   - تعديل names إذا لزم الأمر
   - حذف جميع CREATE DATABASE statements

3. استرجاع إلى PostgreSQL:
   ```bash
   # نسخ backup إلى container
   docker cp backups/supabase_dump.sql marketos-db:/tmp/dump.sql
   
   # استرجاع
   docker exec -it marketos-db psql -U postgres -d marketos -f /tmp/dump.sql
   ```

**الخيار B: استرجاع يدوي باستخدام script**

**الوصف:** إنشاء script لنقل البيانات من Supabase إلى PostgreSQL.

**الكود:**
```javascript
// scripts/migrate-supabase-to-postgres.js
const { createClient: createSupabaseClient } = require('@supabase/supabase-js')
const { PrismaClient } = require('@prisma/client')

// Supabase configuration
const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

// PostgreSQL configuration
const prisma = new PrismaClient()

async function migrate() {
  console.log('🚀 Starting migration from Supabase to PostgreSQL...')

  // Create Supabase client with service role
  const supabase = createSupabaseClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })

  // Migration functions for each table
  const migrations = [
    { name: 'profiles', migrate: () => migrateProfiles(supabase) },
    { name: 'workspaces', migrate: () => migrateWorkspaces(supabase) },
    { name: 'workspace_members', migrate: () => migrateWorkspaceMembers(supabase) },
    { name: 'content', migrate: () => migrateContent(supabase) },
    { name: 'strategy', migrate: () => migrateStrategy(supabase) },
    { name: 'strategy_templates', migrate: () => migrateStrategyTemplates(supabase) },
    { name: 'planning_documents', migrate: () => migratePlanningDocuments(supabase) },
    { name: 'planning_items', migrate: () => migratePlanningItems(supabase) },
    { name: 'calendar_events', migrate: () => migrateCalendarEvents(supabase) },
    { name: 'subscriptions', migrate: () => migrateSubscriptions(supabase) },
    { name: 'payments', migrate: () => migratePayments(supabase) },
    { name: 'media', migrate: () => migrateMedia(supabase) },
    { name: 'swot_cards', migrate: () => migrateSwotCards(supabase) },
    { name: 'tasks', migrate: () => migrateTasks(supabase) },
    { name: 'campaigns', migrate: () => migrateCampaigns(supabase) },
    { name: 'connected_accounts', migrate: () => migrateConnectedAccounts(supabase) },
    { name: 'fcm_tokens', migrate: () => migrateFcmTokens(supabase) },
    { name: 'publish_logs', migrate: () => migratePublishLogs(supabase) },
    { name: 'ai_usage_logs', migrate: () => migrateAiUsageLogs(supabase) },
    { name: 'system_settings', migrate: () => migrateSystemSettings(supabase) },
    { name: 'admin_audit_log', migrate: () => migrateAdminAuditLog(supabase) },
    { name: 'admin_user_notes', migrate: () => migrateAdminUserNotes(supabase) },
    { name: 'referrals', migrate: () => migrateReferrals(supabase) },
  ]

  // Run migrations
  for (const migration of migrations) {
    try {
      console.log(`📦 Migrating ${migration.name}...`)
      await migration.migrate()
      console.log(`✅ Migrated ${migration.name}`)
    } catch (error) {
      console.error(`❌ Failed to migrate ${migration.name}:`, error)
    }
  }

  console.log('🎉 Migration completed!')
}

// Example migration function
async function migrateProfiles(supabase) {
  const { data, error } = await supabase.from('profiles').select('*')
  
  if (error) throw error
  
  for (const profile of data) {
    await prisma.profile.upsert({
      where: { userId: profile.id },
      update: {},
      create: {
        userId: profile.id,
        displayName: profile.display_name,
        avatarUrl: profile.avatar_url,
        bio: profile.bio,
        phone: profile.phone,
        isAdmin: profile.is_admin || false,
        createdAt: new Date(profile.created_at),
        updatedAt: new Date(profile.updated_at),
      },
    })
  }
}

// Add similar functions for all other tables
// ... (all other migration functions)

migrate()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

**ملاحظات:**
- هذا script يأخذ بيانات من Supabase ويضعها في PostgreSQL
- يجب إنشاء function لكل جدول
- يجب التعامل مع relations بشكل صحيح
- يجب التعامل مع timestamps

**الخيار C: استخدام Prisma DB Push (إذا كانت schema متطابقة)**

**الوصف:** إذا كانت schema متطابقة تماماً، يمكن استخدام Prisma DB Push.

**الخطوات:**

1. أخذ backup من Supabase
2. استرجاع إلى PostgreSQL
3. تشغيل:
   ```bash
   npx prisma db push
   ```

**ملاحظات:**
- هذه الطريقة قد لا تعمل إذا كانت هناك اختلافات في schema
- قد تفقد بعض البيانات إذا كانت هناك اختلافات

### الخطوة 6.4: تطبيق Prisma Migrations

**الوصف:** تطبيق migrations على قاعدة البيانات الجديدة.

**الكود:**
```bash
# إذا كنت تستخدم Docker
npm run db:migrate

# أو
npx prisma migrate dev --name supabase-migration
```

**ملاحظات:**
- إذا كانت قاعدة البيانات فارغة، سيقوم Prisma بإنشاء جميع tables
- إذا كانت قاعدة البيانات تحتوي على بيانات، سيحاول Prisma مطابقة schema
- قد تحتاج إلى استخدام `--force` إذا كانت هناك مشاكل

### الخطوة 6.5: إنشاء Script للتحقق من البيانات

**الوصف:** إنشاء script للتحقق من أن جميع البيانات قد تم نقلها بشكل صحيح.

**الكود:**
```javascript
// scripts/verify-migration.js
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function verify() {
  console.log('🔍 Verifying migration...')

  const checks = [
    { name: 'Users', check: () => verifyTable('User') },
    { name: 'Profiles', check: () => verifyTable('Profile') },
    { name: 'Workspaces', check: () => verifyTable('Workspace') },
    { name: 'Workspace Members', check: () => verifyTable('WorkspaceMember') },
    { name: 'Content', check: () => verifyTable('Content') },
    { name: 'Strategies', check: () => verifyTable('Strategy') },
    { name: 'Subscriptions', check: () => verifyTable('Subscription') },
    { name: 'Payments', check: () => verifyTable('Payment') },
    { name: 'Media', check: () => verifyTable('Media') },
    { name: 'Calendar Events', check: () => verifyTable('CalendarEvent') },
    { name: 'Planning Documents', check: () => verifyTable('PlanningDocument') },
    { name: 'Planning Items', check: () => verifyTable('PlanningItem') },
    { name: 'SWOT Cards', check: () => verifyTable('SwotCard') },
    { name: 'Tasks', check: () => verifyTable('Task') },
    { name: 'Campaigns', check: () => verifyTable('Campaign') },
    { name: 'Connected Accounts', check: () => verifyTable('ConnectedAccount') },
    { name: 'FCM Tokens', check: () => verifyTable('FcmToken') },
    { name: 'Publish Logs', check: () => verifyTable('PublishLog') },
    { name: 'AI Usage Logs', check: () => verifyTable('AiUsageLog') },
    { name: 'System Settings', check: () => verifyTable('SystemSetting') },
    { name: 'Admin Audit Log', check: () => verifyTable('AdminAuditEntry') },
    { name: 'Admin User Notes', check: () => verifyTable('AdminUserNote') },
    { name: 'Referrals', check: () => verifyTable('Referral') },
  ]

  for (const check of checks) {
    try {
      await check.check()
      console.log(`✅ ${check.name} verified`)
    } catch (error) {
      console.error(`❌ ${check.name} verification failed:`, error.message)
    }
  }

  // Verify relationships
  await verifyRelationships()

  console.log('🎉 Verification completed!')
}

async function verifyTable(modelName) {
  const model = prisma[modelName.toLowerCase()]
  if (!model) {
    throw new Error(`Model ${modelName} not found`)
  }

  const count = await model.count()
  console.log(`  ${modelName}: ${count} records`)
  
  if (count === 0) {
    console.warn(`  ⚠️  ${modelName} is empty`)
  }
}

async function verifyRelationships() {
  console.log('\n🔗 Verifying relationships...')

  // Example: Verify that all workspaces have owners
  const workspacesWithoutOwner = await prisma.workspace.count({
    where: { ownerId: null },
  })
  
  if (workspacesWithoutOwner > 0) {
    console.error(`❌ Found ${workspacesWithoutOwner} workspaces without owner`)
  } else {
    console.log('✅ All workspaces have owners')
  }

  // Example: Verify that all workspace members have workspaces
  const membersWithoutWorkspace = await prisma.workspaceMember.count({
    where: { workspaceId: null },
  })
  
  if (membersWithoutWorkspace > 0) {
    console.error(`❌ Found ${membersWithoutWorkspace} workspace members without workspace`)
  } else {
    console.log('✅ All workspace members have workspaces')
  }

  // Add more relationship checks as needed
}

verify()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

**ملاحظات:**
- هذا script يتحقق من عدد السجلات في كل جدول
- يتحقق من أن جميع relations تعمل بشكل صحيح
- يمكن إضافة المزيد من التحققات حسب الحاجة

### الخطوة 6.6: تشغيل Script التحقق

**الوصف:** تشغيل script التحقق من البيانات.

**الكود:**
```bash
node scripts/verify-migration.js
```

**ملاحظات:**
- يجب أن يكون جميع tables تحتوي على البيانات المتوقعة
- يجب أن تكون جميع relations تعمل بشكل صحيح
- إذا كان هناك أي problems، يجب إصلاحها قبل الاستمرار

### الخطوة 6.7: إصلاح أي مشاكل

**الوصف:** إصلاح أي مشاكل في البيانات.

**مشاكل شائعة:**

1. **Missing data**: بعض البيانات لم يتم نقلها
   - حل: إعادة تشغيل script migration
   - أو نقل البيانات يدوياً

2. **Type mismatches**: أنواع البيانات غير متطابقة
   - حل: تعديل schema أو تحويل البيانات

3. **Constraint violations**: قيود غير متحققة
   - حل: حذف القيود مؤقتاً، ثم إعادة تطبيقها

4. **Relation problems**: relations غير صحيحة
   - حل: تصحيح IDs في البيانات

5. **Duplicate data**: بيانات مكررة
   - حل: حذف البيانات المكررة

### الخطوة 6.8: أخذ Backup من PostgreSQL الجديد

**الوصف:** أخذ backup من PostgreSQL الجديد بعد migration.

**الكود:**
```bash
# من داخل container
docker exec marketos-db pg_dump -U postgres -d marketos > backups/postgres_backup_$(date +%Y%m%d_%H%M%S).sql

# أو من خارج container
pg_dump -h localhost -U postgres -d marketos > backups/postgres_backup_$(date +%Y%m%d_%H%M%S).sql
```

**ملاحظات:**
- تأكد من أن backup يحتوي على جميع البيانات
- احفظ backup في مكان آمن
- لا تحذف backup حتى بعد التأكد من أن migration ناجح

## ⚠️ نقاط تحتاج انتباه

| المشكلة | السبب | الحل |
|---------|--------|------|
| **Data loss** | خطأ في script migration | أخذ backup قبل migration |
| **Type errors** | أنواع بيانات غير متطابقة | تصحيح schema أو تحويل البيانات |
| **Constraint errors** | قيود غير متحققة | حذف القيود مؤقتاً |
| **Relation errors** | IDs غير صحيحة | تصحيح IDs في البيانات |
| **Performance issues** | script migration بطيء | تحسين script أو استخدام batch processing |
| **Memory issues** | script يستهلك الكثير من memory | استخدام pagination أو streaming |
| **Connection issues** | اتصال بقاعدة البيانات فاشل | التحقق من connection strings |

## 🔄 Rollback Plan

إذا فشل migration:

1. **وقف التطبيق**
   ```bash
   docker-compose down
   ```

2. **استرجاع backup**
   ```bash
   # حذف قاعدة البيانات الحالية
   docker-compose down -v
   
   # إنشاء قاعدة بيانات جديدة
   docker-compose up -d db
   
   # استرجاع backup
   docker exec -i marketos-db psql -U postgres -d marketos < backups/supabase_backup.sql
   ```

3. **إعادة تشغيل التطبيق**
   ```bash
   docker-compose up -d
   ```

## 🧪 الاختبارات

### Unit Tests

لا يوجد unit tests لهذه المرحلة - إنها نقل بيانات.

### Integration Tests

**اختبار 1: التحقق من عدد السجلات**
```bash
# على Supabase
pg_dump -h YOUR_SUPABASE_URL -U postgres -d postgres -n public | grep "^INSERT" | wc -l

# على PostgreSQL
pg_dump -h localhost -U postgres -d marketos | grep "^INSERT" | wc -l
```

**اختبار 2: التحقق من بعض السجلات**
```bash
# التحقق من عدد المستخدمين
SUPABASE_COUNT=$(pg_dump -h YOUR_SUPABASE_URL -U postgres -d postgres -n public | grep "INSERT INTO \"profiles\"" | wc -l)
POSTGRES_COUNT=$(docker exec marketos-db psql -U postgres -d marketos -c "SELECT COUNT(*) FROM profiles;" | grep -v "count" | tr -d " ")

echo "Supabase profiles: $SUPABASE_COUNT"
echo "PostgreSQL profiles: $POSTGRES_COUNT"

if [ "$SUPABASE_COUNT" -eq "$POSTGRES_COUNT" ]; then
  echo "✅ Profile counts match"
else
  echo "❌ Profile counts don't match"
fi
```

### Manual Verification Steps

- [ ] تحقق من أن جميع tables موجودة:
  ```bash
  docker exec marketos-db psql -U postgres -d marketos -c "\dt"
  ```

- [ ] تحقق من عدد السجلات في كل جدول:
  ```bash
  docker exec marketos-db psql -U postgres -d marketos -c "\dt+"
  ```

- [ ] تحقق من بعض البيانات:
  ```bash
  docker exec marketos-db psql -U postgres -d marketos -c "SELECT * FROM users LIMIT 5;"
  ```

- [ ] تحقق من relations:
  ```bash
  docker exec marketos-db psql -U postgres -d marketos -c "
    SELECT u.id, u.email, w.id as workspace_id, w.name as workspace_name 
    FROM users u 
    JOIN workspaces w ON u.id = w.owner_id 
    LIMIT 5;
  "
  ```

- [ ] تشغيل script التحقق:
  ```bash
  node scripts/verify-migration.js
  ```

- [ ] تشغيل التطبيق والتحقق من أن البيانات تظهر:
  ```bash
  docker-compose up -d
  # فتح المتصفح والتحقق من البيانات
  ```

## ✔️ Definition of Done

- [ ] backup كامل لقاعدة بيانات Supabase موجود
- [ ] جميع البيانات قد تم نقلها إلى PostgreSQL
- [ ] جميع tables تحتوي على البيانات المتوقعة
- [ ] جميع relations تعمل بشكل صحيح
- [ ] script التحقق يمر بدون errors
- [ ] التطبيق يعمل مع البيانات الجديدة
- [ ] backup من PostgreSQL الجديد موجود
- [ ] جميع problems قد تم إصلاحها
- [ ] commit جميع التغييرات في Git

## ⏱️ الوقت المتوقع

| Task | الوقت |
|------|-------|
| أخذ backup من Supabase | 30 دقيقة |
| إنشاء scripts | 1 ساعة |
| نقل البيانات | 1-2 ساعة |
| تطبيق migrations | 30 دقيقة |
| التحقق من البيانات | 1 ساعة |
| إصلاح problems | 1-2 ساعة |
| أخذ backup جديد | 15 دقيقة |
| **الإجمالي** | **2-4 ساعات** |

## 🔗 المرحلة التالية

**المرحلة التالية:** [Phase 7: Testing](PHASE-07-testing.md)

**أول خطوة:** تشغيل جميع الاختبارات

**Prerequisites من هذه المرحلة:**
- جميع البيانات قد تم نقلها بنجاح
- جميع tables تحتوي على البيانات المتوقعة
- جميع relations تعمل بشكل صحيح
- التطبيق يعمل مع البيانات الجديدة