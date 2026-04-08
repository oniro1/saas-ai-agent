import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { authLogger } from '@/lib/utils/logger'
import { z } from 'zod'
import bcrypt from 'bcryptjs'

const schema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8, 'La password deve avere almeno 8 caratteri'),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const result = schema.safeParse(body)

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.errors[0]?.message ?? 'Dati non validi' },
        { status: 400 }
      )
    }

    const { token, newPassword } = result.data

    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    })

    if (!resetToken) {
      return NextResponse.json({ error: 'Token non valido' }, { status: 400 })
    }

    if (resetToken.usedAt) {
      return NextResponse.json({ error: 'Token già utilizzato' }, { status: 400 })
    }

    if (resetToken.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Token scaduto' }, { status: 400 })
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12)

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { password: hashedPassword },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { usedAt: new Date() },
      }),
    ])

    authLogger.info({ userId: resetToken.userId }, 'Password reset successfully')

    return NextResponse.json({ message: 'Password reimpostata con successo' })
  } catch (err) {
    authLogger.error({ err }, 'Reset password error')
    return NextResponse.json({ error: 'Errore interno del server' }, { status: 500 })
  }
}
