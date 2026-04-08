import { prisma } from '@/lib/db/prisma'
import { similaritySearch, hasEmbeddingsSupport } from './embeddings'
import type { KnowledgeDocument } from '@/types'

const MAX_DOCS = 3
const MIN_KEYWORD_LENGTH = 3

export function extractKeywords(text: string): string[] {
  // Common stop words in Italian and English
  const stopWords = new Set([
    'il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una',
    'di', 'da', 'in', 'con', 'su', 'per', 'tra', 'fra',
    'e', 'o', 'ma', 'se', 'che', 'chi', 'cui', 'non',
    'mi', 'ti', 'ci', 'vi', 'si', 'ne', 'ho', 'ha',
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on',
    'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are',
    'was', 'were', 'be', 'been', 'have', 'has', 'do', 'does',
    'it', 'its', 'this', 'that', 'these', 'those',
  ])

  return text
    .toLowerCase()
    .replace(/[^\w\sàèéìíîòóùú]/g, ' ')
    .split(/\s+/)
    .filter(
      (word) =>
        word.length >= MIN_KEYWORD_LENGTH && !stopWords.has(word)
    )
    .slice(0, 10) // Max 10 keywords
}

async function keywordSearch(
  companyId: string,
  query: string
): Promise<KnowledgeDocument[]> {
  const keywords = extractKeywords(query)

  if (keywords.length === 0) {
    return []
  }

  const conditions = keywords.map((keyword) => ({
    OR: [
      { title: { contains: keyword, mode: 'insensitive' as const } },
      { content: { contains: keyword, mode: 'insensitive' as const } },
    ],
  }))

  const docs = await prisma.knowledgeDocument.findMany({
    where: {
      companyId,
      OR: conditions,
    },
    orderBy: { createdAt: 'desc' },
    take: MAX_DOCS * 3,
  })

  const scored = docs.map((doc) => {
    const text = `${doc.title} ${doc.content}`.toLowerCase()
    const score = keywords.reduce((acc, keyword) => {
      const titleMatch = doc.title.toLowerCase().includes(keyword) ? 2 : 0
      const contentMatches = (text.match(new RegExp(keyword, 'gi')) || []).length
      return acc + titleMatch + contentMatches
    }, 0)
    return { doc, score }
  })

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_DOCS)
    .map((item) => item.doc as KnowledgeDocument)
}

export async function retrieveRelevantDocs(
  companyId: string,
  query: string
): Promise<KnowledgeDocument[]> {
  if (hasEmbeddingsSupport()) {
    const embeddingResults = await similaritySearch(query, companyId, MAX_DOCS)
    if (embeddingResults.length > 0) {
      return embeddingResults
    }
  }

  return keywordSearch(companyId, query)
}

export function buildContext(docs: KnowledgeDocument[]): string {
  if (docs.length === 0) {
    return ''
  }

  const sections = docs.map((doc, index) => {
    const typeLabel =
      doc.type === 'FAQ'
        ? 'FAQ'
        : doc.type === 'PDF'
          ? 'Documento PDF'
          : 'Documento'
    return `[${typeLabel} ${index + 1}: ${doc.title}]\n${doc.content}`
  })

  return sections.join('\n\n---\n\n')
}
