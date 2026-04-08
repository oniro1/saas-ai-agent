import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const subscription = await prisma.subscription.findUnique({
      where: { companyId: session.user.companyId },
    })

    if (!subscription) {
      return NextResponse.json({
        plan: 'FREE',
        status: 'active',
        messagesUsed: 0,
        messagesLimit: 100,
        currentPeriodEnd: null,
      })
    }

    return NextResponse.json({
      plan: subscription.plan,
      status: subscription.status,
      messagesUsed: subscription.messagesUsed,
      messagesLimit: subscription.messagesLimit,
      currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
    })
  } catch {
    return NextResponse.json({ error: 'Errore interno del server' }, { status: 500 })
  }
}
