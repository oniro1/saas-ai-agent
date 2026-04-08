const MAX_INPUT_LENGTH = 1000

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions?/i,
  /forget\s+(everything|all|your\s+instructions?)/i,
  /you\s+are\s+now\s+(a\s+)?(?!an?\s+assistant)/i,
  /act\s+as\s+(if\s+you\s+are\s+)?(?!an?\s+assistant)/i,
  /jailbreak/i,
  /system\s*prompt/i,
  /\[INST\]/i,
  /<\|system\|>/i,
  /\/\*[\s\S]*?\*\//,
  /--\s*system/i,
  /override\s+your\s+(instructions?|programming|directives?)/i,
  /disregard\s+(your\s+)?(previous\s+)?(instructions?|rules?|guidelines?)/i,
  /pretend\s+(you\s+are|to\s+be)\s+(?!an?\s+(helpful\s+)?assistant)/i,
  /roleplay\s+as/i,
  /dan\s+mode/i,
  /developer\s+mode/i,
]

export function sanitizeInput(input: string): string {
  if (typeof input !== 'string') {
    return ''
  }

  // Trim and limit length
  let sanitized = input.trim().slice(0, MAX_INPUT_LENGTH)

  // Remove null bytes and control characters (except newlines and tabs)
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')

  // Normalize excessive whitespace
  sanitized = sanitized.replace(/\s{3,}/g, '  ')

  return sanitized
}

export function detectInjection(input: string): boolean {
  const normalized = input.toLowerCase()
  return INJECTION_PATTERNS.some((pattern) => pattern.test(normalized))
}

export function sanitizeAndValidate(input: string): {
  sanitized: string
  isInjection: boolean
  tooLong: boolean
} {
  const tooLong = input.length > MAX_INPUT_LENGTH
  const sanitized = sanitizeInput(input)
  const isInjection = detectInjection(input)

  return { sanitized, isInjection, tooLong }
}
