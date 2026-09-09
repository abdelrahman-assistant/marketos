/* eslint-disable @typescript-eslint/no-explicit-any */
'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { Prisma } from '@prisma/client'

async function requirePortfolioAdmin() {
  const user = await getCurrentUser()
  if (!user) throw new Error('Unauthorized')

  // Check if user is owner of any workspace
  const ownedWorkspace = await prisma.workspace.findFirst({
    where: { ownerId: user.id },
  })

  // Or if user is an admin member in any workspace
  const adminMember = await prisma.workspaceMember.findFirst({
    where: { userId: user.id, role: 'admin', acceptedAt: { not: null } },
  })

  if (!ownedWorkspace && !adminMember) {
    throw new Error('Forbidden: Only ADMIN users can access the portfolio builder.')
  }

  return user
}

export async function getOrCreateProfile() {
  const user = await requirePortfolioAdmin()

  let profile = await prisma.userProfile.findUnique({
    where: { userId: user.id },
    include: {
      pages: {
        include: { sections: { orderBy: { sectionOrder: 'asc' } } },
        orderBy: { pageOrder: 'asc' },
      },
      projectPages: {
        include: { items: { orderBy: { sortOrder: 'asc' } } },
        orderBy: { sortOrder: 'asc' }
      }
    },
  })

  if (!profile) {
    // Generate a default URL-safe username
    const baseUsername = (user.displayName || user.email?.split('@')[0] || 'user')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
    
    let username = baseUsername
    let counter = 1
    while (await prisma.userProfile.findUnique({ where: { username } })) {
      username = `${baseUsername}${counter}`
      counter++
    }

    profile = await prisma.userProfile.create({
      data: {
        userId: user.id,
        username,
        displayName: user.displayName || '',
        appearance: {
          colorMode: 'light',
          theme: 'classic-dark',
          font: 'inter',
          primaryColor: '#0066cc'
        } as Prisma.InputJsonValue,
        localized: {
          displayName: { en: user.displayName || '', ar: '' },
          bio: { en: '', ar: '' },
          professionalTitle: { en: '', ar: '' }
        } as Prisma.InputJsonValue,
        contactLinks: [] as Prisma.InputJsonValue,
        pages: {
          create: {
            title: 'Home',
            slug: 'home',
            sections: {
              create: [
                { sectionType: 'hero', sectionOrder: 1, content: { title: {en: '', ar: ''}, subtitle: {en: '', ar: ''} } as Prisma.InputJsonValue, settings: { isVisible: true } as Prisma.InputJsonValue },
                { sectionType: 'about', sectionOrder: 2, content: { text: {en: '', ar: ''} } as Prisma.InputJsonValue, settings: { isVisible: true } as Prisma.InputJsonValue },
                { sectionType: 'skills', sectionOrder: 3, content: { skills: [] } as Prisma.InputJsonValue, settings: { isVisible: true } as Prisma.InputJsonValue },
                { sectionType: 'services', sectionOrder: 4, content: { items: [] } as Prisma.InputJsonValue, settings: { isVisible: true } as Prisma.InputJsonValue },
                { sectionType: 'projects', sectionOrder: 5, content: { title: {en: 'Projects', ar: 'المشاريع'} } as Prisma.InputJsonValue, settings: { isVisible: true } as Prisma.InputJsonValue },
                { sectionType: 'contact', sectionOrder: 6, content: { title: {en: 'Contact Me', ar: 'تواصل معي'} } as Prisma.InputJsonValue, settings: { isVisible: true } as Prisma.InputJsonValue },
              ]
            }
          }
        }
      },
      include: {
        pages: {
          include: { sections: { orderBy: { sectionOrder: 'asc' } } },
          orderBy: { pageOrder: 'asc' },
        },
        projectPages: {
          include: { items: { orderBy: { sortOrder: 'asc' } } },
          orderBy: { sortOrder: 'asc' }
        }
      },
    })
  }

  return profile
}

