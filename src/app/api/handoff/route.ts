import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { logAudit } from '@/lib/utils/auditLog'
import { sendHandoffNotification } from '@/lib/email/templates'
import { logger } from '@/lib/utils/logger'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      undefined

    const body = await req.json() as {
      conversationId?: string
      message?: string
    }
    const { conversationId, message } = body

    if (!conversationId) {
      return NextResponse.json(
        { error: 'conversationId è obbligatorio' },
        { status: 400 }
      )
    }

    const conversation = await prisma.conversation.findUnique({
      where: {
        id: conversationId,
        companyId: session.user.companyId,
      },
      include: {
        messages: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    })

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversazione non trovata' },
        { status: 404 }
      )
    }

    if (conversation.status === 'CLOSED') {
      return NextResponse.json(
        { error: 'Conversazione già chiusa' },
        { status: 400 }
      )
    }

    // Update conversation status to WAITING_HUMAN
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { status: 'WAITING_HUMAN' },
    })

    // Add system message to conversation
    const handoffMessage =
      message ??
      `L'operatore ${session.user.name} ha preso in carico questa conversazione.`

    await prisma.message.create({
      data: {
        conversationId,
        role: 'HUMAN',
        content: handoffMessage,
      },
    })

    // Track handoff analytics
    await prisma.analyticsEvent.create({
      data: {
        companyId: session.user.companyId,
        type: 'HANDOFF',
        metadata: {
          conversationId,
          agentId: session.user.id,
          agentName: session.user.name,
        },
      },
    })

    // Audit log
    await logAudit({
      companyId: session.user.companyId,
      userId: session.user.id,
      action: 'HANDOFF',
      target: conversationId,
      ip,
    })

    // Send notification email to admin
    const adminUser = await prisma.user.findFirst({
      where: { companyId: session.user.companyId, role: 'ADMIN' },
    })

    if (adminUser) {
      const summary = conversation.messages
        .reverse()
        .map((m) => `${m.role}: ${m.content.slice(0, 100)}`)
        .join('\n')

      sendHandoffNotification(adminUser.email, conversationId, summary).catch(
        (err) => logger.error({ err }, 'Failed to send handoff notification email')
      )
    }

    return NextResponse.json({ success: true, conversationId })
  } catch (error) {
    logger.error({ error }, 'Handoff error')
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}
