# Arabic Localization Rules (READ FULLY)

You are localizing a Next.js SaaS (MarketOS / PortfolioHub) to Arabic. An i18n system already exists; your job is to WRAP every user-facing English string with the translation function. Do NOT edit the translation dictionaries.

## How the system works
- Client components call `const { t } = useI18n()` (import from `@/components/I18nProvider`).
- `t('English source text')` returns the Arabic translation when lang=ar, else returns the English source unchanged. English mode is NEVER broken by this.
- Async/server components call: `const lang = await getServerLang(); const t = makeServerT(lang);` (import both from `@/lib/i18n/server`). `makeServerT` works identically (English source -> Arabic).
- The Arabic map lives in `src/lib/i18n/phrases.ts` keyed by EXACT English source text. DO NOT edit phrases.ts, dictionary.ts, I18nProvider.tsx, or server.ts. You will report the (English, Arabic) pairs you wrap so the orchestrator can add them.

## What to wrap
Every user-facing English string: JSX text, `placeholder=`, `aria-label=`, `title=`, `alt=`, `<option>`/`<SelectItem>` text, nav labels, status/label maps, column headers, table cells that are static labels, empty-state messages, loading messages, toast messages, confirmation dialog text, validation messages, button text, badge text, tooltip text, breadcrumbs, tabs, pagination labels.

## How to wrap
1. JSX text: `<span>Hello</span>` -> `<span>{t('Hello')}</span>`. Text with a variable `Hello {name}` -> `t('Hello {name}', { name })` (preferred) OR `<>{t('Hello')} {name}</>`.
2. String-literal props: `placeholder="Search"` -> `placeholder={t('Search')}`; `aria-label="Close"` -> `aria-label={t('Close')}`; same for `title`, `alt`.
3. Static arrays/objects/maps of UI strings: wrap each value with `t('Exact English')`.
4. Dynamic messages in client event handlers: use the client `t` from useI18n. Messages built in async server components: use the server `t` from makeServerT.
5. Keep the EXACT English text as the key (only trim leading/trailing spaces). Do not alter the English wording.

## Client vs Server (IMPORTANT)
- Add `'use client'` at the very top of a file ONLY if you add `useI18n()` to it AND the file is NOT already a client component AND it does NOT do server-only work.
- A file does server-only work if it imports from `@/lib/supabase/server`, `next/headers`, or uses `await` with server data at the top level (server actions / data fetching). In that case do NOT add 'use client'; instead use the makeServerT pattern: inside the async function add `const lang = await getServerLang(); const t = makeServerT(lang);` (import `getServerLang, makeServerT` from `@/lib/i18n/server`). Replace all its user-facing strings with `t('English')`.
- If a file already has `'use client'`, just import useI18n and use it.

## Do NOT wrap
Brand name "PortfolioHub", other proper nouns that must stay, URLs, email addresses, code snippets, technical identifiers, DB column names, and user-generated content VALUES (e.g. an actual post title typed by a user). But wrap the UI LABELS around them. When unsure, wrap it — wrapping a non-user-facing string is harmless; leaving a user-facing one untranslated is a bug.

## Terminology (be consistent)
Tasks=المهام, Task=مهمة, Content=المحتوى, Media=الوسائط, SWOT=تحليل SWOT, Strategy=الاستراتيجية, Planning=التخطيط, Calendar=التقويم, Members=الأعضاء, Workspace=مساحة العمل, Settings=الإعدادات, Billing=الفوترة, Campaigns=الحملات, Status=الحالة, Priority=الأولوية, Dashboard=لوحة التحكم, Create=إنشاء, Edit=تعديل, Delete=حذف, Save=حفظ, Cancel=إلغاء, Search=بحث, Filter=تصفية, Loading=جارٍ التحميل, Confirm=تأكيد, Close=إغلاق, View=عرض, Share=مشاركة, Publish=نشر, Schedule=جدولة, Preview=معاينة, Details=التفاصيل, Active=نشط, Inactive=غير نشط, Draft=مسودة, Published=منشور, Scheduled=مجدول, In review=قيد المراجعة, Completed=مكتمل, Open=مفتوح, Overdue=متأخر.

## Output
When done, reply with:
(a) the list of files you changed,
(b) the COMPLETE list of (English -> Arabic) pairs you wrapped, exactly as intended, so the orchestrator can populate phrases.ts.
You MUST NOT edit phrases.ts / dictionary.ts / I18nProvider.tsx / server.ts yourself. Preserve existing imports; add the i18n import only once per file. Do not break existing code or its TypeScript types.
