import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { stripe } from '@/lib/stripe/client'
import { z } from 'zod'

const schema = z.object({
  plan: z.enum(['STARTER', 'PRO']),
})

const PRICE_IDS: Record<string, string | undefined> = {
  STARTER: process.env.STRIPE_STARTER_PRICE_ID,
  PRO: process.env.STRIPE_PRO_PRICE_ID,
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const body = await req.json()
    const result = schema.safeParse(body)
    if (!result.success) {
      return NextResponse.json({ error: 'Piano non valido' }, { status: 400 })
    }

    const { plan } = result.data
    const priceId = PRICE_IDS[plan]

    if (!priceId) {
      return NextResponse.json(
        { error: `Price ID per piano ${plan} non configurato` },
        { status: 400 }
      )
    }

    // Get or create Stripe customer
    let subscription = await prisma.subscription.findUnique({
      where: { companyId: session.user.companyId },
    })

    let stripeCustomerId = subscription?.stripeCustomerId

    if (!stripeCustomerId) {
      const company = await prisma.company.findUnique({
        where: { id: session.user.companyId },
        include: { users: { where: { role: 'ADMIN' }, take: 1 } },
      })

      const customer = await stripe.customers.create({
        email: company?.users[0]?.email,
        name: company?.name,
        metadata: { companyId: session.user.companyId },
      })

      stripeCustomerId = customer.id

      await prisma.subscription.upsert({
        where: { companyId: session.user.companyId },
        update: { stripeCustomerId },
        create: {
          companyId: session.user.companyId,
          stripeCustomerId,
          plan: 'FREE',
        },
      })
    }

    const baseUrl = process.env.NEXTAUTH_URL ?? 'http://localhost:3000'

    const checkoutSession = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${baseUrl}/dashboard/billing?success=true`,
      cancel_url: `${baseUrl}/dashboard/billing?canceled=true`,
      metadata: { companyId: session.user.companyId, plan },
    })

    return NextResponse.json({ url: checkoutSession.url })
  } catch (err) {
    return NextResponse.json({ error: 'Errore interno del server' }, { status: 500 })
  }
}
