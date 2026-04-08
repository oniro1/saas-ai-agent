import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe/client'
import { prisma } from '@/lib/db/prisma'
import { PLANS } from '@/lib/stripe/plans'
import { logger } from '@/lib/utils/logger'
import type Stripe from 'stripe'

export const runtime = 'nodejs'

function getPlanFromPriceId(priceId: string): 'STARTER' | 'PRO' | 'FREE' {
  if (priceId === process.env.STRIPE_STARTER_PRICE_ID) return 'STARTER'
  if (priceId === process.env.STRIPE_PRO_PRICE_ID) return 'PRO'
  return 'FREE'
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET)
  } catch (err) {
    logger.error({ err }, 'Stripe webhook signature verification failed')
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const checkoutSession = event.data.object as Stripe.Checkout.Session
        const companyId = checkoutSession.metadata?.companyId
        const planKey = checkoutSession.metadata?.plan as 'STARTER' | 'PRO' | undefined

        if (!companyId || !planKey) break

        const plan = PLANS[planKey]
        const subscriptionId = checkoutSession.subscription as string

        const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId)

        await prisma.subscription.upsert({
          where: { companyId },
          update: {
            plan: planKey,
            stripeSubscriptionId: subscriptionId,
            stripePriceId: stripeSubscription.items.data[0]?.price.id,
            status: stripeSubscription.status,
            messagesLimit: plan.messagesLimit,
            currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
          },
          create: {
            companyId,
            plan: planKey,
            stripeCustomerId: checkoutSession.customer as string,
            stripeSubscriptionId: subscriptionId,
            stripePriceId: stripeSubscription.items.data[0]?.price.id,
            status: stripeSubscription.status,
            messagesLimit: plan.messagesLimit,
            currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
          },
        })
        break
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        const priceId = sub.items.data[0]?.price.id ?? ''
        const planKey = getPlanFromPriceId(priceId)

        await prisma.subscription.updateMany({
          where: { stripeSubscriptionId: sub.id },
          data: {
            plan: planKey,
            status: sub.status,
            stripePriceId: priceId,
            messagesLimit: PLANS[planKey].messagesLimit,
            currentPeriodEnd: new Date(sub.current_period_end * 1000),
          },
        })
        break
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        await prisma.subscription.updateMany({
          where: { stripeSubscriptionId: sub.id },
          data: {
            plan: 'FREE',
            status: 'canceled',
            stripeSubscriptionId: null,
            stripePriceId: null,
            messagesLimit: PLANS.FREE.messagesLimit,
          },
        })
        break
      }
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    logger.error({ err, eventType: event.type }, 'Stripe webhook processing error')
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
