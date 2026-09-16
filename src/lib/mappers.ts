import type {
  Content as PrismaContent,
  ContentItem as PrismaContentItem,
  Workspace as PrismaWorkspace,
  Campaign as PrismaCampaign,
  ConnectedAccount as PrismaConnectedAccount,
  PublishLog as PrismaPublishLog,
  SharedLink as PrismaSharedLink,
  Plan as PrismaPlan,
  Subscription as PrismaSubscription,
  ContentShare as PrismaContentShare,
  PlanningDocument as PrismaPlanningDocument,
  PlanningItem as PrismaPlanningItem,
  PlanningShare as PrismaPlanningShare,
  Strategy as PrismaStrategy,
  StrategyTemplate as PrismaStrategyTemplate,
  StrategyShare as PrismaStrategyShare,
  StrategyVersion as PrismaStrategyVersion,
  StrategyComment as PrismaStrategyComment,
  SwotCard as PrismaSwotCard,
  Media as PrismaMedia,
} from '@prisma/client'
import type {
  Workspace,
  Content,
  ContentItem,
  Campaign,
  ConnectedAccount,
  PublishLog,
  SharedLink,
  Plan,
  Subscription,
  ContentShare,
  PlanningDocument,
  PlanningItem,
  PlanningShare,
  Strategy,
  StrategyTemplate,
  StrategyShare,
  StrategyVersion,
  StrategyComment,
  SwotCard,
  MediaItem,
} from '@/types'

export function mapWorkspace(w: PrismaWorkspace): Workspace {
  return {
    id: w.id,
    name: w.name,
    owner_id: w.ownerId,
    logo_url: w.logoUrl,
    description: w.description,
    theme_color: w.themeColor,
    settings: (w.settings as Record<string, unknown>) ?? {},
    created_at: w.createdAt.toISOString(),
    updated_at: w.updatedAt.toISOString(),
    deleted_at: w.deletedAt ? w.deletedAt.toISOString() : null,
    suspended_at: w.suspendedAt ? w.suspendedAt.toISOString() : null,
    archived_at: w.archivedAt ? w.archivedAt.toISOString() : null,
  }
}

export function mapContent(c: PrismaContent): Content {
  return {
    id: c.id,
    workspace_id: c.workspaceId,
    title: c.title,
    caption: c.caption,
    platform: c.platform as Content['platform'],
    platforms: c.platforms as Content['platforms'],
    status: c.status as Content['status'],
    campaign_id: c.campaignId,
    media_urls: c.mediaUrls,
    scheduled_at: c.scheduledAt ? c.scheduledAt.toISOString() : null,
    planned_at: c.plannedAt ? c.plannedAt.toISOString() : null,
    published_at: c.publishedAt ? c.publishedAt.toISOString() : null,
    assigned_to: c.assignedTo,
    reviewer_id: c.reviewerId,
    review_notes: c.reviewNotes,
    submitted_for_review_at: c.submittedForReviewAt ? c.submittedForReviewAt.toISOString() : null,
    approved_by: c.approvedBy,
    approved_at: c.approvedAt ? c.approvedAt.toISOString() : null,
    created_at: c.createdAt.toISOString(),
    updated_at: c.updatedAt.toISOString(),
    deleted_at: c.deletedAt ? c.deletedAt.toISOString() : null,
  }
}

export function mapContentItem(c: PrismaContentItem): ContentItem {
  return {
    id: c.id,
    workspace_id: c.workspaceId,
    title: c.title,
    type: c.type as ContentItem['type'],
    description: c.description,
    status: c.status as ContentItem['status'],
    created_by_id: c.createdById,
    created_at: c.createdAt.toISOString(),
    updated_at: c.updatedAt.toISOString(),
    deleted_at: c.deletedAt ? c.deletedAt.toISOString() : null,
    source: 'library',
    legacy_id: null,
  }
}

export function mapCampaign(c: PrismaCampaign): Campaign {
  return {
    id: c.id,
    workspace_id: c.workspaceId,
    name: c.name,
    goal: c.goal,
    start_date: c.startDate ? c.startDate.toISOString() : null,
    end_date: c.endDate ? c.endDate.toISOString() : null,
    priority: c.priority,
    status: c.status,
    created_at: c.createdAt.toISOString(),
    updated_at: c.updatedAt.toISOString(),
    deleted_at: c.deletedAt ? c.deletedAt.toISOString() : null,
  }
}

export function mapConnectedAccount(a: PrismaConnectedAccount): ConnectedAccount {
  return {
    id: a.id,
    workspace_id: a.workspaceId,
    platform: a.platform as ConnectedAccount['platform'],
    account_name: a.accountName,
    account_id: a.accountId,
    access_token: a.accessToken,
    refresh_token: a.refreshToken,
    token_expires_at: a.tokenExpiresAt ? a.tokenExpiresAt.toISOString() : null,
    status: a.status as ConnectedAccount['status'],
    created_at: a.createdAt.toISOString(),
    updated_at: a.updatedAt.toISOString(),
  }
}

