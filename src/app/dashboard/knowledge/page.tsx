'use client'

import { useState, useEffect, useCallback } from 'react'
import { Trash2, FileText, HelpCircle, FileIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card, CardContent } from '@/components/ui/Card'
import { KnowledgeUpload } from '@/components/dashboard/KnowledgeUpload'
import type { KnowledgeDocument } from '@/types'
import { format } from 'date-fns'
import { it } from 'date-fns/locale'

const TYPE_ICONS = {
  FAQ: HelpCircle,
  TEXT: FileText,
  PDF: FileIcon,
}

const TYPE_BADGES = {
  FAQ: 'info' as const,
  TEXT: 'default' as const,
  PDF: 'gray' as const,
}

export default function KnowledgePage() {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch('/api/knowledge')
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json() as { documents: KnowledgeDocument[] }
      setDocuments(data.documents)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchDocuments()
  }, [fetchDocuments])

  async function handleDelete(id: string) {
    if (!confirm('Eliminare questo documento?')) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/knowledge/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Delete failed')
      setDocuments((prev) => prev.filter((d) => d.id !== id))
    } catch (err) {
      console.error(err)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Knowledge Base</h1>
          <p className="text-sm text-gray-500 mt-1">
            {documents.length} documenti — usati dall&apos;AI per rispondere
          </p>
        </div>
        <KnowledgeUpload onSuccess={fetchDocuments} />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-12 w-12 text-gray-300 mb-3" />
            <h3 className="text-base font-medium text-gray-900 mb-1">
              Nessun documento
            </h3>
            <p className="text-sm text-gray-500">
              Aggiungi FAQ, testi e documenti per addestrare il tuo chatbot
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => {
            const Icon = TYPE_ICONS[doc.type]
            return (
              <Card key={doc.id}>
                <CardContent className="flex items-start gap-4">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50">
                    <Icon className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-semibold text-gray-900 truncate">
                        {doc.title}
                      </h3>
                      <Badge variant={TYPE_BADGES[doc.type]}>{doc.type}</Badge>
                    </div>
                    <p className="text-sm text-gray-500 line-clamp-2">
                      {doc.content}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Aggiunto il{' '}
                      {format(new Date(doc.createdAt), 'dd MMM yyyy', {
                        locale: it,
                      })}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(doc.id)}
                    loading={deletingId === doc.id}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 flex-shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
