'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { format } from 'date-fns'
import { it } from 'date-fns/locale'
import { UserCircle, Bot, User, Send, PhoneCall, CheckCircle, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from './StatusBadge'
import type { Conversation, Message, ConversationStatus } from '@/types'
import { cn } from '@/lib/utils/cn'

interface ChatViewProps {
  conversationId: string
}

export function ChatView({ conversationId }: ChatViewProps) {
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [loading, setLoading] = useState(true)
  const [agentMessage, setAgentMessage] = useState('')
  const [sendingMessage, setSendingMessage] = useState(false)
  const [handoffLoading, setHandoffLoading] = useState(false)
  const [closeLoading, setCloseLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchConversation = useCallback(async () => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}`)
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json() as Conversation
      setConversation(data)
    } catch {
      setError('Errore nel caricamento della conversazione')
    } finally {
      setLoading(false)
    }
  }, [conversationId])

  useEffect(() => {
    void fetchConversation()

    // Poll every 3 seconds for new messages
    pollingRef.current = setInterval(() => {
      void fetchConversation()
    }, 3000)

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
      }
    }
  }, [fetchConversation])

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation?.messages])

  async function handleHandoff() {
    if (!conversation) return
    setHandoffLoading(true)
    try {
      const res = await fetch('/api/handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId }),
      })
      if (!res.ok) throw new Error('Handoff failed')
      await fetchConversation()
    } catch {
      setError('Errore nel prendere in carico la conversazione')
    } finally {
      setHandoffLoading(false)
    }
  }

  async function handleClose() {
    if (!conversation) return
    setCloseLoading(true)
    try {
      const res = await fetch(`/api/conversations/${conversationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'CLOSED' }),
      })
      if (!res.ok) throw new Error('Close failed')
      await fetchConversation()
    } catch {
      setError('Errore nella chiusura della conversazione')
    } finally {
      setCloseLoading(false)
    }
  }

  async function handleSendAgentMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!agentMessage.trim() || !conversation) return
    setSendingMessage(true)
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: agentMessage.trim(), role: 'HUMAN' }),
      })
      if (!res.ok) throw new Error('Send failed')
      setAgentMessage('')
      await fetchConversation()
    } catch {
      setError('Errore nell\'invio del messaggio')
    } finally {
      setSendingMessage(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-sm text-gray-500">Caricamento...</div>
      </div>
    )
  }

  if (!conversation) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-sm text-gray-500">Conversazione non trovata</div>
      </div>
    )
  }

  const isWaitingHuman = conversation.status === 'WAITING_HUMAN'
  const isClosed = conversation.status === 'CLOSED'
  const isOpen = conversation.status === 'OPEN'

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white flex-shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">
            Visitatore {conversation.visitorId.slice(-8)}
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Iniziata il{' '}
            {format(new Date(conversation.createdAt), 'dd MMM yyyy HH:mm', {
              locale: it,
            })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={conversation.status as ConversationStatus} />
          {isOpen && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleHandoff}
              loading={handoffLoading}
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Prendi in carico
            </Button>
          )}
          {isWaitingHuman && (
            <Button
              size="sm"
              variant="secondary"
              onClick={handleClose}
              loading={closeLoading}
            >
              <CheckCircle className="h-3.5 w-3.5" />
              Risolvi
            </Button>
          )}
          {!isClosed && (
            <Button
              size="sm"
              variant="ghost"
              onClick={handleClose}
              loading={closeLoading}
            >
              <X className="h-3.5 w-3.5" />
              Chiudi
            </Button>
          )}
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="bg-red-50 border-b border-red-100 px-6 py-2 text-xs text-red-600 flex items-center justify-between">
          {error}
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {conversation.messages?.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Agent reply input */}
      {isWaitingHuman && !isClosed && (
        <form
          onSubmit={handleSendAgentMessage}
          className="border-t border-gray-200 bg-white px-4 py-3 flex-shrink-0"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={agentMessage}
              onChange={(e) => setAgentMessage(e.target.value)}
              placeholder="Scrivi una risposta come operatore..."
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Button
              type="submit"
              size="sm"
              loading={sendingMessage}
              disabled={!agentMessage.trim()}
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </form>
      )}

      {isClosed && (
        <div className="border-t border-gray-200 bg-gray-50 px-6 py-3 flex-shrink-0">
          <p className="text-xs text-gray-500 text-center">
            Questa conversazione è stata chiusa
          </p>
        </div>
      )}
    </div>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'USER'
  const isAI = message.role === 'AI'
  const isHuman = message.role === 'HUMAN'

  return (
    <div
      className={cn(
        'flex gap-3',
        isUser ? 'flex-row-reverse' : 'flex-row'
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full',
          isUser && 'bg-blue-100',
          isAI && 'bg-purple-100',
          isHuman && 'bg-green-100'
        )}
      >
        {isUser && <UserCircle className="h-5 w-5 text-blue-600" />}
        {isAI && <Bot className="h-5 w-5 text-purple-600" />}
        {isHuman && <User className="h-5 w-5 text-green-600" />}
      </div>

      {/* Bubble */}
      <div
        className={cn(
          'max-w-[70%] rounded-2xl px-4 py-2.5 text-sm',
          isUser &&
            'bg-blue-600 text-white rounded-tr-sm',
          isAI &&
            'bg-gray-100 text-gray-900 rounded-tl-sm',
          isHuman &&
            'bg-green-50 text-gray-900 border border-green-200 rounded-tl-sm'
        )}
      >
        {isHuman && (
          <p className="text-xs font-medium text-green-700 mb-1">Operatore</p>
        )}
        <p className="whitespace-pre-wrap">{message.content}</p>
        <p
          className={cn(
            'text-xs mt-1',
            isUser ? 'text-blue-100' : 'text-gray-400'
          )}
        >
          {format(new Date(message.createdAt), 'HH:mm')}
        </p>
      </div>
    </div>
  )
}
