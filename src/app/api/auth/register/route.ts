import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db/prisma'
import { logAudit } from '@/lib/utils/auditLog'
import { sendWelcomeEmail } from '@/lib/email/templates'
import { authLogger } from '@/lib/utils/logger'
import { z } from 'zod'

const registerSchema = z.object({
  name: z.string().min(2, 'Il nome deve avere almeno 2 caratteri'),
  email: z.string().email('Email non valida'),
  password: z.string().min(8, 'La password deve avere almeno 8 caratteri'),
  companyName: z
    .string()
    .min(2, 'Il nome azienda deve avere almeno 2 caratteri'),
  industry: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const result = registerSchema.safeParse(body)

    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      undefined

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.errors[0]?.message ?? 'Dati non validi' },
        { status: 400 }
      )
    }

    const { name, email, password, companyName, industry } = result.data

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'Email già registrata' },
        { status: 409 }
      )
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    // Create company and user in a transaction
    const result2 = await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: companyName.trim(),
          industry: industry ?? 'General',
          botName: 'Assistant',
          botTone: 'FRIENDLY',
          language: 'it',
          active: true,
        },
      })

      const user = await tx.user.create({
        data: {
          name: name.trim(),
          email: email.toLowerCase().trim(),
          password: hashedPassword,
          companyId: company.id,
          role: 'ADMIN',
        },
      })

      await tx.chatbot.create({
        data: {
          companyId: company.id,
          systemPrompt: '',
          active: true,
        },
      })

      // Create FREE subscription automatically
      await tx.subscription.create({
        data: {
          companyId: company.id,
          plan: 'FREE',
          messagesLimit: 100,
          messagesUsed: 0,
        },
      })

      return { user, company }
    })

    // Audit log
    await logAudit({
      companyId: result2.company.id,
      userId: result2.user.id,
      action: 'REGISTER',
      ip,
    })

    // Send welcome email (non-blocking)
    sendWelcomeEmail(result2.user.email, result2.company.name).catch((err) =>
      authLogger.error({ err }, 'Failed to send welcome email')
    )

    authLogger.info(
      { userId: result2.user.id, companyId: result2.company.id },
      'New user registered'
    )

    return NextResponse.json(
      {
        message: 'Account creato con successo',
        userId: result2.user.id,
        companyId: result2.company.id,
      },
      { status: 201 }
    )
  } catch (error) {
    authLogger.error({ error }, 'Register error')
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}
