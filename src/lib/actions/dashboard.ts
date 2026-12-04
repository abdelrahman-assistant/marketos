'use server'

import { rpc } from '@/lib/api-client'
import type { DashboardData } from '@/api/handlers/dashboard'

export type {
  DashboardMetricsData,
  DashboardProgressData,
  DashboardUpcomingItem,
  DashboardActivityItem,
  DashboardData,
  DashboardEvents,
} from '@/api/handlers/dashboard'

export async function getWorkspaceDashboardData(workspaceId: string): Promise<DashboardData> {
  return rpc<DashboardData>('dashboard', 'getWorkspaceDashboardData', workspaceId)
}
