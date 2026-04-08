import { resend } from './client'
import { logger } from '@/lib/utils/logger'

const FROM = process.env.EMAIL_FROM ?? 'noreply@saasagent.app'
const IS_DEV = !process.env.RESEND_API_KEY

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string
): Promise<void> {
  if (IS_DEV) {
    logger.info({ to, resetUrl }, '[DEV] Password reset email')
    return
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: 'Reimposta la tua password',
    html: `
      <h2>Reimposta la tua password</h2>
      <p>Clicca sul link qui sotto per reimpostare la tua password. Il link scade tra 1 ora.</p>
      <a href="${resetUrl}" style="
        display:inline-block;padding:12px 24px;background:#2563eb;color:white;
        text-decoration:none;border-radius:8px;font-weight:600;
      ">Reimposta password</a>
      <p>Se non hai richiesto questo, ignora questa email.</p>
      <p><small>Link diretto: ${resetUrl}</small></p>
    `,
  })
}

export async function sendHandoffNotification(
  to: string,
  conversationId: string,
  summary: string
): Promise<void> {
  if (IS_DEV) {
    logger.info({ to, conversationId, summary }, '[DEV] Handoff notification email')
    return
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: 'Nuova richiesta di assistenza umana',
    html: `
      <h2>Richiesta di assistenza umana</h2>
      <p>Un cliente ha richiesto assistenza umana per la conversazione <strong>${conversationId}</strong>.</p>
      <h3>Sommario:</h3>
      <p>${summary}</p>
    `,
  })
}

export async function sendWelcomeEmail(
  to: string,
  companyName: string
): Promise<void> {
  if (IS_DEV) {
    logger.info({ to, companyName }, '[DEV] Welcome email')
    return
  }

  await resend.emails.send({
    from: FROM,
    to,
    subject: `Benvenuto su AI Support Agent — ${companyName}`,
    html: `
      <h2>Benvenuto su AI Support Agent!</h2>
      <p>Il tuo account per <strong>${companyName}</strong> è stato creato con successo.</p>
      <p>Accedi alla dashboard per configurare il tuo chatbot e iniziare a supportare i tuoi clienti.</p>
      <a href="${process.env.NEXTAUTH_URL ?? 'http://localhost:3000'}/dashboard" style="
        display:inline-block;padding:12px 24px;background:#2563eb;color:white;
        text-decoration:none;border-radius:8px;font-weight:600;
      ">Vai alla Dashboard</a>
    `,
  })
}