export function mapPublishLog(p: PrismaPublishLog): PublishLog {
  return {
    id: p.id,
    content_id: p.contentId ?? '',
    connected_account_id: p.connectedAccountId ?? '',
    status: p.status as PublishLog['status'],
    platform_post_id: p.platformPostId,
    platform_post_url: p.platformPostUrl,
    error_message: p.errorMessage,
    attempted_at: p.attemptedAt.toISOString(),
    published_at: p.publishedAt ? p.publishedAt.toISOString() : null,
  }
}

export function mapSharedLink(s: PrismaSharedLink): SharedLink {
  return {
    id: s.id,
    workspace_id: s.workspaceId,
    slug: s.slug,
    is_active: s.isActive,
    created_at: s.createdAt.toISOString(),
  }
}

export function mapPlan(p: PrismaPlan): Plan {
  return {
    id: p.id,
    name: p.name,
    price_egp: p.priceEgp,
    price_egp_annual: p.priceEgpAnnual ?? null,
    workspace_limit: p.workspaceLimit,
    posts_per_month: p.postsPerMonth,
    ai_generations_per_day: p.aiGenerationsPerDay,
    storage_mb: p.storageMb,
    has_publishing: p.hasPublishing,
    is_active: p.isActive,
    trial_days: p.trialDays,
    sort_order: p.sortOrder,
    created_at: p.createdAt.toISOString(),
    updated_at: p.updatedAt.toISOString(),
    deleted_at: p.deletedAt ? p.deletedAt.toISOString() : null,
    features: (p.features as Record<string, unknown>) ?? undefined,
  }
}

export function mapSubscription(s: PrismaSubscription): Subscription {
  return {
    id: s.id,
    user_id: s.userId,
    workspace_id: s.workspaceId ?? null,
    plan_id: s.planId,
    status: s.status as Subscription['status'],
    started_at: s.startedAt.toISOString(),
    expires_at: s.expiresAt ? s.expiresAt.toISOString() : null,
    canceled_at: s.canceledAt ? s.canceledAt.toISOString() : null,
    trial_started_at: s.trialStartedAt ? s.trialStartedAt.toISOString() : null,
    trial_ends_at: s.trialEndsAt ? s.trialEndsAt.toISOString() : null,
    grace_period_ends_at: s.gracePeriodEndsAt ? s.gracePeriodEndsAt.toISOString() : null,
    payment_provider: s.paymentProvider ?? null,
    payment_id: s.paymentId ?? null,
    amount_egp: s.amountEgp ?? null,
    deleted_at: s.deletedAt ? s.deletedAt.toISOString() : null,
  }
}

export function mapContentShare(s: PrismaContentShare): ContentShare {
  return {
    id: s.id,
    content_id: s.contentId,
    public_id: s.publicId,
    created_at: s.createdAt.toISOString(),
    created_by: s.createdBy ?? null,
    revoked_at: s.revokedAt ? s.revokedAt.toISOString() : null,
  }
}

export function mapPlanningDocument(d: PrismaPlanningDocument): PlanningDocument {
  return {
    id: d.id,
    workspace_id: d.workspaceId,
    name: d.name,
    brand: d.brand,
    month: d.month ?? null,
    year: d.year ?? null,
    description: d.description,
    color: d.color,
    template: d.template,
    status: d.status as PlanningDocument['status'],
    owner_name: d.ownerName,
    created_at: d.createdAt.toISOString(),
    updated_at: d.updatedAt.toISOString(),
    deleted_at: d.deletedAt ? d.deletedAt.toISOString() : null,
  }
}

export function mapPlanningItem(i: PrismaPlanningItem): PlanningItem {
  return {
    id: i.id,
    workspace_id: i.workspaceId,
    document_id: i.documentId,
    week: i.week,
    planned_date: i.plannedDate ? i.plannedDate.toISOString() : null,
    platform: i.platform as PlanningItem['platform'],
    content_type: i.contentType as PlanningItem['content_type'],
    topic: i.topic,
    goal: i.goal,
    content_pillar: i.contentPillar,
    campaign: i.campaign ?? null,
    cta: i.cta ?? null,
    status: i.status as PlanningItem['status'],
    notes: i.notes ?? null,
    content_id: i.contentId ?? null,
    created_at: i.createdAt.toISOString(),
    updated_at: i.updatedAt.toISOString(),
    deleted_at: i.deletedAt ? i.deletedAt.toISOString() : null,
  }
}

export function mapPlanningShare(s: PrismaPlanningShare): PlanningShare {
  return {
    id: s.id,
    document_id: s.documentId,
    public_id: s.publicId,
    created_at: s.createdAt.toISOString(),
    created_by: s.createdBy ?? null,
    revoked_at: s.revokedAt ? s.revokedAt.toISOString() : null,
  }
}

