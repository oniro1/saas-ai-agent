import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { logAudit } from '@/lib/utils/auditLog'
import { logger } from '@/lib/utils/logger'

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      undefined

    const document = await prisma.knowledgeDocument.findUnique({
      where: {
        id: params.id,
        companyId: session.user.companyId,
      },
    })

    if (!document) {
      return NextResponse.json(
        { error: 'Documento non trovato' },
        { status: 404 }
      )
    }

    await prisma.knowledgeDocument.delete({
      where: { id: params.id },
    })

    await logAudit({
      companyId: session.user.companyId,
      userId: session.user.id,
      action: 'KNOWLEDGE_DELETE',
      target: params.id,
      ip,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error({ error }, 'Knowledge delete error')
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}
