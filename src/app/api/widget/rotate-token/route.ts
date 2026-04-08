import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { logAudit } from '@/lib/utils/auditLog'
import crypto from 'crypto'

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

    const newToken = crypto.randomUUID()

    await prisma.company.update({
      where: { id: session.user.companyId },
      data: { widgetToken: newToken },
    })

    await logAudit({
      companyId: session.user.companyId,
      userId: session.user.id,
      action: 'TOKEN_ROTATED',
      ip,
    })

    return NextResponse.json({ widgetToken: newToken })
  } catch (err) {
    return NextResponse.json({ error: 'Errore interno del server' }, { status: 500 })
  }
}