export function mapStrategy(s: PrismaStrategy): Strategy {
  return {
    id: s.id,
    workspace_id: s.workspaceId,
    title: s.title,
    brand_name: s.brandName,
    industry: s.industry,
    description: s.description,
    website: s.website ?? '',
    logo_url: s.logoUrl ?? '',
    goals: (s.goals as Record<string, unknown>) ?? {},
    audience: (s.audience as Record<string, unknown>) ?? {},
    brand_voice: (s.brandVoice as Record<string, unknown>) ?? {},
    content_pillars: (s.contentPillars as Record<string, unknown>[]) ?? [],
    content: (s.content as Record<string, unknown> | null) ?? null,
    status: s.status as Strategy['status'],
    tags: s.tags,
    emoji: s.emoji,
    cover_url: s.coverUrl ?? '',
    is_complete: s.isComplete,
    created_by: s.createdBy ?? null,
    created_by_name: s.createdByName,
    created_at: s.createdAt.toISOString(),
    updated_at: s.updatedAt.toISOString(),
    published_at: s.publishedAt ? s.publishedAt.toISOString() : null,
    archived_at: s.archivedAt ? s.archivedAt.toISOString() : null,
    campaign: s.campaign,
    objective: s.objective,
    target_audience: s.targetAudience,
    primary_persona: s.primaryPersona,
    pain_points: s.painPoints,
    goals_text: s.goalsText,
    kpis: s.kpis,
    duration: s.duration,
    competitors: s.competitors,
    channels: s.channels,
    publishing_frequency: s.publishingFrequency,
    tone_of_voice: s.toneOfVoice,
    brand_personality: s.brandPersonality,
    writing_style: s.writingStyle,
    cta_style: s.ctaStyle,
    language: s.language,
    collaborators: s.collaborators,
  }
}

export function mapStrategyVersion(s: PrismaStrategyVersion): StrategyVersion {
  return {
    id: s.id,
    strategy_id: s.strategyId,
    version: s.version,
    title: s.title,
    content: (s.content as Record<string, unknown> | null) ?? null,
    status: s.status,
    created_at: s.createdAt.toISOString(),
    created_by: s.createdBy ?? null,
  }
}

export function mapStrategyComment(s: PrismaStrategyComment): StrategyComment {
  return {
    id: s.id,
    strategy_id: s.strategyId,
    user_id: s.userId,
    parent_id: s.parentId ?? null,
    text: s.text,
    selection: (s.selection as Record<string, unknown> | null) ?? null,
    resolved_at: s.resolvedAt ? s.resolvedAt.toISOString() : null,
    created_at: s.createdAt.toISOString(),
  }
}

export function mapMediaItem(m: PrismaMedia): MediaItem {
  return {
    id: m.id,
    workspace_id: m.workspaceId,
    cloudinary_id: m.cloudinaryId,
    url: m.url,
    filename: m.filename,
    mime_type: m.mimeType,
    size_bytes: m.sizeBytes,
    width: m.width ?? null,
    height: m.height ?? null,
    alt_text: m.altText ?? '',
    created_at: m.createdAt.toISOString(),
    deleted_at: m.deletedAt ? m.deletedAt.toISOString() : null,
  }
}

export function mapStrategyTemplate(t: PrismaStrategyTemplate): StrategyTemplate {
  return {
    id: t.id,
    workspace_id: t.workspaceId ?? null,
    name: t.name,
    category: t.category,
    emoji: t.emoji,
    description: t.description,
    content: (t.content as Record<string, unknown> | null) ?? null,
    metadata: (t.metadata as Record<string, unknown>) ?? {},
    is_favorite: t.isFavorite,
    is_system: t.isSystem,
    created_at: t.createdAt.toISOString(),
    updated_at: t.updatedAt.toISOString(),
  }
}

export function mapStrategyShare(s: PrismaStrategyShare): StrategyShare {
  return {
    id: s.id,
    strategy_id: s.strategyId,
    public_id: s.publicId,
    created_at: s.createdAt.toISOString(),
    created_by: s.createdBy ?? null,
    revoked_at: s.revokedAt ? s.revokedAt.toISOString() : null,
  }
}

export function mapSwotCard(c: PrismaSwotCard): SwotCard {
  return {
    id: c.id,
    workspace_id: c.workspaceId,
    category: c.category as SwotCard['category'],
    title: c.title,
    description: c.description,
    priority: c.priority as SwotCard['priority'],
    owner_id: c.ownerId ?? null,
    tags: c.tags,
    notes: c.notes,
    order_num: c.orderNum,
    created_at: c.createdAt.toISOString(),
    updated_at: c.updatedAt.toISOString(),
    deleted_at: c.deletedAt ? c.deletedAt.toISOString() : null,
  }
}
