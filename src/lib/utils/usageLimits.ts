import { prisma } from '@/lib/db/prisma'

export async function checkMessageLimit(
  companyId: string
): Promise<{ allowed: boolean; used: number; limit: number }> {
  let subscription = await prisma.subscription.findUnique({
    where: { companyId },
  })

  if (!subscription) {
    // Auto-create FREE subscription
    subscription = await prisma.subscription.create({
      data: { companyId, plan: 'FREE', messagesLimit: 100, messagesUsed: 0 },
    })
  }

  const { messagesUsed, messagesLimit } = subscription

  // -1 means unlimited (ENTERPRISE)
  if (messagesLimit === -1) {
    return { allowed: true, used: messagesUsed, limit: messagesLimit }
  }

  return {
    allowed: messagesUsed < messagesLimit,
    used: messagesUsed,
    limit: messagesLimit,
  }
}

export async function incrementMessageCount(companyId: string): Promise<void> {
  await prisma.subscription.upsert({
    where: { companyId },
    update: { messagesUsed: { increment: 1 } },
    create: {
      companyId,
      plan: 'FREE',
      messagesLimit: 100,
      messagesUsed: 1,
    },
  })
}
