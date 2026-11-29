import {
  Calendar,
  CalendarDays,
  ClipboardList,
  FileText,
  Flag,
  Lightbulb,
  Target,
  Users,
  type LucideIcon,
} from 'lucide-react'

export type CalendarEventType =
  | 'task'
  | 'content'
  | 'campaign'
  | 'strategy'
  | 'planning'
  | 'meeting'
  | 'custom'
  | 'holiday'

export const CALENDAR_EVENT_TYPES: CalendarEventType[] = [
  'task',
  'content',
  'campaign',
  'strategy',
  'planning',
  'meeting',
  'custom',
  'holiday',
]

export interface CalendarAssignee {
  id: string
  name: string
  avatar: string | null
}

/** Serializable, normalized calendar event (safe to cross server actions). */
export interface CalendarEvent {
  id: string
  type: CalendarEventType
  title: string
  startDate: string
  endDate: string | null
  allDay: boolean
  color: string
  sourceId: string | null
  sourceTable: string | null
  assignee: CalendarAssignee | null
  description: string | null
  /** Content workflow status (content events only). */
  status?: string
  /** Social platforms (content events only). */
  platforms?: string[]
}

export interface EventTypeConfig {
  color: string
  icon: LucideIcon
  label: string
  shortLabel: string
}

export const EVENT_TYPE_CONFIG: Record<CalendarEventType, EventTypeConfig> = {
  task: { color: '#3b82f6', icon: ClipboardList, label: 'Task', shortLabel: 'Task' },
  content: { color: '#8b5cf6', icon: FileText, label: 'Content', shortLabel: 'Content' },
  campaign: { color: '#10b981', icon: Target, label: 'Campaign', shortLabel: 'Campaign' },
  strategy: { color: '#f59e0b', icon: Lightbulb, label: 'Strategy', shortLabel: 'Strategy' },
  planning: { color: '#ef4444', icon: CalendarDays, label: 'Planning', shortLabel: 'Planning' },
  meeting: { color: '#6366f1', icon: Users, label: 'Meeting', shortLabel: 'Meeting' },
  custom: { color: '#0066cc', icon: Flag, label: 'Custom', shortLabel: 'Custom' },
  holiday: { color: '#f59e0b', icon: Calendar, label: 'Holiday', shortLabel: 'Holiday' },
}

export const DEFAULT_VISIBLE_TYPES: CalendarEventType[] = ['task', 'content', 'campaign', 'strategy', 'planning', 'meeting', 'custom', 'holiday']

// Navigation targets for each event type. Holidays are informational only.
export const EVENT_NAVIGATION: Record<CalendarEventType, (workspaceId: string, sourceId: string) => string> = {
  task: (ws, id) => `/workspace/${ws}/tasks?task=${id}`,
  content: (ws, id) => `/workspace/${ws}/content/${id}`,
  campaign: (ws, id) => `/workspace/${ws}/campaigns/${id}`,
  strategy: (ws, id) => `/workspace/${ws}/strategy/${id}`,
  planning: (ws, id) => `/workspace/${ws}/planning?item=${id}`,
  meeting: (ws, id) => `/workspace/${ws}/calendar?event=${id}`,
  custom: (ws, id) => `/workspace/${ws}/calendar?event=${id}`,
  holiday: () => '',
}
