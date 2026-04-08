'use client'

import { useState, useEffect, useCallback } from 'react'

interface AnalyticsData {
  totalConversations: number
  openConversations: number
  waitingHuman: number
  closedConversations: number
  totalMessages: number
  handoffCount: number
  resolvedCount: number
  conversationsStarted: number
  automationRate: number
  chartData: { date: string; conversations: number }[]
}

export function useAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics')
      if (!res.ok) throw new Error('Failed to fetch analytics')
      const json = await res.json() as AnalyticsData
      setData(json)
      setError(null)
    } catch {
      setError('Errore nel caricamento delle analytics')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchAnalytics()
  }, [fetchAnalytics])

  return { data, loading, error, refetch: fetchAnalytics }
}
