'use client'

import { Card, CardContent } from '@/components/ui/Card'
import {
  MessageSquare,
  Users,
  Zap,
  PhoneCall,
  TrendingUp,
  Clock,
} from 'lucide-react'

interface AnalyticsData {
  totalConversations: number
  openConversations: number
  waitingHuman: number
  closedConversations: number
  totalMessages: number
  handoffCount: number
  resolvedCount: number
  automationRate: number
  chartData: { date: string; conversations: number }[]
}

interface AnalyticsCardsProps {
  data: AnalyticsData | null
  loading?: boolean
}

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ReactNode
  color: string
}

function StatCard({ title, value, subtitle, icon, color }: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4">
        <div
          className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl ${color}`}
        >
          {icon}
        </div>
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

export function AnalyticsCards({ data, loading }: AnalyticsCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i}>
            <CardContent>
              <div className="h-20 animate-pulse bg-gray-100 rounded-lg" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (!data) return null

  const stats = [
    {
      title: 'Conversazioni Totali',
      value: data.totalConversations,
      subtitle: `${data.openConversations} aperte`,
      icon: <MessageSquare className="h-6 w-6 text-blue-600" />,
      color: 'bg-blue-50',
    },
    {
      title: 'Messaggi Totali',
      value: data.totalMessages,
      icon: <TrendingUp className="h-6 w-6 text-indigo-600" />,
      color: 'bg-indigo-50',
    },
    {
      title: 'Tasso Automazione',
      value: `${data.automationRate}%`,
      subtitle: 'Risolte da AI',
      icon: <Zap className="h-6 w-6 text-yellow-600" />,
      color: 'bg-yellow-50',
    },
    {
      title: 'Handoff a Operatore',
      value: data.handoffCount,
      subtitle: 'Richieste di supporto umano',
      icon: <PhoneCall className="h-6 w-6 text-orange-600" />,
      color: 'bg-orange-50',
    },
    {
      title: 'Risolte',
      value: data.resolvedCount,
      icon: <Users className="h-6 w-6 text-green-600" />,
      color: 'bg-green-50',
    },
    {
      title: 'In Attesa Operatore',
      value: data.waitingHuman,
      icon: <Clock className="h-6 w-6 text-red-500" />,
      color: 'bg-red-50',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      {/* Simple chart */}
      {data.chartData && data.chartData.length > 0 && (
        <Card>
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900">
              Conversazioni ultimi 7 giorni
            </h3>
          </div>
          <CardContent>
            <div className="flex items-end gap-2 h-32">
              {data.chartData.map((item) => {
                const max = Math.max(
                  ...data.chartData.map((d) => d.conversations),
                  1
                )
                const height = Math.max(
                  (item.conversations / max) * 100,
                  2
                )
                const date = new Date(item.date)
                const label = date.toLocaleDateString('it-IT', {
                  weekday: 'short',
                })

                return (
                  <div
                    key={item.date}
                    className="flex flex-1 flex-col items-center gap-1"
                  >
                    <span className="text-xs text-gray-500">
                      {item.conversations}
                    </span>
                    <div
                      className="w-full rounded-t bg-blue-500 transition-all"
                      style={{ height: `${height}%` }}
                    />
                    <span className="text-xs text-gray-400">{label}</span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
