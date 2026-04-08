export type Role = 'ADMIN' | 'AGENT'
export type BotTone = 'FORMAL' | 'FRIENDLY' | 'COMMERCIAL'
export type ConversationStatus = 'OPEN' | 'WAITING_HUMAN' | 'CLOSED'
export type Channel = 'WIDGET' | 'EMAIL' | 'WHATSAPP'
export type MessageRole = 'USER' | 'AI' | 'HUMAN'
export type DocumentType = 'FAQ' | 'TEXT' | 'PDF'
export type EventType =
  | 'CONVERSATION_STARTED'
  | 'MESSAGE_SENT'
  | 'HANDOFF'
  | 'RESOLVED'

export interface Company {
  id: string
  name: string
  industry: string
  widgetToken: string
  botName: string
  botTone: BotTone
  language: string
  active: boolean
  createdAt: Date
}

export interface User {
  id: string
  name: string
  email: string
  companyId: string
  role: Role
  createdAt: Date
}

export interface Chatbot {
  id: string
  companyId: string
  systemPrompt: string
  active: boolean
  createdAt: Date
}

export interface Conversation {
  id: string
  companyId: string
  status: ConversationStatus
  channel: Channel
  visitorId: string
  createdAt: Date
  updatedAt: Date
  messages?: Message[]
  _count?: {
    messages: number
  }
}

export interface Message {
  id: string
  conversationId: string
  role: MessageRole
  content: string
  createdAt: Date
}

export interface KnowledgeDocument {
  id: string
  companyId: string
  title: string
  content: string
  type: DocumentType
  createdAt: Date
}

export interface AnalyticsEvent {
  id: string
  companyId: string
  type: EventType
  metadata: Record<string, unknown>
  createdAt: Date
}

export interface AnalyticsStats {
  totalConversations: number
  totalMessages: number
  automationRate: number
  handoffCount: number
  resolvedCount: number
  openConversations: number
  waitingHuman: number
}

export interface WidgetConfig {
  botName: string
  botTone: BotTone
  language: string
  companyName: string
}

export interface ChatRequest {
  message: string
  conversationId?: string
  visitorId: string
  widgetToken?: string
}

export interface SessionUser {
  id: string
  name: string
  email: string
  companyId: string
  role: Role
}

declare module 'next-auth' {
  interface Session {
    user: SessionUser
  }
  interface User {
    id: string
    companyId: string
    role: Role
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    companyId: string
    role: Role
  }
}
