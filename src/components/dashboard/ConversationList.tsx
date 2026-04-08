'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { formatDistanceToNow } from 'date-fns'
import { it } from 'date-fns/locale'
import { MessageSquare } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import type { Conversation, ConversationStatus } from '@/types'
import { cn } from '@/lib/utils/cn'

interface ConversationListProps {
  conversations: Conversation[]
  activeId?: string
  loading?: boolean
}

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'Tutte' },
  { value: 'OPEN', label: 'Aperte' },
  { value: 'WAITING_HUMAN', label: 'In attesa' },
  { value: 'CLOSED', label: 'Chiuse' },
]

export function ConversationList({
  conversations,
  activeId,
  loading,
}: ConversationListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentStatus = searchParams.get('status') ?? ''

  function handleFilterChange(status: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (status) {
      params.set('status', status)
    } else {
      params.delete('status')
    }
    router.push(`/dashboard/conversations?${params.toString()}`)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Filters */}
      <div className="flex gap-1 p-3 border-b border-gray-100 flex-shrink-0">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            onClick={() => handleFilterChange(filter.value)}
            className={cn(
              'px-3 py-1.5 text-xs font-medium rounded-full transition-colors',
              currentStatus === filter.value
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:bg-gray-100'
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-sm text-gray-500">Caricamento...</div>
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <MessageSquare className="h-8 w-8 text-gray-300" />
            <p className="text-sm text-gray-500">Nessuna conversazione</p>
          </div>
        ) : (
          conversations.map((conv) => (
            <ConversationItem
              key={conv.id}
              conversation={conv}
              isActive={conv.id === activeId}
              onClick={() =>
                router.push(`/dashboard/conversations/${conv.id}`)
              }
            />
          ))
        )}
      </div>
    </div>
  )
}

interface ConversationItemProps {
  conversation: Conversation
  isActive: boolean
  onClick: () => void
}

function ConversationItem({
  conversation,
  isActive,
  onClick,
}: ConversationItemProps) {
  const lastMessage = conversation.messages?.[0]
  const messageCount = conversation._count?.messages ?? 0

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors',
        isActive && 'bg-blue-50 border-r-2 border-blue-600'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <p className="text-sm font-medium text-gray-900 truncate flex-1">
          Visitatore {conversation.visitorId.slice(-8)}
        </p>
        <StatusBadge status={conversation.status as ConversationStatus} />
      </div>
      {lastMessage && (
        <p className="text-xs text-gray-500 truncate mb-1">
          {lastMessage.content}
        </p>
      )}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400">
          {formatDistanceToNow(new Date(conversation.updatedAt), {
            addSuffix: true,
            locale: it,
          })}
        </span>
        <span className="text-xs text-gray-400">{messageCount} msg</span>
      </div>
    </button>
  )
}
