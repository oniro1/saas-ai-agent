'use client'

import { useState, useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

interface SubscriptionData {
  plan: string
  status: string
  messagesUsed: number
  messagesLimit: number
  currentPeriodEnd: string | null
}

const PLAN_LABELS: Record<string, string> = {
  FREE: 'Gratuito',
  STARTER: 'Starter — €29/mese',
  PRO: 'Pro — €99/mese',
  ENTERPRISE: 'Enterprise',
}

export default function BillingPage() {
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null)
  const [loading, setLoading] = useState(true)
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null)
  const [portalLoading, setPortalLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('success') === 'true') {
      setSuccess('Abbonamento aggiornato con successo!')
    } else if (params.get('canceled') === 'true') {
      setError('Checkout annullato.')
    }

    void fetchSubscription()
  }, [])

  async function fetchSubscription() {
    try {
      const res = await fetch('/api/billing/subscription')
      if (res.ok) {
        const data = await res.json() as SubscriptionData
        setSubscription(data)
      }
    } catch {
      // Subscription not loaded, use defaults
    } finally {
      setLoading(false)
    }
  }

  async function handleCheckout(plan: 'STARTER' | 'PRO') {
    setCheckoutLoading(plan)
    setError(null)
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      })
      const data = await res.json() as { url?: string; error?: string }
      if (!res.ok) throw new Error(data.error ?? 'Errore checkout')
      if (data.url) window.location.href = data.url
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore checkout')
    } finally {
      setCheckoutLoading(null)
    }
  }

  async function handlePortal() {
    setPortalLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/billing/portal', { method: 'POST' })
      const data = await res.json() as { url?: string; error?: string }
      if (!res.ok) throw new Error(data.error ?? 'Errore portale')
      if (data.url) window.location.href = data.url
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore portale')
    } finally {
      setPortalLoading(false)
    }
  }

  const usedPct =
    subscription && subscription.messagesLimit > 0
      ? Math.min(
          100,
          Math.round((subscription.messagesUsed / subscription.messagesLimit) * 100)
        )
      : 0

  return (
    <div className="p-6 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Fatturazione</h1>
        <p className="text-sm text-gray-500 mt-1">
          Gestisci il tuo piano e l&apos;utilizzo
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 rounded-lg bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Current plan */}
          <Card>
            <CardHeader>
              <CardTitle>Piano attuale</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-lg font-semibold text-gray-900">
                    {PLAN_LABELS[subscription?.plan ?? 'FREE']}
                  </p>
                  <p className="text-sm text-gray-500 capitalize">
                    Stato: {subscription?.status ?? 'active'}
                  </p>
                  {subscription?.currentPeriodEnd && (
                    <p className="text-sm text-gray-500">
                      Rinnovo:{' '}
                      {new Date(subscription.currentPeriodEnd).toLocaleDateString('it-IT')}
                    </p>
                  )}
                </div>
                {(subscription?.plan ?? 'FREE') !== 'FREE' && (
                  <Button variant="outline" loading={portalLoading} onClick={handlePortal}>
                    Gestisci abbonamento
                  </Button>
                )}
              </div>

              {/* Usage bar */}
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Messaggi utilizzati</span>
                  <span>
                    {subscription?.messagesUsed ?? 0} /{' '}
                    {subscription?.messagesLimit === -1
                      ? '∞'
                      : (subscription?.messagesLimit ?? 100)}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      usedPct >= 90
                        ? 'bg-red-500'
                        : usedPct >= 70
                          ? 'bg-yellow-500'
                          : 'bg-blue-500'
                    }`}
                    style={{ width: `${usedPct}%` }}
                  />
                </div>
                {usedPct >= 90 && (
                  <p className="text-xs text-red-600 mt-1">
                    Stai per raggiungere il limite. Considera l&apos;upgrade.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Plans */}
          <Card>
            <CardHeader>
              <CardTitle>Aggiorna piano</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Starter */}
                <div className="border border-gray-200 rounded-xl p-4">
                  <h3 className="font-semibold text-gray-900">Starter</h3>
                  <p className="text-2xl font-bold mt-1">€29 <span className="text-sm font-normal text-gray-500">/mese</span></p>
                  <ul className="mt-3 space-y-1 text-sm text-gray-600">
                    <li>1.000 messaggi/mese</li>
                    <li>Tutte le integrazioni</li>
                    <li>Supporto email</li>
                  </ul>
                  <Button
                    className="w-full mt-4"
                    loading={checkoutLoading === 'STARTER'}
                    disabled={subscription?.plan === 'STARTER'}
                    onClick={() => void handleCheckout('STARTER')}
                  >
                    {subscription?.plan === 'STARTER' ? 'Piano attivo' : 'Seleziona Starter'}
                  </Button>
                </div>

                {/* Pro */}
                <div className="border-2 border-blue-500 rounded-xl p-4 relative">
                  <span className="absolute -top-3 left-4 bg-blue-500 text-white text-xs font-medium px-2 py-0.5 rounded-full">
                    Popolare
                  </span>
                  <h3 className="font-semibold text-gray-900">Pro</h3>
                  <p className="text-2xl font-bold mt-1">€99 <span className="text-sm font-normal text-gray-500">/mese</span></p>
                  <ul className="mt-3 space-y-1 text-sm text-gray-600">
                    <li>10.000 messaggi/mese</li>
                    <li>Embeddings semantici</li>
                    <li>Supporto prioritario</li>
                  </ul>
                  <Button
                    className="w-full mt-4"
                    loading={checkoutLoading === 'PRO'}
                    disabled={subscription?.plan === 'PRO'}
                    onClick={() => void handleCheckout('PRO')}
                  >
                    {subscription?.plan === 'PRO' ? 'Piano attivo' : 'Seleziona Pro'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
