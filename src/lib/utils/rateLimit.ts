import { redis } from './redisClient'
import { logger } from './logger'

const DEFAULT_WINDOW_SECONDS = 60

export async function checkRateLimit(
  ip: string,
  endpoint: string,
  limit = 20
): Promise<{ allowed: boolean; remaining: number; resetIn: number }> {
  const key = `ratelimit:${ip}:${endpoint}`
  const now = Math.floor(Date.now() / 1000)
  const windowStart = now - DEFAULT_WINDOW_SECONDS

  try {
    const pipeline = redis.pipeline()
    // Remove old entries outside the window (sliding window)
    pipeline.zremrangebyscore(key, 0, windowStart)
    // Count requests in window
    pipeline.zcard(key)
    // Add current request timestamp
    pipeline.zadd(key, now, `${now}-${Math.random()}`)
    // Set TTL
    pipeline.expire(key, DEFAULT_WINDOW_SECONDS + 1)

    const results = await pipeline.exec()
    if (!results) {
      return { allowed: true, remaining: limit, resetIn: DEFAULT_WINDOW_SECONDS }
    }

    const count = (results[1]?.[1] as number) ?? 0
    const remaining = Math.max(0, limit - count - 1)
    const resetIn = DEFAULT_WINDOW_SECONDS

    if (count >= limit) {
      return { allowed: false, remaining: 0, resetIn }
    }

    return { allowed: true, remaining, resetIn }
  } catch (err) {
    logger.warn({ err, key }, 'Redis rate limit unavailable, allowing request')
    return { allowed: true, remaining: limit, resetIn: DEFAULT_WINDOW_SECONDS }
  }
}
