import pino from 'pino'

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  transport:
    process.env.NODE_ENV === 'development'
      ? { target: 'pino-pretty' }
      : undefined,
})

export const aiLogger = logger.child({ module: 'ai' })
export const authLogger = logger.child({ module: 'auth' })
export const chatLogger = logger.child({ module: 'chat' })
export const dbLogger = logger.child({ module: 'db' })
