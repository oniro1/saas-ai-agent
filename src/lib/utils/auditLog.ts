import { prisma } from '@/lib/db/prisma'
import { logger } from './logger'

export async function logAudit(params: {
  companyId: string
  userId?: string
  action: string
  target?: string
  metadata?: Record<string, unknown>
  ip?: string
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        companyId: params.companyId,
        userId: params.userId,
        action: params.action,
        target: params.target,
        metadata: params.metadata,
        ip: params.ip,
      },
    })
  } catch (err) {
    logger.error({ err, ...params }, 'Failed to write audit log')
  }
}
