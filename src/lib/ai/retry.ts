import Anthropic from '@anthropic-ai/sdk'
import { aiLogger } from '@/lib/utils/logger'

interface RetryOptions {
  maxAttempts?: number
  initialDelay?: number
  maxDelay?: number
}

function isRetryableError(err: unknown): boolean {
  if (err instanceof Anthropic.APIConnectionError) return true
  if (err instanceof Anthropic.RateLimitError) return true
  if (err instanceof Anthropic.APIStatusError) {
    return err.status === 500 || err.status === 529
  }
  return false
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const { maxAttempts = 3, initialDelay = 1000, maxDelay = 10000 } = options

  let lastError: unknown

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastError = err

      if (!isRetryableError(err)) {
        throw err
      }

      if (attempt === maxAttempts) {
        break
      }

      const baseDelay = Math.min(initialDelay * Math.pow(2, attempt - 1), maxDelay)
      const jitteredDelay = baseDelay * (1 + Math.random() * 0.2)

      aiLogger.warn(
        { attempt, maxAttempts, delay: Math.round(jitteredDelay), err },
        'Retrying Anthropic API call'
      )

      await new Promise((resolve) => setTimeout(resolve, jitteredDelay))
    }
  }

  throw lastError
}
