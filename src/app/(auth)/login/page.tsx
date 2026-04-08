'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Email o password non validi')
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Errore durante il login. Riprova.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="shadow-lg">
      <CardContent className="pt-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Accedi</h1>
          <p className="text-sm text-gray-500 mt-1">
            Inserisci le tue credenziali per accedere alla dashboard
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
          <div>
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
            <div className="mt-1 text-right">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-blue-600 hover:text-blue-500"
              >
                Hai dimenticato la password?
              </Link>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" loading={loading}>
            Accedi
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
            Non hai un account?{' '}
            <Link
              href="/register"
              className="font-medium text-blue-600 hover:text-blue-500"
            >
              Registrati
            </Link>
          </p>
        </div>

        <div className="mt-4 rounded-lg bg-blue-50 px-4 py-3">
          <p className="text-xs text-blue-700 font-medium mb-1">Demo account:</p>
          <p className="text-xs text-blue-600">Email: admin@demohotel.it</p>
          <p className="text-xs text-blue-600">Password: password123</p>
        </div>
      </CardContent>
    </Card>
  )
}
