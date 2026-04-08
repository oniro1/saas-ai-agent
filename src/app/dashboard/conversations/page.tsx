'use client'

import { useSearchParams } from 'next/navigation'
import { ConversationList } from '@/components/dashboard/ConversationList'
import { useConversations } from '@/hooks/useConversations'

export default function ConversationsPage() {
  const searchParams = useSearchParams()
  const status = searchParams.get('status') ?? undefined

  const { conversations, loading, total } = useConversations({
    status,
    pollingInterval: 5000,
  })

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Conversazioni</h1>
          <p className="text-sm text-gray-500">{total} totali</p>
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <ConversationList
          conversations={conversations}
          loading={loading}
        />
      </div>
    </div>
  )
}
