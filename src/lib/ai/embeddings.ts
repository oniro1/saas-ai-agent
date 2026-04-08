import { prisma } from '@/lib/db/prisma'
import { extractKeywords } from './rag'
import { aiLogger } from '@/lib/utils/logger'
import type { KnowledgeDocument } from '@/types'

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += (a[i] ?? 0) * (b[i] ?? 0)
    normA += (a[i] ?? 0) ** 2
    normB += (b[i] ?? 0) ** 2
  }
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

async function generateOpenAIEmbedding(text: string): Promise<number[]> {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: text.slice(0, 8000),
    }),
  })

  if (!response.ok) {
    throw new Error(`OpenAI embeddings API error: ${response.status}`)
  }

  const data = (await response.json()) as {
    data: { embedding: number[] }[]
  }
  return data.data[0]?.embedding ?? []
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  if (!process.env.OPENAI_API_KEY) {
    return null
  }

  try {
    return await generateOpenAIEmbedding(text)
  } catch (err) {
    aiLogger.error({ err }, 'Failed to generate embedding')
    return null
  }
}

export async function embedDocument(
  documentId: string,
  content: string
): Promise<void> {
  const embedding = await generateEmbedding(content)
  if (!embedding || embedding.length === 0) return

  await prisma.documentEmbedding.upsert({
    where: { documentId },
    update: { embedding: JSON.stringify(embedding) },
    create: { documentId, embedding: JSON.stringify(embedding) },
  })
}

export async function similaritySearch(
  query: string,
  companyId: string,
  limit = 3
): Promise<KnowledgeDocument[]> {
  if (!process.env.OPENAI_API_KEY) {
    return []
  }

  const queryEmbedding = await generateEmbedding(query)
  if (!queryEmbedding || queryEmbedding.length === 0) {
    return []
  }

  const docs = await prisma.knowledgeDocument.findMany({
    where: { companyId },
    include: { embedding: true },
  })

  const scored = docs
    .filter((d) => d.embedding?.embedding)
    .map((d) => {
      const embArray = JSON.parse(d.embedding!.embedding!) as number[]
      const score = cosineSimilarity(queryEmbedding, embArray)
      return { doc: d, score }
    })

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.doc as KnowledgeDocument)
}

export function hasEmbeddingsSupport(): boolean {
  return !!process.env.OPENAI_API_KEY
}

export { extractKeywords }
