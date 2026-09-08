'use client'

import Link from 'next/link'
import {
  Plus,
  PenSquare,
  Calendar,
  ClipboardList,
  Target,
  FolderOpen,
  Layers,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { DashboardMetrics } from './DashboardMetrics'
import { DashboardProgress } from './DashboardProgress'
import { DashboardUpcoming } from './DashboardUpcoming'
import { DashboardActivity } from './DashboardActivity'
import type { DashboardData } from '@/lib/actions/dashboard'
import { useI18n } from '@/components/I18nProvider'

interface DashboardProps {
  data: DashboardData
  workspaceId?: string
}

export function Dashboard({ data, workspaceId }: DashboardProps) {
  const { t, lang } = useI18n()
  const isAr = lang === 'ar'
  const baseUrl = workspaceId ? `/workspace/${workspaceId}` : ''

  const todayFormatted = new Date().toLocaleDateString(isAr ? 'ar-SA' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const hubLinks = [
    {
      label: isAr ? 'صناعة المحتوى' : 'Content Hub',
      desc: isAr ? 'كتابة، مراجعة وجدولة المنشورات' : 'Write, review and schedule posts',
      icon: PenSquare,
      color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      href: `${baseUrl}/content`,
      count: `${data.metrics.content_ready + data.metrics.content_in_review + data.metrics.content_drafts} ${isAr ? 'محتوى' : 'items'}`,
    },
    {
      label: isAr ? 'لوحة المهام' : 'Tasks & Board',
      desc: isAr ? 'متابعة تنفيذ مهام الفريق' : 'Track and execute team tasks',
      icon: ClipboardList,
      color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
      href: `${baseUrl}/tasks`,
      count: `${data.metrics.open_tasks} ${isAr ? 'مفتوحة' : 'open'}`,
    },
    {
      label: isAr ? 'التقويم التسويقي' : 'Marketing Calendar',
      desc: isAr ? 'الخطة الزمنية ومواعيد النشر' : 'Timeline and scheduled calendar',
      icon: Calendar,
      color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      href: `${baseUrl}/calendar`,
      count: `${data.upcoming.length} ${isAr ? 'قادم' : 'upcoming'}`,
    },
    {
      label: isAr ? 'الاستراتيجية وSWOT' : 'Strategy & SWOT',
      desc: isAr ? 'الأهداف والتحليل التنافسي' : 'Goals, pillars and competitor analysis',
      icon: Target,
      color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
      href: `${baseUrl}/strategy`,
      count: `${data.metrics.campaigns} ${isAr ? 'حملات' : 'campaigns'}`,
    },
    {
      label: isAr ? 'مكتبة الوسائط' : 'Media Library',
      desc: isAr ? 'تخزين وتنظيم أصول ومستندات العمل' : 'Asset storage and brand media',
      icon: FolderOpen,
      color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      href: `${baseUrl}/media`,
      count: isAr ? 'مكتبة الأصول' : 'Asset Vault',
    },
  ]

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 p-4 md:p-6 lg:p-8">
      {/* ────────── Hero Operational Command Header ────────── */}
      <div className="relative overflow-hidden rounded-[var(--radius-2xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>{isAr ? 'العمليات متزامنة ونشطة' : 'Operations Synced & Active'}</span>
              </span>
              <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-1 font-medium text-[var(--color-text-muted)]">
                {todayFormatted}
              </span>
            </div>

            <h1 className="text-xl font-black text-[var(--color-text-primary)] sm:text-2xl md:text-3xl">
              {isAr
                ? `مرحباً بك في لوحة تحكم ${data.workspaceName || 'مساحة العمل'} 👋`
                : `Welcome to ${data.workspaceName || 'Workspace'} Dashboard 👋`}
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed">
              {isAr
                ? 'مركز القيادة الموحد لإدارة خط إنتاج المحتوى، متابعة إنجاز المهام، ومراقبة استراتيجية النشر.'
                : 'Your unified command center for content orchestration, task velocity, and strategy alignment.'}
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {workspaceId && (
              <>
                <Link
                  href={`${baseUrl}/content/new`}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 text-xs font-bold text-white shadow-xs transition-all hover:bg-[var(--color-primary-hover)] active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isAr ? 'إنشاء محتوى جديد' : 'New Content'}</span>
                </Link>

                <Link
                  href={`${baseUrl}/tasks`}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs font-semibold text-[var(--color-text-primary)] transition-all hover:bg-[var(--color-surface-hover)] active:scale-[0.98]"
                >
                  <ClipboardList className="h-4 w-4 text-[var(--color-text-muted)]" />
                  <span>{isAr ? 'إضافة مهمة' : 'Add Task'}</span>
                </Link>

                <Link
                  href={`${baseUrl}/calendar`}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs font-semibold text-[var(--color-text-primary)] transition-all hover:bg-[var(--color-surface-hover)] active:scale-[0.98]"
                >
                  <Calendar className="h-4 w-4 text-[var(--color-text-muted)]" />
                  <span>{isAr ? 'التقويم' : 'Calendar'}</span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Modular Launchpad Strip */}
        <div className="mt-8 border-t border-[var(--color-border)] pt-6">
          <p className="mb-3 text-[11px] font-bold text-[var(--color-text-muted)] uppercase tracking-wider">
            {isAr ? 'بوابات الوصول السريع للوحدات' : 'Workspace Functional Hubs'}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {hubLinks.map((hub) => {
              const Icon = hub.icon
              return (
                <Link
                  key={hub.label}
                  href={hub.href}
                  className="group flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-3.5 transition-all duration-150 hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-surface)] hover:shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${hub.color}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--color-text-muted)] opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-[var(--color-primary)]" />
                  </div>

                  <div className="mt-3">
                    <p className="text-xs font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
                      {hub.label}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[var(--color-text-muted)] truncate">
                      {hub.count}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>

      {/* ────────── KPI Metrics Grid ────────── */}
      <DashboardMetrics data={data.metrics} workspaceId={workspaceId} />

      {/* ────────── 2-Column Progress & Upcoming Schedule ────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DashboardProgress data={data.progress} workspaceId={workspaceId} />
        <DashboardUpcoming items={data.upcoming} workspaceId={workspaceId} />
      </div>

      {/* ────────── Recent Activity Feed ────────── */}
      <DashboardActivity items={data.activity} workspaceId={workspaceId} />
    </div>
  )
}
