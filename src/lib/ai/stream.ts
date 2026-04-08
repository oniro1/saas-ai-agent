import { anthropic } from './client'
import { buildSafeSystemPrompt, formatUserMessage } from './safety'
import { retrieveRelevantDocs, buildContext } from './rag'
import { withRetry } from './retry'
import type { BotTone, Message } from '@/types'

interface StreamOptions {
  companyId: string
  companyName: string
  botName: string
  botTone: BotTone
  language: string
  customSystemPrompt?: string
  userMessage: string
  conversationHistory: Message[]
}

export async function streamChatResponse(
  options: StreamOptions
): Promise<ReadableStream<Uint8Array>> {
  const {
    companyId,
    companyName,
    botName,
    botTone,
    language,
    customSystemPrompt,
    userMessage,
    conversationHistory,
  } = options

  // Retrieve relevant documents via RAG
  const relevantDocs = await retrieveRelevantDocs(companyId, userMessage)
  const context = buildContext(relevantDocs)

  // Build safe system prompt
  const systemPrompt = buildSafeSystemPrompt({
    companyName,
    botName,
    botTone,
    language,
    customSystemPrompt,
    context,
  })

  // Build message history for Claude
  const messages: Array<{ role: 'user' | 'assistant'; content: string }> = []

  // Add conversation history (last 10 messages max)
  const recentHistory = conversationHistory.slice(-10)
  for (const msg of recentHistory) {
    if (msg.role === 'USER') {
      messages.push({ role: 'user', content: formatUserMessage(msg.content) })
    } else if (msg.role === 'AI') {
      messages.push({ role: 'assistant', content: msg.content })
    }
    // Skip HUMAN messages (agent messages) from AI context
  }

  // Add current user message
  messages.push({
    role: 'user',
    content: formatUserMessage(userMessage),
  })

  const encoder = new TextEncoder()

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const anthropicStream = await withRetry(() =>
          anthropic.messages.stream({
            model: 'claude-sonnet-4-6',
            max_tokens: 1024,
            system: systemPrompt,
            messages,
          })
        )

        for await (const chunk of anthropicStream) {
          if (
            chunk.type === 'content_block_delta' &&
            chunk.delta.type === 'text_delta'
          ) {
            const data = `data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`
            controller.enqueue(encoder.encode(data))
          }
        }

        // Send done signal
        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        controller.close()
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error'
        const data = `data: ${JSON.stringify({ error: errorMessage })}\n\n`
        controller.enqueue(encoder.encode(data))
        controller.close()
      }
    },
  })

  return stream
}
