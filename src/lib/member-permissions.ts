import type { WorkspaceRole } from '@/types/roles'

/**
 * The eight permissions a workspace member can be given.
 * Roles still exist underneath (admin = owner, manager, employee) but a member
 * created with the "Create member" form is an employee with an explicit list.
 */
export const MEMBER_PERMISSIONS = [
  'content_edit',
  'content_submit',
  'content_approve',
  'publish',
  'channels',
  'media',
  'analytics',
  'team',
] as const

export type MemberPermission = (typeof MEMBER_PERMISSIONS)[number]

export const MEMBER_PERMISSION_LABELS: Record<MemberPermission, { en: string; ar: string; hintEn: string; hintAr: string }> = {
  content_edit: {
    en: 'Create and edit content',
    ar: 'إنشاء وتعديل المحتوى',
    hintEn: 'Write posts, ideas and plans, edit any post, delete posts',
    hintAr: 'كتابة البوستات والأفكار والخطط، وتعديل أي بوست وحذفه',
  },
  content_submit: {
    en: 'Submit for review',
    ar: 'إرسال للمراجعة',
    hintEn: 'Send finished content to be reviewed',
    hintAr: 'إرسال المحتوى الجاهز للمراجعة',
  },
  content_approve: {
    en: 'Approve content',
    ar: 'الموافقة على المحتوى',
    hintEn: 'Approve or send back content, see the review queue',
    hintAr: 'الموافقة على المحتوى أو إرجاعه، ورؤية قائمة المراجعة',
  },
  publish: {
    en: 'Schedule and publish',
    ar: 'الجدولة والنشر',
    hintEn: 'Schedule posts, publish, manage the calendar',
    hintAr: 'جدولة البوستات ونشرها وإدارة التقويم',
  },
  channels: {
    en: 'Connect and disconnect accounts',
    ar: 'ربط وفصل الحسابات',
    hintEn: 'Manage the social channels of this workspace',
    hintAr: 'إدارة قنوات السوشيال لمساحة العمل',
  },
  media: {
    en: 'Media library (upload and delete)',
    ar: 'مكتبة الملفات (رفع وحذف)',
    hintEn: 'Upload files and delete any file',
    hintAr: 'رفع الملفات وحذف أي ملف',
  },
  analytics: {
    en: 'Analytics and reports',
    ar: 'التحليلات والتقارير',
    hintEn: 'See reports and performance numbers',
    hintAr: 'رؤية التقارير وأرقام الأداء',
  },
  team: {
    en: 'Team and settings management',
    ar: 'إدارة الفريق والإعدادات',
    hintEn: 'Add and remove team members, edit workspace settings',
    hintAr: 'إضافة وإزالة أعضاء الفريق وتعديل إعدادات مساحة العمل',
  },
}

/** What each role has when the member has no explicit permission list. */
export function roleDefaultPermissions(role: WorkspaceRole): MemberPermission[] {
  if (role === 'admin') return [...MEMBER_PERMISSIONS]
  if (role === 'manager') return MEMBER_PERMISSIONS.filter((p) => p !== 'team')
  return []
}

export function isMemberPermission(v: unknown): v is MemberPermission {
  return typeof v === 'string' && (MEMBER_PERMISSIONS as readonly string[]).includes(v)
}

/** Keep only known keys, drop duplicates. Returns null when the input is not a list. */
export function sanitizePermissions(value: unknown): MemberPermission[] | null {
  if (!Array.isArray(value)) return null
  return Array.from(new Set(value.filter(isMemberPermission)))
}

/** Effective permissions: admin always everything; else the stored list, else the role defaults. */
export function resolvePermissions(role: WorkspaceRole, stored: unknown): MemberPermission[] {
  if (role === 'admin') return [...MEMBER_PERMISSIONS]
  const list = sanitizePermissions(stored)
  return list ?? roleDefaultPermissions(role)
}

export function hasMemberPermission(perms: readonly string[] | null | undefined, p: MemberPermission): boolean {
  return !!perms && perms.includes(p)
}
