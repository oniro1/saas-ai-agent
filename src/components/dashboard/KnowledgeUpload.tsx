'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Plus } from 'lucide-react'

interface KnowledgeUploadProps {
  onSuccess: () => void
}

const TYPE_OPTIONS = [
  { value: 'FAQ', label: 'FAQ' },
  { value: 'TEXT', label: 'Testo' },
  { value: 'PDF', label: 'PDF (testo estratto)' },
]

export function KnowledgeUpload({ onSuccess }: KnowledgeUploadProps) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [type, setType] = useState('FAQ')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!title.trim() || !content.trim()) {
      setError('Titolo e contenuto sono obbligatori')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/knowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), content: content.trim(), type }),
      })

      if (!res.ok) {
        const data = await res.json() as { error?: string }
        throw new Error(data.error ?? 'Errore nel salvataggio')
      }

      setTitle('')
      setContent('')
      setType('FAQ')
      setOpen(false)
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore sconosciuto')
    } finally {
      setLoading(false)
    }
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Aggiungi documento
      </Button>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Nuovo documento</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Titolo"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Es: Orari di apertura"
            required
          />
          <Select
            label="Tipo"
            value={type}
            onChange={(e) => setType(e.target.value)}
            options={TYPE_OPTIONS}
          />
          <Textarea
            label="Contenuto"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Inserisci il contenuto del documento..."
            rows={6}
            required
          />
          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}
          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setOpen(false)
                setError(null)
              }}
            >
              Annulla
            </Button>
            <Button type="submit" loading={loading}>
              Salva documento
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
