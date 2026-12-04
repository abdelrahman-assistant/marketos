import {
  Calendar,
  Lightbulb,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Layers,
  PenSquare,
  Plug,
  Settings,
  Users,
  Target,
  BarChart3,
  Inbox,
  type LucideIcon,
} from 'lucide-react'
import { ROLE_LEVEL, hasPermission, type Capability, type WorkspaceRole } from './permissions'
import { resolvePermissions, type MemberPermission } from './member-permissions'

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
  /** The eight checklist permissions. Takes precedence over requiredCapability. */
  requiredPermission?: MemberPermission
  requiresPlatformAdmin?: boolean
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

// Workspace-level navigation — the sidebar inside /workspace/{id}.
export const WORKSPACE_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Work',
    items: [
      { href: 'dashboard', label: 'Home', icon: LayoutDashboard },
      { href: 'calendar', label: 'Calendar', icon: Calendar },
      { href: 'content', label: 'Content', icon: PenSquare },
      { href: 'create', label: 'Create', icon: Lightbulb },
      { href: 'media', label: 'Files', icon: FolderOpen },
    ],
  },
  {
    label: 'Strategy',
    // SWOT, Strategy and Planning are temporarily hidden from the sidebar
    // (pages, routes and data remain intact). To restore, uncomment:
    //   { href: 'swot', label: 'SWOT', icon: Layers },
    //   { href: 'strategy', label: 'Strategy', icon: Target },
    //   { href: 'planning', label: 'Planning', icon: FileText },
    items: [],
  },
  {
    label: 'Calendar',
    // Calendar now sits in the Work group, right under Home.
    items: [],
  },
  {
    label: 'Insights',
    items: [{ href: 'inbox', label: 'Inbox', icon: Inbox, requiredPermission: 'content_edit' }, { href: 'analytics', label: 'Analytics', icon: BarChart3, requiredPermission: 'analytics' }],
  },
  {
    label: 'Settings',
    items: [
      { href: 'connect', label: 'Channels', icon: Plug },
      { href: 'members', label: 'Members', icon: Users, requiredPermission: 'team' },
      { href: 'settings', label: 'Workspace Settings', icon: Settings, requiredPermission: 'team' },
    ],
  },
]

// Minimum role required to open a workspace module via direct URL.
// null = any accepted workspace member. The workspace/[id]/layout already
// gates membership; these entries gate the admin/manager-only modules.
export const WORKSPACE_MODULE_MIN_ROLE: Record<string, WorkspaceRole | null> = {
  'settings/billing': 'admin',
}

/** Modules that need a checklist permission instead of a role. */
export const WORKSPACE_MODULE_MIN_PERMISSION: Record<string, MemberPermission> = {
  settings: 'team',
  members: 'team',
  analytics: 'analytics',
  inbox: 'content_edit',
}

export function getWorkspaceNavGroups(
  role: WorkspaceRole | null | undefined,
  permissions?: readonly string[],
): NavGroup[] {
  const perms = permissions ?? (role ? resolvePermissions(role, null) : [])
  return WORKSPACE_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.requiredPermission) return perms.includes(item.requiredPermission)
      if (item.requiredCapability) return hasPermission(role, item.requiredCapability)
      return true
    }),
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
export function canAccessWorkspaceModule(
  role: WorkspaceRole | null | undefined,
  href: string,
  permissions?: readonly string[],
): boolean {
  const need = WORKSPACE_MODULE_MIN_PERMISSION[href]
  if (need) {
    const perms = permissions ?? (role ? resolvePermissions(role, null) : [])
    return perms.includes(need)
  }
  const min = getWorkspaceModuleMinRole(href)
  if (min === null) return true
  if (!role) return false
  return ROLE_LEVEL[role] >= ROLE_LEVEL[min]
}