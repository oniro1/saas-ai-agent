'use client'

import { useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get('token') ?? ''

  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (newPassword !== confirm) {
      setError('Le password non coincidono')
      return
    }

    if (!token) {
      setError('Token mancante o non valido')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      })

      const data = await res.json() as { error?: string; message?: string }

      if (!res.ok) {
        throw new Error(data.error ?? 'Errore nella richiesta')
      }

      setSuccess(true)
      setTimeout(() => router.push('/login'), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore sconosciuto')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="rounded-lg bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-700">
        Password reimpostata con successo! Verrai reindirizzato al login...
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Nuova password"
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        placeholder="••••••••"
        required
        minLength={8}
        autoComplete="new-password"
      />
      <Input
        label="Conferma password"
        type="password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder="••••••••"
        required
        autoComplete="new-password"
      />

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Button type="submit" className="w-full" loading={loading}>
        Reimposta password
      </Button>
    </form>
  )
}

export default function ResetPasswordPage() {
  return (
    <Card className="shadow-lg">
      <CardContent className="pt-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Reimposta password</h1>
          <p className="text-sm text-gray-500 mt-1">
            Inserisci la tua nuova password
          </p>
        </div>

        <Suspense fallback={<div>Caricamento...</div>}>
          <ResetPasswordForm />
        </Suspense>

        <div className="mt-6 text-center">
          <Link href="/login" className="text-sm font-medium text-blue-600 hover:text-blue-500">
            Torna al login
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
