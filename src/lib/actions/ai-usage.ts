'use server'

import { prisma } from '@/lib/prisma'

export async function logAiUsage(
  userId: string,
  workspaceId: string,
  generations: number,
  model: string,
) {
  try {
    await prisma.aiUsageLog.create({
      data: {
        userId,
        workspaceId,
        feature: 'ai_generation',
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: generations,
        model,
      },
    })
  } catch (err) {
    console.error('logAiUsage exception:', err)
  }
}
