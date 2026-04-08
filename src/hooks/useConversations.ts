'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { Conversation } from '@/types'

interface ConversationsResponse {
  conversations: Conversation[]
  total: number
  page: number
  totalPages: number
}

interface UseConversationsOptions {
  status?: string
  page?: number
  limit?: number
  pollingInterval?: number
}

export function useConversations(options: UseConversationsOptions = {}) {
  const { status, page = 1, limit = 20, pollingInterval = 5000 } = options
  const [data, setData] = useState<ConversationsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchConversations = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status)
      params.set('page', String(page))
      params.set('limit', String(limit))

      const res = await fetch(`/api/conversations?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to fetch conversations')
      const json = await res.json() as ConversationsResponse
      setData(json)
      setError(null)
    } catch {
      setError('Errore nel caricamento delle conversazioni')
    } finally {
      setLoading(false)
    }
  }, [status, page, limit])

  useEffect(() => {
    setLoading(true)
    void fetchConversations()

    if (pollingInterval > 0) {
      pollingRef.current = setInterval(() => {
        void fetchConversations()
      }, pollingInterval)
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
      }
    }
  }, [fetchConversations, pollingInterval])

  return {
    conversations: data?.conversations ?? [],
    total: data?.total ?? 0,
    totalPages: data?.totalPages ?? 0,
    loading,
    error,
    refetch: fetchConversations,
  }
}
