'use client'

import { useAnalytics } from '@/hooks/useAnalytics'
import { AnalyticsCards } from '@/components/dashboard/AnalyticsCards'
import { Button } from '@/components/ui/Button'
import { RefreshCw } from 'lucide-react'

export default function AnalyticsPage() {
  const { data, loading, error, refetch } = useAnalytics()

  return (
    <div className="p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">
            Statistiche e metriche del tuo chatbot
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={refetch}>
          <RefreshCw className="h-4 w-4" />
          Aggiorna
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <AnalyticsCards data={data} loading={loading} />
    </div>
  )
}
