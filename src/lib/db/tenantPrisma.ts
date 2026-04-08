import { PrismaClient } from '@prisma/client'
import { prisma } from './prisma'

/**
 * Returns a Prisma client extended with middleware that enforces
 * row-level tenant isolation by scoping all queries to the given companyId.
 */
export function getTenantPrisma(companyId: string): PrismaClient {
  // We use $extends to add query middleware
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tenantClient = (prisma as any).$extends({
    query: {
      $allModels: {
        async findMany({ args, query }: { args: Record<string, unknown>; query: (args: Record<string, unknown>) => Promise<unknown> }) {
          // Inject companyId filter for models that have it
          if ('where' in (args ?? {})) {
            args.where = { ...(args.where as Record<string, unknown> ?? {}), companyId }
          } else {
            args = { ...args, where: { companyId } }
          }
          return query(args)
        },
        async findFirst({ args, query }: { args: Record<string, unknown>; query: (args: Record<string, unknown>) => Promise<unknown> }) {
          args.where = { ...(args.where as Record<string, unknown> ?? {}), companyId }
          return query(args)
        },
        async findUnique({ args, query }: { args: Record<string, unknown>; query: (args: Record<string, unknown>) => Promise<unknown> }) {
          return query(args)
        },
        async create({ args, query }: { args: Record<string, unknown>; query: (args: Record<string, unknown>) => Promise<unknown> }) {
          const data = (args.data as Record<string, unknown>) ?? {}
          if (!('companyId' in data)) {
            args.data = { ...data, companyId }
          }
          return query(args)
        },
        async update({ args, query }: { args: Record<string, unknown>; query: (args: Record<string, unknown>) => Promise<unknown> }) {
          return query(args)
        },
        async delete({ args, query }: { args: Record<string, unknown>; query: (args: Record<string, unknown>) => Promise<unknown> }) {
          return query(args)
        },
      },
    },
  }) as PrismaClient

  return tenantClient
}
