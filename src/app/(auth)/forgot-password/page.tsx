'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })

      if (!res.ok) {
        const data = await res.json() as { error?: string }
        throw new Error(data.error ?? 'Errore nella richiesta')
      }

      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore sconosciuto')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <Card className="shadow-lg">
        <CardContent className="pt-6">
          <div className="mb-4">
            <h1 className="text-2xl font-bold text-gray-900">Email inviata</h1>
          </div>
          <div className="rounded-lg bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-700 mb-4">
            Se l&apos;email esiste nel sistema, riceverai un link per reimpostare la password.
          </div>
          <Link href="/login" className="text-sm font-medium text-blue-600 hover:text-blue-500">
            Torna al login
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="shadow-lg">
      <CardContent className="pt-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Password dimenticata</h1>
          <p className="text-sm text-gray-500 mt-1">
            Inserisci la tua email e ti invieremo un link per reimpostare la password
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@azienda.it"
            required
            autoComplete="email"
          />

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" loading={loading}>
            Invia link di reset
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/login" className="text-sm font-medium text-blue-600 hover:text-blue-500">
            Torna al login
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
