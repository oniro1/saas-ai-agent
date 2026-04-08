import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { streamChatResponse } from '@/lib/ai/stream'
import { sanitizeAndValidate } from '@/lib/utils/sanitize'
import { checkRateLimit } from '@/lib/utils/rateLimit'
import { generateSafeResponse } from '@/lib/ai/safety'
import { checkMessageLimit, incrementMessageCount } from '@/lib/utils/usageLimits'
import { chatLogger } from '@/lib/utils/logger'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    // Rate limiting by IP
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      'unknown'

    const rateLimit = await checkRateLimit(ip, 'chat', 20)
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Troppe richieste. Riprova tra un minuto.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(rateLimit.resetIn),
          },
        }
      )
    }

    const body = await req.json() as {
      message?: string
      conversationId?: string
      visitorId?: string
      widgetToken?: string
    }

    const { message, conversationId, visitorId, widgetToken } = body

    if (!message || !visitorId) {
      return NextResponse.json(
        { error: 'Parametri mancanti: message e visitorId sono obbligatori' },
        { status: 400 }
      )
    }

    // Sanitize and validate input
    const { sanitized, isInjection, tooLong } = sanitizeAndValidate(message)

    if (isInjection) {
      // Return safe response without processing
      const safeMsg = generateSafeResponse('it')
      return new Response(
        `data: ${JSON.stringify({ text: safeMsg })}\n\ndata: [DONE]\n\n`,
        {
          headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
          },
        }
      )
    }

    if (!sanitized || sanitized.trim().length === 0) {
      return NextResponse.json(
        { error: 'Messaggio non valido' },
        { status: 400 }
      )
    }

    // Find company by widget token
    let companyId: string
    let company: {
      id: string
      name: string
      botName: string
      botTone: 'FORMAL' | 'FRIENDLY' | 'COMMERCIAL'
      language: string
      chatbots: { systemPrompt: string; active: boolean }[]
    } | null = null

    if (widgetToken) {
      company = await prisma.company.findUnique({
        where: { widgetToken, active: true },
        include: {
          chatbots: {
            where: { active: true },
            take: 1,
          },
        },
      })

      if (!company) {
        return NextResponse.json(
          { error: 'Widget token non valido' },
          { status: 401 }
        )
      }
      companyId = company.id
    } else {
      return NextResponse.json(
        { error: 'Widget token mancante' },
        { status: 400 }
      )
    }

    // Check message usage limit
    const usageCheck = await checkMessageLimit(companyId)
    if (!usageCheck.allowed) {
      return NextResponse.json(
        { error: 'Limite messaggi raggiunto. Aggiorna il piano.' },
        { status: 429 }
      )
    }

    // Find or create conversation
    let conversation: { id: string; messages: { id: string; conversationId: string; role: string; content: string; createdAt: Date }[] }

    if (conversationId) {
      const existing = await prisma.conversation.findUnique({
        where: { id: conversationId, companyId },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
          },
        },
      })

      if (!existing) {
        return NextResponse.json(
          { error: 'Conversazione non trovata' },
          { status: 404 }
        )
      }

      // Don't process AI responses if conversation is waiting for human
      if (existing.status === 'WAITING_HUMAN') {
        return new Response(
          `data: ${JSON.stringify({ text: 'La tua richiesta è stata inoltrata a un operatore umano. Riceverai assistenza a breve.' })}\n\ndata: [DONE]\n\n`,
          {
            headers: {
              'Content-Type': 'text/event-stream',
              'Cache-Control': 'no-cache',
              Connection: 'keep-alive',
            },
          }
        )
      }

      conversation = existing as typeof conversation
    } else {
      // Create new conversation
      const newConversation = await prisma.conversation.create({
        data: {
          companyId,
          visitorId,
          status: 'OPEN',
          channel: 'WIDGET',
        },
        include: { messages: true },
      })

      // Track analytics
      await prisma.analyticsEvent.create({
        data: {
          companyId,
          type: 'CONVERSATION_STARTED',
          metadata: { visitorId, channel: 'WIDGET' },
        },
      })

      conversation = newConversation as typeof conversation
    }

    // Save user message
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: 'USER',
        content: sanitized,
      },
    })

    // Track message analytics
    await prisma.analyticsEvent.create({
      data: {
        companyId,
        type: 'MESSAGE_SENT',
        metadata: { conversationId: conversation.id, role: 'USER' },
      },
    })

    // Update conversation updatedAt
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    })

    const customSystemPrompt = company.chatbots[0]?.systemPrompt

    // Build conversation history for AI context
    const history = conversation.messages.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      role: m.role as 'USER' | 'AI' | 'HUMAN',
      content: m.content,
      createdAt: m.createdAt,
    }))

    // Stream AI response
    const aiStream = await streamChatResponse({
      companyId,
      companyName: company.name,
      botName: company.botName,
      botTone: company.botTone,
      language: company.language,
      customSystemPrompt,
      userMessage: sanitized,
      conversationHistory: history,
    })

    // We need to capture the full AI response to save it to DB
    const encoder = new TextEncoder()
    let fullResponse = ''
    const conversationId_ = conversation.id

    const transformStream = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        const text = new TextDecoder().decode(chunk)
        // Parse SSE data to extract text
        const lines = text.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const data = JSON.parse(line.slice(6)) as { text?: string }
              if (data.text) {
                fullResponse += data.text
              }
            } catch {
              // ignore parse errors
            }
          }
        }
        controller.enqueue(chunk)
      },
      async flush() {
        // Save AI response to DB after streaming completes
        if (fullResponse.trim()) {
          await prisma.message.create({
            data: {
              conversationId: conversationId_,
              role: 'AI',
              content: fullResponse,
            },
          })

          await prisma.analyticsEvent.create({
            data: {
              companyId,
              type: 'MESSAGE_SENT',
              metadata: { conversationId: conversationId_, role: 'AI' },
            },
          })

          // Increment message usage count
          await incrementMessageCount(companyId)
        }
      },
    })

    const responseStream = aiStream.pipeThrough(transformStream)

    return new Response(responseStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Conversation-Id': conversation.id,
      },
    })
  } catch (error) {
    chatLogger.error({ error }, 'Chat API error')
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}
