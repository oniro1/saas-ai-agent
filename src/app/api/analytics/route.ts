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

    const companyId = session.user.companyId

    const [
      totalConversations,
      openConversations,
      waitingHuman,
      closedConversations,
      totalMessages,
      handoffCount,
      resolvedCount,
      conversationsStarted,
    ] = await Promise.all([
      prisma.conversation.count({ where: { companyId } }),
      prisma.conversation.count({ where: { companyId, status: 'OPEN' } }),
      prisma.conversation.count({
        where: { companyId, status: 'WAITING_HUMAN' },
      }),
      prisma.conversation.count({ where: { companyId, status: 'CLOSED' } }),
      prisma.message.count({
        where: { conversation: { companyId } },
      }),
      prisma.analyticsEvent.count({
        where: { companyId, type: 'HANDOFF' },
      }),
      prisma.analyticsEvent.count({
        where: { companyId, type: 'RESOLVED' },
      }),
      prisma.analyticsEvent.count({
        where: { companyId, type: 'CONVERSATION_STARTED' },
      }),
    ])

    const automationRate =
      totalConversations > 0
        ? Math.round(
            ((totalConversations - handoffCount) / totalConversations) * 100
          )
        : 100

    // Get recent conversations (last 7 days) for chart data
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const recentEvents = await prisma.analyticsEvent.findMany({
      where: {
        companyId,
        type: 'CONVERSATION_STARTED',
        createdAt: { gte: sevenDaysAgo },
      },
      orderBy: { createdAt: 'asc' },
    })

    // Group by day
    const dailyData: Record<string, number> = {}
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const key = date.toISOString().split('T')[0]
      if (key) {
        dailyData[key] = 0
      }
    }

    for (const event of recentEvents) {
      const key = event.createdAt.toISOString().split('T')[0]
      if (key && key in dailyData) {
        dailyData[key]++
      }
    }

    const chartData = Object.entries(dailyData).map(([date, count]) => ({
      date,
      conversations: count,
    }))

    return NextResponse.json({
      totalConversations,
      openConversations,
      waitingHuman,
      closedConversations,
      totalMessages,
      handoffCount,
      resolvedCount,
      conversationsStarted,
      automationRate,
      chartData,
    })
  } catch (error) {
    console.error('Analytics error:', error)
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}
