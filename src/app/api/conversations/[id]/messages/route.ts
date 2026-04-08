import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { logger } from '@/lib/utils/logger'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Widget public access — no auth required, just find conversation by ID
    const conversation = await prisma.conversation.findUnique({
      where: { id: params.id },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 20,
        },
      },
    })

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversazione non trovata' },
        { status: 404 }
      )
    }

    return NextResponse.json({ messages: conversation.messages })
  } catch (error) {
    logger.error({ error }, 'Messages GET error')
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const body = await req.json() as { content?: string; role?: string }
    const { content } = body

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: 'Contenuto del messaggio obbligatorio' },
        { status: 400 }
      )
    }

    const conversation = await prisma.conversation.findUnique({
      where: {
        id: params.id,
        companyId: session.user.companyId,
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
        { error: 'Conversazione chiusa' },
        { status: 400 }
      )
    }

    const message = await prisma.message.create({
      data: {
        conversationId: params.id,
        role: 'HUMAN',
        content: content.trim(),
      },
    })

    await prisma.conversation.update({
      where: { id: params.id },
      data: { updatedAt: new Date() },
    })

    return NextResponse.json(message, { status: 201 })
  } catch (error) {
    logger.error({ error }, 'Message create error')
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}
