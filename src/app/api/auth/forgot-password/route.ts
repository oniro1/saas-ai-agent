import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { sendPasswordResetEmail } from '@/lib/email/templates'
import { authLogger } from '@/lib/utils/logger'
import { z } from 'zod'
import crypto from 'crypto'

const schema = z.object({
  email: z.string().email(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const result = schema.safeParse(body)

    if (!result.success) {
      return NextResponse.json({ error: 'Email non valida' }, { status: 400 })
    }

    const { email } = result.data

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    })

    // Always return 200 to avoid user enumeration
    if (!user) {
      return NextResponse.json({
        message: 'Se l\'email esiste, riceverai un link per reimpostare la password.',
      })
    }

    // Invalidate existing tokens
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    })

    const token = crypto.randomUUID() + '-' + crypto.randomBytes(16).toString('hex')
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    await prisma.passwordResetToken.create({
      data: { token, userId: user.id, expiresAt },
    })

    const baseUrl = process.env.NEXTAUTH_URL ?? 'http://localhost:3000'
    const resetUrl = `${baseUrl}/reset-password?token=${token}`

    await sendPasswordResetEmail(user.email, resetUrl)

    authLogger.info({ userId: user.id }, 'Password reset token created')

    return NextResponse.json({
      message: 'Se l\'email esiste, riceverai un link per reimpostare la password.',
    })
  } catch (err) {
    authLogger.error({ err }, 'Forgot password error')
    return NextResponse.json({ error: 'Errore interno del server' }, { status: 500 })
  }
}