export async function updatePortfolio(data: {
  id: string,
  username?: string,
  avatarUrl?: string,
  appearance?: any,
  localized?: any,
  contactLinks?: any,
  sections?: any[],
  projects?: any[]
}) {
  try {
    const user = await requirePortfolioAdmin()
    
    if (data.username) {
      const existing = await prisma.userProfile.findUnique({ where: { username: data.username } })
      if (existing && existing.userId !== user.id) {
        return { success: false, error: 'Username is already taken' }
      }
    }

    // Update profile
    await prisma.userProfile.update({
      where: { userId: user.id },
      data: {
        username: data.username,
        avatarUrl: data.avatarUrl,
        appearance: data.appearance,
        localized: data.localized,
        contactLinks: data.contactLinks,
      },
    })

    // Update sections if provided
    if (data.sections && data.sections.length > 0) {
      // Assuming we only update existing sections of the 'home' page for now
      for (const sec of data.sections) {
        if (sec.id) {
          await prisma.pageSection.update({
            where: { id: sec.id },
            data: {
              sectionOrder: sec.sectionOrder,
              content: sec.content,
              settings: sec.settings,
            }
          })
        }
      }
    }

    // Update projects if provided
    if (data.projects) {
      for (const proj of data.projects) {
        if (proj.id) {
          const projectData = {
            title: proj.title || 'Untitled',
            slug: proj.slug || `project-${proj.id}`,
            description: proj.description,
            coverImage: proj.coverImage,
            tags: proj.tags || [],
            sortOrder: proj.sortOrder || 0,
            content: proj.content || {},
          }

          // Upsert the project page
          await prisma.projectPage.upsert({
            where: { id: proj.id },
            create: {
              id: proj.id,
              profileId: data.id,
              ...projectData,
            },
            update: projectData,
          })

          // Update items: delete all existing and re-insert to avoid duplicates
          await prisma.projectItem.deleteMany({ where: { projectId: proj.id } })
          if (proj.items && proj.items.length > 0) {
            await prisma.projectItem.createMany({
              data: proj.items.map((item: any) => ({
                projectId: proj.id,
                type: item.type,
                workspaceItemId: item.workspaceItemId,
                externalUrl: item.externalUrl,
                textContent: item.textContent,
                imageUrl: item.imageUrl,
                title: item.title,
                sortOrder: item.sortOrder || 0
              }))
            })
          }
        }
      }
      
      // Handle deleted projects
      const existingProjects = await prisma.projectPage.findMany({ where: { profileId: data.id } })
      const incomingIds = data.projects.map((p: any) => p.id)
      for (const ep of existingProjects) {
        if (!incomingIds.includes(ep.id)) {
          await prisma.projectPage.delete({ where: { id: ep.id } })
        }
      }
    }

    revalidatePath('/profile/builder')
    if (data.username) {
      revalidatePath(`/u/${data.username}`)
    }
    
    return { success: true }
  } catch (error: any) {
    console.error('updatePortfolio error:', error)
    return { success: false, error: error.message || 'Failed to save portfolio' }
  }
}

export async function getAdminWorkspaceContent() {
  const user = await requirePortfolioAdmin()

  // Get workspaces where user is owner or admin
  const ownedWorkspaces = await prisma.workspace.findMany({
    where: { ownerId: user.id },
    select: { id: true, name: true }
  })
  
  const memberWorkspaces = await prisma.workspaceMember.findMany({
    where: { userId: user.id, role: 'admin', acceptedAt: { not: null } },
    select: { workspaceId: true, workspace: { select: { name: true } } }
  })
  
  const workspaceIds = Array.from(new Set([
    ...ownedWorkspaces.map(w => w.id),
    ...memberWorkspaces.map(m => m.workspaceId)
  ]))
  
  const workspaceNames = new Map<string, string>()
  ownedWorkspaces.forEach(w => workspaceNames.set(w.id, w.name))
  memberWorkspaces.forEach(m => workspaceNames.set(m.workspaceId, m.workspace.name))

  // Fetch content from these workspaces
  const [strategies, contentPlans, posts, media] = await Promise.all([
    prisma.strategy.findMany({
      where: { workspaceId: { in: workspaceIds }, archivedAt: null },
      select: { id: true, title: true, workspaceId: true, updatedAt: true }
    }),
    prisma.planningDocument.findMany({
      where: { workspaceId: { in: workspaceIds }, deletedAt: null },
      select: { id: true, name: true, workspaceId: true, updatedAt: true }
    }),
    prisma.content.findMany({
      where: { workspaceId: { in: workspaceIds }, deletedAt: null },
      select: { id: true, title: true, workspaceId: true, platform: true, updatedAt: true }
    }),
    prisma.media.findMany({
      where: { workspaceId: { in: workspaceIds }, deletedAt: null },
      select: { id: true, filename: true, url: true, workspaceId: true, mimeType: true, createdAt: true }
    })
  ])

  return {
    workspaces: Array.from(workspaceNames.entries()).map(([id, name]) => ({ id, name })),
    strategies,
    contentPlans,
    posts,
    media
  }
}
