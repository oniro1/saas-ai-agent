import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const conversation = await prisma.conversation.findUnique({
      where: {
        id: params.id,
        companyId: session.user.companyId,
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    })

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversazione non trovata' },
        { status: 404 }
      )
    }

    return NextResponse.json(conversation)
  } catch (error) {
    console.error('Conversation detail error:', error)
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const body = await req.json() as { status?: string }
    const { status } = body

    if (!status || !['OPEN', 'WAITING_HUMAN', 'CLOSED'].includes(status)) {
      return NextResponse.json(
        { error: 'Stato non valido' },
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

    const updated = await prisma.conversation.update({
      where: { id: params.id },
      data: { status: status as 'OPEN' | 'WAITING_HUMAN' | 'CLOSED' },
    })

    // Track resolution analytics
    if (status === 'CLOSED') {
      await prisma.analyticsEvent.create({
        data: {
          companyId: session.user.companyId,
          type: 'RESOLVED',
          metadata: { conversationId: params.id, resolvedBy: session.user.id },
        },
      })
    }

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Conversation update error:', error)
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}
