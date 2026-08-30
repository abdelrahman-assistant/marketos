import {
  BarChart3,
  Calendar,
  ClipboardList,
  CreditCard,
  FileText,
  FolderOpen,
  Image,
  LayoutDashboard,
  Layers,
  Library,
  PenSquare,
  Settings,
  ShieldCheck,
  SquareUser,
  Target,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { ROLE_LEVEL, hasPermission, type Capability, type WorkspaceRole } from './permissions'

// ---------------------------------------------------------------------------
// Single role-aware navigation configuration.
//
// One source of truth for sidebar items, workspace module visibility, and the
// minimum role required to open a workspace route. Every item declares an
// optional `requiredCapability` from the existing Phase 03 capability model —
// there is no second permission system here, and role names are unchanged.
//
// Scope model (preserved from Phase 03):
//   - Workspace membership determines WHERE a user can work.
//   - Role determines the user's scope INSIDE that workspace.
//   - Task assignment determines RESPONSIBILITY only — never page access.
//     Therefore no navigation item in this file (or anywhere else) may depend
//     on task assignment. Employees see their full workspace module scope.
// ---------------------------------------------------------------------------

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  requiredCapability?: Capability
  requiresPlatformAdmin?: boolean
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

// Organization-level (dashboard) navigation — legacy global sidebar.
export const GLOBAL_NAV_ITEMS: NavItem[] = [
  { href: '/workspace', label: 'Workspaces', icon: LayoutDashboard, requiredCapability: 'workspace:manage' },
  { href: '/swot', label: 'SWOT', icon: Layers },
  { href: '/content', label: 'Content', icon: PenSquare },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/strategy', label: 'Strategy', icon: Target },
  { href: '/planning', label: 'Planning', icon: ClipboardList },
  { href: '/media', label: 'Files', icon: FolderOpen },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/plans', label: 'Plans', icon: CreditCard, requiredCapability: 'workspace:manage' },
  { href: '/settings', label: 'Settings', icon: Settings, requiredCapability: 'workspace:manage' },
  { href: '/admin', label: 'Admin', icon: ShieldCheck, requiresPlatformAdmin: true },
]

// Workspace-level navigation — the sidebar inside /workspace/{id}.
export const WORKSPACE_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Work',
    items: [
      { href: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: 'tasks', label: 'Tasks', icon: ClipboardList },
      { href: 'content', label: 'Content', icon: PenSquare },
      { href: 'library', label: 'Content Library', icon: Library },
      { href: 'media', label: 'Files', icon: FolderOpen },
    ],
  },
  {
    label: 'Strategy',
    items: [
      { href: 'swot', label: 'SWOT', icon: Layers },
      { href: 'strategy', label: 'Strategy', icon: Target },
      { href: 'planning', label: 'Planning', icon: FileText },
    ],
  },
  {
    label: 'Calendar',
    items: [{ href: 'calendar', label: 'Marketing Calendar', icon: Calendar }],
  },
  {
    label: 'Insights',
    // Analytics and Reports are temporarily hidden from the sidebar (their
    // pages, routes, and functionality remain intact for future use).
    items: [],
  },
  {
    label: 'Team',
    items: [{ href: 'members', label: 'Members', icon: Users, requiredCapability: 'members:invite:employee' }],
  },
  {
    label: 'Settings',
    items: [
      { href: '/profile', label: 'بروفايلي', icon: SquareUser },
      { href: 'settings', label: 'Workspace Settings', icon: Settings, requiredCapability: 'workspace:settings' },
      { href: 'settings/billing', label: 'Billing', icon: CreditCard, requiredCapability: 'workspace:manage' },
    ],
  },
]

// Minimum role required to open a workspace module via direct URL.
// null = any accepted workspace member. The workspace/[id]/layout already
// gates membership; these entries gate the admin/manager-only modules.
export const WORKSPACE_MODULE_MIN_ROLE: Record<string, WorkspaceRole | null> = {
  settings: 'admin',
  'settings/billing': 'admin',
  members: 'manager',
}

export function getGlobalNavItems(
  role: WorkspaceRole | null | undefined,
  options: { platformAdmin?: boolean } = {},
): NavItem[] {
  // A user without a workspace context (or an admin) keeps the full
  // organization navigation. Managers and Employees get the filtered scope.
  const effectiveRole = role === null || role === undefined ? 'admin' : role
  return GLOBAL_NAV_ITEMS.filter((item) => {
    if (item.requiresPlatformAdmin && !options.platformAdmin) return false
    if (item.requiredCapability) return hasPermission(effectiveRole, item.requiredCapability)
    return true
  })
}

export function getWorkspaceNavGroups(role: WorkspaceRole | null | undefined): NavGroup[] {
  return WORKSPACE_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      item.requiredCapability ? hasPermission(role, item.requiredCapability) : true,
    ),
  })).filter((group) => group.items.length > 0)
}

/** Whether the "All Workspaces / Workspace Directory" entry is visible. */
export function canSeeWorkspacesDirectory(role: WorkspaceRole | null | undefined): boolean {
  return hasPermission(role, 'workspace:manage')
}

export function getWorkspaceModuleMinRole(href: string): WorkspaceRole | null {
  return WORKSPACE_MODULE_MIN_ROLE[href] ?? null
}

/** Route-level check used for direct-URL security on workspace modules. */
export function canAccessWorkspaceModule(role: WorkspaceRole | null | undefined, href: string): boolean {
  const min = getWorkspaceModuleMinRole(href)
  if (min === null) return true
  if (!role) return false
  return ROLE_LEVEL[role] >= ROLE_LEVEL[min]
}