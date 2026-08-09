'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { createStrategy } from '@/lib/actions/strategy'
import type { StrategyTemplate } from '@/types'

const LIST_FIELDS = 'id, name, category, emoji, description, is_favorite, is_system, created_at, updated_at'

export async function listTemplates(workspaceId: string): Promise<StrategyTemplate[]> {
  await requireWorkspaceAccess(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('strategy_templates')
    .select('*')
    .or(`is_system.eq.true,workspace_id.eq.${workspaceId}`)
    .is('deleted_at', null)
    .order('is_system', { ascending: false })
    .order('updated_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as StrategyTemplate[]) || []
}

export async function listTemplatesSummary(workspaceId: string): Promise<StrategyTemplate[]> {
  await requireWorkspaceAccess(workspaceId)
  const { supabase } = await requireUser()

  const { data, error } = await supabase
    .from('strategy_templates')
    .select(LIST_FIELDS)
    .or(`is_system.eq.true,workspace_id.eq.${workspaceId}`)
    .is('deleted_at', null)
    .order('is_system', { ascending: false })
    .order('updated_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data as StrategyTemplate[]) || []
}

export async function createStrategyFromTemplate(workspaceId: string, templateId: string) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data: template, error } = await supabase
    .from('strategy_templates')
    .select('id, workspace_id, name, emoji, content')
    .eq('id', templateId)
    .is('deleted_at', null)
    .single()

  if (error || !template) throw new Error('Template not found')
  if (template.workspace_id && template.workspace_id !== workspaceId) throw new Error('Forbidden')

  return createStrategy(workspaceId, {
    title: template.name,
    emoji: template.emoji,
    content: template.content,
  })
}

export async function createTemplate(
  workspaceId: string,
  data: {
    name: string
    category: string
    emoji: string
    description: string
    content: Record<string, unknown> | null
    metadata?: Record<string, unknown>
  },
) {
  await requireWorkspaceOwner(workspaceId)
  const { supabase } = await requireUser()

  const { data: inserted, error } = await supabase
    .from('strategy_templates')
    .insert({
      workspace_id: workspaceId,
      name: data.name,
      category: data.category,
      emoji: data.emoji,
      description: data.description,
      content: data.content,
      metadata: data.metadata ?? {},
      is_system: false,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/strategy/templates')
  return inserted as StrategyTemplate
}

export async function duplicateTemplate(templateId: string) {
  const { supabase } = await requireUser()

  const { data: template, error } = await supabase
    .from('strategy_templates')
    .select('*')
    .eq('id', templateId)
    .single()

  if (error || !template) throw new Error('Template not found')

  const workspaceId = template.workspace_id || (await resolveWorkspaceForSystemTemplate())
  if (!workspaceId) throw new Error('Template not found')
  await requireWorkspaceOwner(workspaceId)

  const { data: inserted, error: insertError } = await supabase
    .from('strategy_templates')
    .insert({
      workspace_id: workspaceId,
      name: `${template.name} (نسخة)`,
      category: template.category,
      emoji: template.emoji,
      description: template.description,
      content: template.content,
      metadata: template.metadata ?? {},
      is_favorite: false,
      is_system: false,
    })
    .select()
    .single()

  if (insertError) throw new Error(insertError.message)
  revalidatePath('/strategy/templates')
  return inserted as StrategyTemplate
}

async function resolveWorkspaceForSystemTemplate(): Promise<string | null> {
  const { supabase, user } = await requireUser()
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .limit(1)
    .maybeSingle()
  return workspace?.id ?? null
}

export async function deleteTemplate(templateId: string) {
  const { supabase } = await requireUser()

  const { data: template } = await supabase
    .from('strategy_templates')
    .select('workspace_id')
    .eq('id', templateId)
    .single()

  if (!template || template.workspace_id === null) {
    if (!template) throw new Error('Template not found')
    throw new Error('System templates cannot be deleted')
  }

  await requireWorkspaceOwner(template.workspace_id)

  const { error } = await supabase
    .from('strategy_templates')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', templateId)

  if (error) throw new Error(error.message)
  revalidatePath('/strategy/templates')
}

export async function toggleFavoriteTemplate(templateId: string) {
  const { supabase } = await requireUser()

  const { data: template } = await supabase
    .from('strategy_templates')
    .select('workspace_id, is_favorite')
    .eq('id', templateId)
    .single()

  if (!template) throw new Error('Template not found')
  if (template.workspace_id) await requireWorkspaceOwner(template.workspace_id)

  const { error } = await supabase
    .from('strategy_templates')
    .update({ is_favorite: !template.is_favorite, updated_at: new Date().toISOString() })
    .eq('id', templateId)

  if (error) throw new Error(error.message)
  revalidatePath('/strategy/templates')
}

export async function exportTemplate(templateId: string) {
  const { supabase } = await requireUser()

  const { data: template } = await supabase
    .from('strategy_templates')
    .select('*')
    .eq('id', templateId)
    .single()

  if (!template) throw new Error('Template not found')
  if (template.workspace_id) await requireWorkspaceOwner(template.workspace_id)

  return {
    name: template.name,
    category: template.category,
    emoji: template.emoji,
    description: template.description,
    content: template.content,
    metadata: template.metadata ?? {},
  }
}

export async function importTemplate(
  workspaceId: string,
  payload: {
    name: string
    category: string
    emoji: string
    description: string
    content: Record<string, unknown> | null
    metadata?: Record<string, unknown>
  },
) {
  await requireWorkspaceOwner(workspaceId)
  return createTemplate(workspaceId, payload)
}
