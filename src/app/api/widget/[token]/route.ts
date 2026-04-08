import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'

export async function GET(
  _req: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    const { token } = params

    if (!token) {
      return NextResponse.json(
        { error: 'Token mancante' },
        { status: 400 }
      )
    }

    const company = await prisma.company.findUnique({
      where: { widgetToken: token, active: true },
      select: {
        name: true,
        botName: true,
        botTone: true,
        language: true,
      },
    })

    if (!company) {
      return NextResponse.json(
        { error: 'Widget token non valido' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      botName: company.botName,
      botTone: company.botTone,
      language: company.language,
      companyName: company.name,
    })
  } catch (error) {
    console.error('Widget config error:', error)
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}
