import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { logAudit } from '@/lib/utils/auditLog'
import { logger } from '@/lib/utils/logger'
import { z } from 'zod'

const settingsSchema = z.object({
  companyName: z.string().min(2).optional(),
  industry: z.string().optional(),
  botName: z.string().min(1).optional(),
  botTone: z.enum(['FORMAL', 'FRIENDLY', 'COMMERCIAL']).optional(),
  language: z.string().optional(),
  systemPrompt: z.string().optional(),
})

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const company = await prisma.company.findUnique({
      where: { id: session.user.companyId },
      include: {
        chatbots: {
          where: { active: true },
          take: 1,
        },
      },
    })

    if (!company) {
      return NextResponse.json(
        { error: 'Azienda non trovata' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      company: {
        id: company.id,
        name: company.name,
        industry: company.industry,
        widgetToken: company.widgetToken,
        botName: company.botName,
        botTone: company.botTone,
        language: company.language,
        active: company.active,
      },
      chatbot: company.chatbots[0] ?? null,
    })
  } catch (error) {
    logger.error({ error }, 'Settings GET error')
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      undefined

    const body = await req.json()
    const result = settingsSchema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.errors[0]?.message ?? 'Dati non validi' },
        { status: 400 }
      )
    }

    const { companyName, industry, botName, botTone, language, systemPrompt } =
      result.data

    const companyUpdate: Record<string, unknown> = {}
    if (companyName !== undefined) companyUpdate['name'] = companyName
    if (industry !== undefined) companyUpdate['industry'] = industry
    if (botName !== undefined) companyUpdate['botName'] = botName
    if (botTone !== undefined) companyUpdate['botTone'] = botTone
    if (language !== undefined) companyUpdate['language'] = language

    await prisma.$transaction(async (tx) => {
      if (Object.keys(companyUpdate).length > 0) {
        await tx.company.update({
          where: { id: session.user.companyId },
          data: companyUpdate,
        })
      }

      if (systemPrompt !== undefined) {
        const existingChatbot = await tx.chatbot.findFirst({
          where: { companyId: session.user.companyId, active: true },
        })

        if (existingChatbot) {
          await tx.chatbot.update({
            where: { id: existingChatbot.id },
            data: { systemPrompt },
          })
        } else {
          await tx.chatbot.create({
            data: {
              companyId: session.user.companyId,
              systemPrompt,
              active: true,
            },
          })
        }
      }
    })

    await logAudit({
      companyId: session.user.companyId,
      userId: session.user.id,
      action: 'SETTINGS_UPDATE',
      metadata: { fields: Object.keys(companyUpdate) },
      ip,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error({ error }, 'Settings PATCH error')
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}
