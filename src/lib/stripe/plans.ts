export const PLANS = {
  FREE: { messagesLimit: 100, price: 0 },
  STARTER: { messagesLimit: 1000, price: 29 },
  PRO: { messagesLimit: 10000, price: 99 },
  ENTERPRISE: { messagesLimit: -1, price: -1 }, // custom
} as const

export type PlanKey = keyof typeof PLANS
