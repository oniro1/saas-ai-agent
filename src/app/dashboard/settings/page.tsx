'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Copy, Check, RefreshCw } from 'lucide-react'

interface SettingsData {
  company: {
    id: string
    name: string
    industry: string
    widgetToken: string
    botName: string
    botTone: string
    language: string
    active: boolean
  }
  chatbot: {
    id: string
    systemPrompt: string
    active: boolean
  } | null
}

const BOT_TONE_OPTIONS = [
  { value: 'FRIENDLY', label: 'Amichevole' },
  { value: 'FORMAL', label: 'Formale' },
  { value: 'COMMERCIAL', label: 'Commerciale' },
]

const LANGUAGE_OPTIONS = [
  { value: 'it', label: 'Italiano' },
  { value: 'en', label: 'English' },
]

export default function SettingsPage() {
  const [data, setData] = useState<SettingsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [copied, setCopied] = useState(false)
  const [rotateLoading, setRotateLoading] = useState(false)
  const [rotateConfirm, setRotateConfirm] = useState(false)

  const [form, setForm] = useState({
    companyName: '',
    industry: '',
    botName: '',
    botTone: 'FRIENDLY',
    language: 'it',
    systemPrompt: '',
  })

  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch('/api/settings')
        if (!res.ok) throw new Error('Failed to fetch')
        const json = await res.json() as SettingsData
        setData(json)
        setForm({
          companyName: json.company.name,
          industry: json.company.industry,
          botName: json.company.botName,
          botTone: json.company.botTone,
          language: json.company.language,
          systemPrompt: json.chatbot?.systemPrompt ?? '',
        })
      } catch {
        setError('Errore nel caricamento delle impostazioni')
      } finally {
        setLoading(false)
      }
    }
    void fetchSettings()
  }, [])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    setSaving(true)

    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      if (!res.ok) {
        const errData = await res.json() as { error?: string }
        throw new Error(errData.error ?? 'Errore nel salvataggio')
      }

      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore sconosciuto')
    } finally {
      setSaving(false)
    }
  }

  function handleCopyToken() {
    if (data?.company.widgetToken) {
      void navigator.clipboard.writeText(data.company.widgetToken)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  async function handleRotateToken() {
    if (!rotateConfirm) {
      setRotateConfirm(true)
      return
    }

    setRotateLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/widget/rotate-token', { method: 'POST' })
      const json = await res.json() as { widgetToken?: string; error?: string }

      if (!res.ok) throw new Error(json.error ?? 'Errore nella rotazione del token')

      setData((prev) =>
        prev && json.widgetToken
          ? { ...prev, company: { ...prev.company, widgetToken: json.widgetToken! } }
          : prev
      )
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore sconosciuto')
    } finally {
      setRotateLoading(false)
      setRotateConfirm(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6 max-w-3xl">
        <div className="h-8 w-48 bg-gray-100 rounded animate-pulse mb-6" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Impostazioni</h1>
        <p className="text-sm text-gray-500 mt-1">
          Configura la tua azienda e il tuo chatbot
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 rounded-lg bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-700">
          Impostazioni salvate con successo!
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Company settings */}
        <Card>
          <CardHeader>
            <CardTitle>Dati azienda</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="Nome azienda"
              value={form.companyName}
              onChange={(e) =>
                setForm((p) => ({ ...p, companyName: e.target.value }))
              }
              required
            />
            <Input
              label="Settore"
              value={form.industry}
              onChange={(e) =>
                setForm((p) => ({ ...p, industry: e.target.value }))
              }
              placeholder="Es: Hospitality, E-commerce..."
            />
          </CardContent>
        </Card>

        {/* Bot settings */}
        <Card>
          <CardHeader>
            <CardTitle>Configurazione bot</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="Nome del bot"
              value={form.botName}
              onChange={(e) =>
                setForm((p) => ({ ...p, botName: e.target.value }))
              }
              placeholder="Es: Assistant, HotelBot..."
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Tono di voce"
                value={form.botTone}
                onChange={(e) =>
                  setForm((p) => ({ ...p, botTone: e.target.value }))
                }
                options={BOT_TONE_OPTIONS}
              />
              <Select
                label="Lingua principale"
                value={form.language}
                onChange={(e) =>
                  setForm((p) => ({ ...p, language: e.target.value }))
                }
                options={LANGUAGE_OPTIONS}
              />
            </div>
            <Textarea
              label="System prompt personalizzato"
              value={form.systemPrompt}
              onChange={(e) =>
                setForm((p) => ({ ...p, systemPrompt: e.target.value }))
              }
              rows={4}
              placeholder="Istruzioni aggiuntive per il bot (opzionale)..."
              helperText="Viene aggiunto al prompt di sistema base. Non sovrascrive le regole di sicurezza."
            />
          </CardContent>
        </Card>

        {/* Widget token */}
        {data && (
          <Card>
            <CardHeader>
              <CardTitle>Widget token</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-500 mb-3">
                Usa questo token per incorporare il widget nel tuo sito
              </p>
              <div className="flex gap-2">
                <code className="flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-mono text-gray-700 truncate">
                  {data.company.widgetToken}
                </code>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyToken}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>

              {/* Rotate token */}
              <div className="mt-3 flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={rotateLoading}
                  onClick={() => void handleRotateToken()}
                  className="text-orange-600 border-orange-200 hover:bg-orange-50"
                >
                  <RefreshCw className="h-4 w-4 mr-1" />
                  {rotateConfirm ? 'Conferma rotazione' : 'Ruota token'}
                </Button>
                {rotateConfirm && (
                  <button
                    type="button"
                    className="text-xs text-gray-500 underline"
                    onClick={() => setRotateConfirm(false)}
                  >
                    Annulla
                  </button>
                )}
              </div>
              {rotateConfirm && (
                <p className="text-xs text-orange-600 mt-1">
                  Attenzione: ruotare il token invaliderà il widget corrente.
                  Dovrai aggiornare il codice di embed nel tuo sito.
                </p>
              )}

              <div className="mt-4 rounded-lg bg-gray-900 p-3 text-xs font-mono text-gray-100 overflow-x-auto">
                <pre>{`<script
  src="${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/widget.js"
  data-token="${data.company.widgetToken}"
  defer
></script>`}</pre>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-end">
          <Button type="submit" loading={saving} size="lg">
            Salva impostazioni
          </Button>
        </div>
      </form>
    </div>
  )
}
