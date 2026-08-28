# Migration Plan: Supabase → PostgreSQL + Prisma + Docker

## الحالة الإجمالية

| Phase | الملف | الحالة | الوقت المتوقع |
|-------|-------|--------|---------------|
| 1 | [Infrastructure Setup](PHASE-01-infrastructure-setup.md) | ⏳ Pending | 2-4h |
| 2 | [Prisma Schema](PHASE-02-prisma-schema.md) | ⏳ Pending | 4-6h |
| 3 | [Replace Supabase Client](PHASE-03-replace-supabase-client.md) | ⏳ Pending | 8-12h |
| 4 | [Custom Auth](PHASE-04-custom-auth.md) | ⏳ Pending | 4-6h |
| 5 | [Docker Configuration](PHASE-05-docker-configuration.md) | ⏳ Pending | 2-4h |
| 6 | [Data Migration](PHASE-06-data-migration.md) | ⏳ Pending | 2-4h |
| 7 | [Testing](PHASE-07-testing.md) | ⏳ Pending | 8-12h |
| **Total** | | | **42-64h** |

## كيفية الاستخدام

### قبل البدء
1. اقرأ ملف `MIGRATION_PLAN.md` في جذر المشروع لفهم الصورة الكاملة
2. ابدأ من Phase 1 ولا تنتقل إلى Phase أخرى حتى تكتمل جميع معايير "Definition of Done"
3. استخدم جدول الحالة أعلاه لتتبع التقدم

### أثناء التنفيذ
1. اتبع خطوات التنفيذ في كل ملف Phase بالترتيب
2. نفذ أوامر التحقق بعد كل خطوة
3. سجل أي مشاكل أو ملاحظات في قسم "نقاط تحتاج انتباه" لكل Phase
4. لا تنتقل إلى الخطوة التالية حتى تتحقق من نجاح الخطوة الحالية

### بعد الانتهاء من كل Phase
1. نفذ جميع الاختبارات في ملف Phase
2. تحقق من جميع معايير "Definition of Done"
3. سجل الوقت الفعلي المستغرق مقارنةً بالتقدير
4. حدد أي تحسينات يمكن تطبيقها في المراحل المستقبلية

## Rollback Plan

### في حالة فشل أي Phase
1. **وقف العمل فوراً** - لا تستمر في التنفيذ
2. **استرجاع التغييرات** - استخدم git revert أو استرجاع يدوي
3. **تحليل السبب** - حدد سبب الفشل بدقة
4. **إصلاح أو تعديل** - إما إصلاح المشكلة أو تعديل الخطة
5. **إعادة الاختبار** - تأكد من أن المشكلة حلّت قبل الاستمرار

### Rollback لكل Phase

| Phase | Rollback Strategy |
|-------|-------------------|
| Phase 1 | حذف مجلد `docker/` و `prisma/` - لا يوجد تغييرات في الكود بعد |
| Phase 2 | حذف `prisma/` - لا يوجد تغييرات في الكود بعد |
| Phase 3 | استرجاع جميع التغييرات في `src/lib/actions/` و `src/middleware.ts` |
| Phase 4 | استرجاع جميع التغييرات في `src/lib/auth.ts` و `src/lib/actions/auth.ts` |
| Phase 5 | `docker-compose down -v` لحذف جميع containers و volumes |
| Phase 6 | استرجاع قاعدة البيانات من backup Supabase |
| Phase 7 | لا يوجد rollback - هذه المرحلة للتحقق فقط |

### Backup Critical Data

قبل البدء في أي Phase:
```bash
# Backup Supabase database
pg_dump -h YOUR_SUPABASE_URL -U postgres -d postgres -n public > backup_supabase_$(date +%Y%m%d_%H%M%S).sql

# Backup current code
 git add .
 git commit -m "Backup before migration - $(date)"
 git push origin backup/migration-start
```

## الاتصال بين المراحل

```mermaid
graph LR
    PHASE-01[Phase 1: Infrastructure] --> PHASE-02[Phase 2: Prisma Schema]
    PHASE-02 --> PHASE-03[Phase 3: Replace Client]
    PHASE-03 --> PHASE-04[Phase 4: Custom Auth]
    PHASE-04 --> PHASE-05[Phase 5: Docker Config]
    PHASE-05 --> PHASE-06[Phase 6: Data Migration]
    PHASE-06 --> PHASE-07[Phase 7: Testing]
```

## المسار السريع

إذا كنت تريد البدء فوراً:
1. اذهب إلى [Phase 1: Infrastructure Setup](PHASE-01-infrastructure-setup.md)
2. اتبع الخطوات حتى النهاية
3. انتقل إلى [Phase 2: Prisma Schema](PHASE-02-prisma-schema.md)
4. كرر حتى الانتهاء من جميع المراحل

## ملاحظات عامة

- **لا تقفز فوق المراحل** - كل Phase تعتمد على السابقة
- **لا تختصر الاختبارات** - كل اختبار مهم للتأكد من الجودة
- **سجل كل شيء** - حدد الوقت المستغرق، المشاكل، والحلول
- **اطلب المساعدة عند الحاجة** - بعض الخطوات قد تتطلب معرفة خاصة

---

*آخر تحديث: Thu Aug 27 2026*