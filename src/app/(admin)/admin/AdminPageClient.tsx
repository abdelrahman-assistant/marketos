'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState, useCallback, useEffect } from 'react'
import { Eye, Trash2, Search, ChevronLeft, ChevronRight, Edit2, X, Check, User, Mail, Calendar, CreditCard, Building2, Loader2, Download, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import type { AdminStats, AdminUser, AdminWorkspace, AdminUserNote, AdminAuditEntry } from '@/lib/actions/admin'
import { addUserNote, getUserNotes, getAdminAuditLog, activateManualSubscription, cancelManualSubscription, extendManualSubscription } from '@/lib/actions/admin'
import { formatDateUTC } from '@/lib/format-date'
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
  const { t, dir, lang } = useI18n()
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

  // Manual subscription management modal state
  const [subModalUser, setSubModalUser] = useState<AdminUser | null>(null)
  const [subCycle, setSubCycle] = useState<'monthly' | 'annual'>('monthly')
  const [subStart, setSubStart] = useState('')
  const [subEnd, setSubEnd] = useState('')
  const [subEndTouched, setSubEndTouched] = useState(false)
  const [subNote, setSubNote] = useState('')
  const [subSaving, setSubSaving] = useState(false)
  const [subCancelling, setSubCancelling] = useState(false)
  const [confirmCancelSub, setConfirmCancelSub] = useState(false)
  const [extendDays, setExtendDays] = useState<30 | 365 | 'custom'>(30)
  const [extendCustomDate, setExtendCustomDate] = useState('')
  const [extendNote, setExtendNote] = useState('')
  const [extending, setExtending] = useState(false)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
      })
      if (search) params.set('search', search)
      if (planFilter) params.set('plan', planFilter)
      
      const data = await fetchJson<UsersData>(`/admin/api?${params.toString()}`)
      if (!data) return
      
      setUsers(data.users || [])
      setTotal(data.total || 0)
      setTotalPages(data.totalPages || 1)
    } catch (error) {
      console.error('Failed to load users:', error)
    } finally {
      setLoading(false)
    }
  }, [page, search, planFilter])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUsers()
  }, [loadUsers])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    loadUsers()
  }

  const handlePlanFilter = (planId: string) => {
    setPlanFilter(planId === planFilter ? '' : planId)
    setPage(1)
  }

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage)
      window.history.pushState({}, '', `/admin?page=${newPage}${search ? `&search=${search}` : ''}${planFilter ? `&plan=${planFilter}` : ''}`)
    }
  }

  const openUserDrawer = async (user: AdminUser) => {
    setSelectedUser(user)
    setEditName(user.display_name || '')
    setEditEmail(user.email)
    setEditPlan(user.current_plan)
    setEditMode(false)
    setPlanReason('')
    setNoteText('')
    setNotes([])
    setActivity([])
    
    try {
      const workspaces = await fetchJson<AdminWorkspace[]>(`/admin/api/${user.id}/workspaces`)
      if (workspaces) {
        setUserWorkspaces(workspaces)
      }
    } catch (error) {
      console.error('Failed to load user workspaces:', error)
    }

    try {
      const [userNotes, audit] = await Promise.all([
        getUserNotes(user.id),
        getAdminAuditLog({ targetUserId: user.id, limit: 50 }),
      ])
      setNotes(userNotes.data ?? [])
      setActivity(audit.data ?? [])
    } catch (error) {
      console.error('Failed to load user details:', error)
    }
    
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    setDrawerOpen(false)
    setSelectedUser(null)
    setUserWorkspaces([])
    setNotes([])
    setActivity([])
    setNoteText('')
    setPlanReason('')
  }

  const handleSaveNote = async () => {
    if (!selectedUser || !noteText.trim()) return
    setSavingNote(true)
    try {
      const result = await addUserNote(selectedUser.id, noteText, currentUserId)
      if (result.error) {
        toast('error', result.error)
      } else {
        setNoteText('')
        const updated = await getUserNotes(selectedUser.id)
        setNotes(updated.data ?? [])
        toast('success', t('Note added'))
      }
    } catch (error) {
      console.error('Failed to add note:', error)
      toast('error', t('Failed to save note'))
    } finally {
      setSavingNote(false)
    }
  }

  const handleEdit = () => {
    setEditMode(true)
  }

  const handleCancelEdit = () => {
    setEditMode(false)
    if (selectedUser) {
      setEditName(selectedUser.display_name || '')
      setEditEmail(selectedUser.email)
      setEditPlan(selectedUser.current_plan)
    }
  }

  const handleSave = async () => {
    if (!selectedUser) return
    
    const planChanged = editPlan !== selectedUser.current_plan
    if (planChanged && !planReason.trim()) {
      toast('error', t('Please provide a reason for the plan change'))
      return
    }
    
    setSaving(true)
    try {
      const data = await fetchJson<{ success?: boolean; error?: string }>(`/admin/api/${selectedUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: editName,
          email: editEmail,
          planName: editPlan,
          reason: planChanged ? planReason.trim() : undefined,
        }),
      })
      
      if (data?.success) {
        setEditMode(false)
        closeDrawer()
        loadUsers()
        toast('success', t('Changes saved'))
      } else if (data?.error) {
        toast('error', data.error)
      } else {
        toast('error', t('Failed to save user'))
      }
    } catch (error) {
      console.error('Failed to save user:', error)
      toast('error', t('Failed to save user'))
    } finally {
      setSaving(false)
    }
  }

  const openDeleteConfirm = (userId: string) => {
    setUserToDelete(userId)
    setConfirmDeleteOpen(true)
  }

  const closeDeleteConfirm = () => {
    setUserToDelete(null)
    setConfirmDeleteOpen(false)
  }

  const handleDelete = async () => {
    if (!userToDelete) return
    
    setDeleting(true)
    try {
      const data = await fetchJson<{ success?: boolean; error?: string }>(`/admin/api/${userToDelete}`, {
        method: 'DELETE',
      })
      
      if (data?.success) {
        closeDeleteConfirm()
        loadUsers()
        toast('success', t('User deleted'))
      } else if (data?.error) {
        closeDeleteConfirm()
        toast('error', data.error)
      } else {
        toast('error', t('Failed to delete user'))
      }
    } catch (error) {
      console.error('Failed to delete user:', error)
      toast('error', t('Failed to delete user'))
    } finally {
      setDeleting(false)
    }
  }

  const toDateInput = (d: Date) => d.toISOString().slice(0, 10)
  const addDaysStr = (dateStr: string, days: number) => {
    const d = new Date(dateStr)
    if (Number.isNaN(d.getTime())) return ''
    return toDateInput(new Date(d.getTime() + days * 24 * 60 * 60 * 1000))
  }

  const openSubModal = (user: AdminUser) => {
    const today = toDateInput(new Date())
    setSubModalUser(user)
    setSubCycle('monthly')
    setSubStart(today)
    setSubEnd(addDaysStr(today, 30))
    setSubEndTouched(false)
    setSubNote('')
    setConfirmCancelSub(false)
    setExtendDays(30)
    setExtendCustomDate('')
    setExtendNote('')
  }

  const closeSubModal = () => {
    setSubModalUser(null)
    setConfirmCancelSub(false)
  }

  const handleCycleChange = (cycle: 'monthly' | 'annual') => {
    setSubCycle(cycle)
    if (!subEndTouched && subStart) {
      setSubEnd(addDaysStr(subStart, cycle === 'annual' ? 365 : 30))
    }
  }

  const handleStartChange = (v: string) => {
    setSubStart(v)
    if (!subEndTouched && v) {
      setSubEnd(addDaysStr(v, subCycle === 'annual' ? 365 : 30))
    }
  }

  const getActiveSub = (user: AdminUser) =>
    user.subscriptions.find((s) => s.status === 'active') || null

  const getLatestProSub = (user: AdminUser) => {
    const pros = user.subscriptions.filter((s) => s.plan_name === 'pro')
    return pros.length > 0 ? pros[0] : null
  }

  const inferCycleLabel = (startedAt: string, expiresAt: string | null) => {
    if (!expiresAt) return t('شهري')
    const ms = new Date(expiresAt).getTime() - new Date(startedAt).getTime()
    return ms > 60 * 24 * 60 * 60 * 1000 ? t('سنوي') : t('شهري')
  }

  // Deterministic UTC formatter — toLocaleDateString('ar-EG-u-nu-latn') differs
  // between Node (SSR) and browsers and breaks hydration.
  const formatDateAr = (dateString: string | null) => formatDateUTC(dateString, lang)

  const renderSubBadge = (user: AdminUser) => {
    const active = getActiveSub(user)
    if (active && active.plan_name === 'pro') {
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap px-2 py-1 text-xs font-medium rounded-[var(--radius-sm)] bg-emerald-500/10 text-emerald-500">
          {t('🟢 Pro نشط — حتى {date}', {date: formatDateAr(active.expires_at)})}
        </span>
      )
    }
    const latestPro = getLatestProSub(user)
    if (latestPro) {
      return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap px-2 py-1 text-xs font-medium rounded-[var(--radius-sm)] bg-amber-500/10 text-amber-500">
          {t('🟡 Pro منتهي — منذ {date}', {date: formatDateAr(latestPro.expires_at)})}
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap px-2 py-1 text-xs font-medium rounded-[var(--radius-sm)] bg-zinc-500/10 text-zinc-400">
        {t('⚪ مجاني')}
      </span>
    )
  }

  const handleActivateSub = async () => {
    if (!subModalUser) return
    if (!subStart || !subEnd) {
      toast('error', t('حدد تاريخ البداية والنهاية'))
      return
    }
    setSubSaving(true)
    try {
      const res = await activateManualSubscription(subModalUser.id, {
        cycle: subCycle,
        startDate: new Date(subStart),
        endDate: new Date(subEnd),
        note: subNote.trim() || undefined,
      })
      if (res.error) {
        toast('error', res.error)
      } else {
        toast('success', t('تم تفعيل الاشتراك'))
        closeSubModal()
        loadUsers()
      }
    } catch (err) {
      console.error('Failed to activate subscription:', err)
      toast('error', t('فشل تفعيل الاشتراك'))
    } finally {
      setSubSaving(false)
    }
  }

  const handleCancelSub = async () => {
    if (!subModalUser) return
    setSubCancelling(true)
    try {
      const res = await cancelManualSubscription(subModalUser.id, subNote.trim() || undefined)
      if (res.error) {
        toast('error', res.error)
      } else {
        toast('success', t('تم إلغاء الاشتراك'))
        setConfirmCancelSub(false)
        closeSubModal()
        loadUsers()
      }
    } catch (err) {
      console.error('Failed to cancel subscription:', err)
      toast('error', t('فشل إلغاء الاشتراك'))
    } finally {
      setSubCancelling(false)
    }
  }

  const handleExtendSub = async () => {
    if (!subModalUser) return
    if (extendDays === 'custom' && !extendCustomDate) {
      toast('error', t('حدد التاريخ المخصص'))
      return
    }
    setExtending(true)
    try {
      const res = await extendManualSubscription(
        subModalUser.id,
        extendDays === 'custom' ? 0 : extendDays,
        extendNote.trim() || undefined,
        extendDays === 'custom' ? extendCustomDate : undefined,
      )
      if (res.error) {
        toast('error', res.error)
      } else {
        toast('success', t('تم تمديد الاشتراك'))
        closeSubModal()
        loadUsers()
      }
    } catch (err) {
      console.error('Failed to extend subscription:', err)
      toast('error', t('فشل تمديد الاشتراك'))
    } finally {
      setExtending(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return lang === 'en'
      ? `${new Intl.NumberFormat('en-US').format(amount)} EGP`
      : `${new Intl.NumberFormat('ar-EG-u-nu-latn').format(amount)} ج.م`
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return t('Never')
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const getPlanColor = (planName: string) => {
    switch (planName) {
      case 'free':
        return 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
      case 'pro':
        return 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400'
      default:
        return 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
    }
  }

  const getStatusColor = (status: string) => {
    if (status === 'active') return 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
    if (status === 'inactive') return 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
    if (status === 'suspended') return 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
    return 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
  }

  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] text-balance">
          {t('Admin Dashboard')}
        </h1>
        
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <User className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">{t('Total Users')}</p>
                <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{stats.total_users}</p>
              </div>
            </div>
          </Card>

          <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-success)]/10 text-[var(--color-success)]">
                <CreditCard className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">{t('Paying Subscribers')}</p>
                <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{stats.active_subscribers}</p>
              </div>
            </div>
          </Card>

          <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 text-[var(--color-warning)]">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">{t('Workspaces')}</p>
                <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{stats.total_workspaces}</p>
              </div>
            </div>
          </Card>

          <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <CreditCard className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider">{t('Revenue')}</p>
                <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{formatCurrency(stats.total_revenue)}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card className="glass-card shadow-xs">
        <div className="space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <form onSubmit={handleSearch} className="flex-1" aria-label={t('Search users')}>
              <div className="relative">
                <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)] pointer-events-none" aria-hidden="true" />
                <input
                  id="admin-user-search"
                  name="search"
                  type="search"
                  aria-label={t('Search by name or email')}
                  placeholder={t('Search by name or email…')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-10 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
            </form>

            <div className="flex items-center gap-2 overflow-x-auto">
              <a
                href={`/admin/api/export${search ? `?search=${encodeURIComponent(search)}` : ''}${planFilter ? `${search ? '&' : '?'}plan=${encodeURIComponent(planFilter)}` : ''}`}
                className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              >
                <Download className="h-3.5 w-3.5 mr-1.5 shrink-0" aria-hidden="true" />
                {t('Export CSV')}
              </a>
              <button
                onClick={() => handlePlanFilter('')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  !planFilter 
                    ? 'bg-[var(--color-primary)] text-white' 
                    : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                {t('All Plans')}
              </button>
              {plans.map((plan) => (
                <button
                  key={plan.id}
                  onClick={() => handlePlanFilter(plan.name)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                    planFilter === plan.name
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  {t(plan.name)}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start" aria-label={t('Users')}>
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th scope="col" className="px-4 py-3 text-start text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('User')}</th>
                  <th scope="col" className="px-4 py-3 text-start text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('Email')}</th>
                  <th scope="col" className="px-4 py-3 text-start text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('Plan')}</th>
                  <th scope="col" className="px-4 py-3 text-start text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('الاشتراك')}</th>
                  <th scope="col" className="px-4 py-3 text-start text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('Workspaces')}</th>
                  <th scope="col" className="px-4 py-3 text-start text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('Created')}</th>
                  <th scope="col" className="px-4 py-3 text-start text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('Status')}</th>
                  <th scope="col" className="px-4 py-3 text-start text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-[var(--color-text-muted)]" />
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                      {t('No users found')}
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] transition-colors"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          {user.avatar_url ? (
                            <Image
                              src={user.avatar_url}
                              alt={user.display_name || t('User')}
                              width={32}
                              height={32}
                              className="h-8 w-8 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-sm font-medium">
                              {(user.display_name || user.email).charAt(0).toUpperCase()}
                            </div>
                          )}
                          <Link
                            href={`/admin/users/${user.id}`}
                            className="text-sm font-medium text-[var(--color-text-primary)] truncate max-w-[160px] hover:text-[var(--color-primary)] hover:underline"
                          >
                            {user.display_name || user.email.split('@')[0]}
                          </Link>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)]">
                        {user.email}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-[var(--radius-sm)] ${getPlanColor(user.current_plan)}`}>
                          {t(user.current_plan)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        {renderSubBadge(user)}
                      </td>
                      <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)] tabular-nums">
                        {user.workspaces_count}
                      </td>
                      <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)] tabular-nums whitespace-nowrap">
                        {formatDate(user.created_at)}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-1 text-xs font-medium rounded-[var(--radius-sm)] ${getStatusColor(user.status)}`}>
                          {t(user.status)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openUserDrawer(user)}
                            className="p-2 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] cursor-pointer"
                            title={t('View')}
                            aria-label={t('View user details')}
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            onClick={() => openSubModal(user)}
                            className="p-2 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-primary)] rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] cursor-pointer"
                            title={t('إدارة الاشتراك')}
                            aria-label={t('إدارة الاشتراك')}
                          >
                            <Wallet className="h-4 w-4" aria-hidden="true" />
                          </button>
                          {user.id !== currentUserId && (
                            <button
                              onClick={() => openDeleteConfirm(user.id)}
                              className="p-2 text-[var(--color-text-muted)] hover:bg-red-500/10 hover:text-red-500 rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 cursor-pointer"
                              title={t('Delete')}
                              aria-label={t('Delete user')}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border)]">
              <p className="text-sm text-[var(--color-text-muted)] tabular-nums">
                {t('Showing')} {page} {t('of')} {totalPages} {t('pages (')}{total} {t('total users)')}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="h-8 w-8 p-0"
                  aria-label={t('Previous page')}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
                <span className="text-sm text-[var(--color-text-secondary)] tabular-nums">
                  {t('Page')} {page} {t('of')} {totalPages}
                </span>
                <Button
                  variant="ghost"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  className="h-8 w-8 p-0"
                  aria-label={t('Next page')}
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      <Drawer open={drawerOpen} onClose={closeDrawer} title={t('User Details')} wide>
        {selectedUser && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              {selectedUser.avatar_url ? (
                <Image
                  src={selectedUser.avatar_url}
                  alt={selectedUser.display_name || t('User')}
                  width={64}
                  height={64}
                  className="h-16 w-16 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-2xl font-medium">
                  {(selectedUser.display_name || selectedUser.email).charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-xl font-semibold text-[var(--color-text-primary)] text-balance">
                  {selectedUser.display_name || selectedUser.email.split('@')[0]}
                </h2>
                <p className="text-sm text-[var(--color-text-muted)] truncate">{selectedUser.email}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider">{t('Profile')}</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
                    <span className="text-sm text-[var(--color-text-secondary)]">
                      {selectedUser.display_name || t('N/A')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
                    <span className="text-sm text-[var(--color-text-secondary)] truncate">{selectedUser.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
                    <span className="text-sm text-[var(--color-text-secondary)] tabular-nums">
                      {t('Created:')} {formatDate(selectedUser.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
                    <span className="text-sm text-[var(--color-text-secondary)] tabular-nums">
                      {t('Last Login:')} {formatDate(selectedUser.last_login)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider">{t('Subscription')}</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
                    <span className="text-sm text-[var(--color-text-secondary)]">
                      {t('Current Plan:')} {t(selectedUser.current_plan)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-[var(--color-text-secondary)]">
                      {t('Status:')}{' '}
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] ${getStatusColor(selectedUser.status)}`}>
                        {selectedUser.status}
                      </span>
                    </span>
                  </div>
                </div>
                
                {selectedUser.subscriptions.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <h4 className="text-sm font-medium text-[var(--color-text-muted)]">{t('Subscription History')}</h4>
                    <div className="space-y-2">
                      {selectedUser.subscriptions.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between p-2.5 bg-[var(--color-surface-secondary)] rounded-[var(--radius-sm)]"
                        >
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] ${getPlanColor(sub.plan_name)}`}>
                              {t(sub.plan_name)}
                            </span>
                            <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                              {formatDate(sub.started_at)} - {sub.expires_at ? formatDate(sub.expires_at) : t('No expiry')}
                            </span>
                          </div>
                          <span className={`text-xs font-medium ${getStatusColor(sub.status)}`}>
                            {t(sub.status)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider">{t('Workspaces')}</h3>
                {userWorkspaces.length > 0 ? (
                  <div className="space-y-2">
                    {userWorkspaces.map((workspace) => (
                      <div
                        key={workspace.id}
                        className="flex items-center justify-between p-2.5 bg-[var(--color-surface-secondary)] rounded-[var(--radius-sm)]"
                      >
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
                          <span className="text-sm text-[var(--color-text-secondary)] font-medium">{workspace.name}</span>
                        </div>
                        <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                          {formatDate(workspace.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--color-text-muted)]">{t('No workspaces')}</p>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider">{t('Internal Notes')}</h3>
                <div className="flex flex-col gap-2">
                  <label htmlFor="admin-note-input" className="sr-only">{t('Add internal note')}</label>
                  <textarea
                    id="admin-note-input"
                    name="note"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={2}
                    placeholder={t('Add a private note about this user…')}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                  />
                  <div className="flex justify-end">
                    <Button variant="secondary" onClick={handleSaveNote} loading={savingNote} disabled={!noteText.trim()}>
                      {t('Add Note')}
                    </Button>
                  </div>
                </div>
                {notes.length > 0 ? (
                  <div className="space-y-2">
                    {notes.map((n) => (
                      <div key={n.id} className="rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] p-2.5">
                        <p className="text-sm text-[var(--color-text-secondary)]">{n.note}</p>
                        <p className="mt-1 text-xs text-[var(--color-text-muted)] tabular-nums">{formatDate(n.created_at)}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--color-text-muted)]">{t('No notes yet')}</p>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider">{t('Activity Log')}</h3>
                {activity.length > 0 ? (
                  <div className="space-y-2">
                    {activity.map((entry) => (
                      <div key={entry.id} className="flex items-start justify-between gap-3 rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] p-2.5">
                        <div className="min-w-0">
                          <p className="text-sm text-[var(--color-text-secondary)]">
                            <span className="font-medium text-[var(--color-text-primary)]">{t(entry.action)}</span>
                            {entry.reason ? ` — ${entry.reason}` : ''}
                          </p>
                          {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                            <p className="text-xs text-[var(--color-text-muted)] truncate">
                              {Object.entries(entry.metadata)
                                .map(([k, v]) => `${k}: ${String(v)}`)
                                .join(' · ')}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 text-xs text-[var(--color-text-muted)] tabular-nums">{formatDate(entry.created_at)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--color-text-muted)]">{t('No activity recorded')}</p>
                )}
              </div>
            </div>

            {!editMode ? (
              <>
                <div className="flex justify-end gap-3 pt-4 border-t border-[var(--color-border)]">
                  <Button variant="secondary" onClick={handleEdit}>
                    <Edit2 className="h-4 w-4 mr-2" aria-hidden="true" />
                    {t('Edit')}
                  </Button>
                </div>
                <div className="mt-4 rounded-[var(--radius-md)] border border-red-500/30 bg-red-500/5 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-medium text-red-600 dark:text-red-400">{t('Danger Zone')}</p>
                      <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                        {t('Deleting this user permanently removes their account and all data. This cannot be undone.')}
                      </p>
                    </div>
                    <Button variant="danger" onClick={() => openDeleteConfirm(selectedUser.id)}>
                      <Trash2 className="h-4 w-4 mr-2" aria-hidden="true" />
                      {t('Delete User')}
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-4 pt-4 border-t border-[var(--color-border)]">
                <h3 className="text-sm font-medium text-[var(--color-text-muted)] uppercase tracking-wider">{t('Edit User')}</h3>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="edit-user-name" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">{t('Name')}</label>
                    <input
                      id="edit-user-name"
                      name="name"
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      autoComplete="name"
                      className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-user-email" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">{t('Email')}</label>
                    <input
                      id="edit-user-email"
                      name="email"
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      autoComplete="email"
                      spellCheck={false}
                      className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-user-plan" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">{t('Plan')}</label>
                    <select
                      id="edit-user-plan"
                      name="plan"
                      value={editPlan}
                      onChange={(e) => setEditPlan(e.target.value)}
                      className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                    >
                      {plans.map((plan) => (
                        <option key={plan.id} value={plan.name}>
                          {t(plan.name)} - {formatCurrency(plan.price_egp)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {selectedUser && editPlan !== selectedUser.current_plan && (
                    <div>
                      <label htmlFor="edit-plan-reason" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">
                        {t('Reason for change')} <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        id="edit-plan-reason"
                        name="reason"
                        value={planReason}
                        onChange={(e) => setPlanReason(e.target.value)}
                        rows={2}
                        placeholder={t('Explain why the plan is being changed…')}
                        className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                      />
                    </div>
                  )}
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <Button variant="ghost" onClick={handleCancelEdit} disabled={saving}>
                    <X className="h-4 w-4 mr-2" aria-hidden="true" />
                    {t('Cancel')}
                  </Button>
                  <Button onClick={handleSave} loading={saving}>
                    <Check className="h-4 w-4 mr-2" aria-hidden="true" />
                    {t('Save Changes')}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={closeDeleteConfirm}
        onConfirm={handleDelete}
        title={t('Delete User')}
        message={t('Are you sure you want to delete this user? This action cannot be undone and will permanently remove the user and all their data.')}
        confirmLabel={t('Delete User')}
        variant="danger"
        loading={deleting}
      />

      {/* إدارة الاشتراك اليدوي */}
      {subModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" dir={dir}>
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
                {t('إدارة الاشتراك — {name}', {name: subModalUser.display_name || subModalUser.email})}
              </h3>
              <button
                onClick={closeSubModal}
                className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                aria-label={t('إغلاق')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Current subscription status */}
            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] p-4 space-y-2 text-sm">
              {(() => {
                const active = getActiveSub(subModalUser)
                if (!active) {
                  const latest = subModalUser.subscriptions[0]
                  return (
                    <>
                      <p className="text-[var(--color-text-secondary)]">{t('الباقة:')} <strong className="text-[var(--color-text-primary)]">{t('مجاني')}</strong></p>
                      <p className="text-[var(--color-text-secondary)]">{t('الحالة:')} <strong className="text-[var(--color-text-primary)]">free</strong></p>
                      {latest && (
                        <p className="text-xs text-[var(--color-text-muted)]">
                          {t('آخر اشتراك: {plan} ({status})', {plan: latest.plan_name, status: latest.status})}
                        </p>
                      )}
                    </>
                  )
                }
                return (
                  <>
                    <p className="text-[var(--color-text-secondary)]">{t('الباقة:')} <strong className="text-[var(--color-text-primary)]">{active.plan_name}</strong></p>
                    <p className="text-[var(--color-text-secondary)]">{t('الحالة:')} <strong className="text-[var(--color-text-primary)]">{active.status}</strong></p>
                    <p className="text-[var(--color-text-secondary)] tabular-nums">{t('تاريخ البداية: {date}', {date: formatDateAr(active.started_at)})}</p>
                    <p className="text-[var(--color-text-secondary)] tabular-nums">{t('تاريخ النهاية: {date}', {date: formatDateAr(active.expires_at)})}</p>
                    <p className="text-[var(--color-text-secondary)]">{t('دورة الفوترة:')} <strong className="text-[var(--color-text-primary)]">{inferCycleLabel(active.started_at, active.expires_at)}</strong></p>
                  </>
                )
              })()}
            </div>

            {/* تفعيل اشتراك Pro يدوي */}
            <div className="mt-5 space-y-3">
              <h4 className="text-sm font-bold text-[var(--color-text-primary)]">{t('تفعيل اشتراك Pro يدوي')}</h4>
              <div>
                <label htmlFor="sub-cycle" className="block text-xs text-[var(--color-text-muted)] mb-1">{t('نوع الاشتراك')}</label>
                <select
                  id="sub-cycle"
                  value={subCycle}
                  onChange={(e) => handleCycleChange(e.target.value as 'monthly' | 'annual')}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                >
                  <option value="monthly">{t('شهري (30 يوم)')}</option>
                  <option value="annual">{t('سنوي (365 يوم)')}</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sub-start" className="block text-xs text-[var(--color-text-muted)] mb-1">{t('تاريخ البداية')}</label>
                  <input
                    id="sub-start"
                    type="date"
                    value={subStart}
                    onChange={(e) => handleStartChange(e.target.value)}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                  />
                </div>
                <div>
                  <label htmlFor="sub-end" className="block text-xs text-[var(--color-text-muted)] mb-1">{t('تاريخ النهاية')}</label>
                  <input
                    id="sub-end"
                    type="date"
                    value={subEnd}
                    onChange={(e) => { setSubEnd(e.target.value); setSubEndTouched(true) }}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="sub-note" className="block text-xs text-[var(--color-text-muted)] mb-1">{t('ملاحظة داخلية (اختياري)')}</label>
                <textarea
                  id="sub-note"
                  value={subNote}
                  onChange={(e) => setSubNote(e.target.value)}
                  rows={2}
                  placeholder={t('مثال: تم الدفع عبر واتساب…')}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
              <Button variant="primary" onClick={handleActivateSub} loading={subSaving} className="w-full">
                {t('تفعيل الاشتراك')}
              </Button>
            </div>

            {/* تمديد الاشتراك */}
            <div className="mt-5 space-y-3 border-t border-[var(--color-border)] pt-5">
              <h4 className="text-sm font-bold text-[var(--color-text-primary)]">{t('تمديد الاشتراك')}</h4>
              <div className="flex items-center gap-2" role="group" aria-label={t('خيارات التمديد')}>
                <button
                  type="button"
                  onClick={() => setExtendDays(30)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors cursor-pointer ${extendDays === 30 ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'}`}
                >
                  {t('+30 يوم')}
                </button>
                <button
                  type="button"
                  onClick={() => setExtendDays(365)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors cursor-pointer ${extendDays === 365 ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'}`}
                >
                  {t('+365 يوم')}
                </button>
                <button
                  type="button"
                  onClick={() => setExtendDays('custom')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors cursor-pointer ${extendDays === 'custom' ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'}`}
                >
                  {t('تاريخ مخصص')}
                </button>
              </div>
              {extendDays === 'custom' && (
                <div>
                  <label htmlFor="extend-custom-date" className="block text-xs text-[var(--color-text-muted)] mb-1">{t('تاريخ النهاية الجديد')}</label>
                  <input
                    id="extend-custom-date"
                    type="date"
                    value={extendCustomDate}
                    onChange={(e) => setExtendCustomDate(e.target.value)}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                  />
                </div>
              )}
              <div>
                <label htmlFor="extend-note" className="block text-xs text-[var(--color-text-muted)] mb-1">{t('ملاحظة (اختياري)')}</label>
                <input
                  id="extend-note"
                  type="text"
                  value={extendNote}
                  onChange={(e) => setExtendNote(e.target.value)}
                  placeholder={t('سبب التمديد…')}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
              <Button variant="secondary" onClick={handleExtendSub} loading={extending} className="w-full">
                {t('تمديد')}
              </Button>
            </div>

            {/* إلغاء الاشتراك */}
            <div className="mt-5 border-t border-[var(--color-border)] pt-5">
              {confirmCancelSub ? (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" onClick={() => setConfirmCancelSub(false)} disabled={subCancelling} className="flex-1">
                    {t('تراجع')}
                  </Button>
                  <Button variant="danger" onClick={handleCancelSub} loading={subCancelling} className="flex-1">
                    {t('تأكيد الإلغاء')}
                  </Button>
                </div>
              ) : (
                <Button variant="danger" onClick={() => setConfirmCancelSub(true)} className="w-full">
                  {t('إلغاء الاشتراك')}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
