import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { logAudit } from '@/lib/utils/auditLog'
import { parsePdf } from '@/lib/utils/pdfParser'
import { embedDocument } from '@/lib/ai/embeddings'
import { logger } from '@/lib/utils/logger'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type')

    const where: Record<string, unknown> = {
      companyId: session.user.companyId,
    }

    if (type && ['FAQ', 'TEXT', 'PDF'].includes(type)) {
      where['type'] = type
    }

    const documents = await prisma.knowledgeDocument.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ documents })
  } catch (error) {
    logger.error({ error }, 'Knowledge list error')
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.companyId) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      undefined

    const contentType = req.headers.get('content-type') ?? ''

    let title = ''
    let content = ''
    let docType: 'FAQ' | 'TEXT' | 'PDF' = 'TEXT'

    if (contentType.includes('multipart/form-data')) {
      // Handle file upload
      const formData = await req.formData()
      const file = formData.get('file') as File | null
      const titleField = formData.get('title') as string | null

      if (!file) {
        return NextResponse.json({ error: 'File mancante' }, { status: 400 })
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: 'Il file supera il limite di 5MB' },
          { status: 400 }
        )
      }

      if (file.type !== 'application/pdf') {
        return NextResponse.json(
          { error: 'Solo file PDF sono supportati per l\'upload' },
          { status: 400 }
        )
      }

      const arrayBuffer = await file.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      content = await parsePdf(buffer)

      if (!content || content.trim().length < 10) {
        return NextResponse.json(
          { error: 'Impossibile estrarre testo dal PDF' },
          { status: 400 }
        )
      }

      title = titleField?.trim() || file.name.replace(/\.pdf$/i, '')
      docType = 'PDF'
    } else {
      // Handle JSON body
      const body = await req.json() as {
        title?: string
        content?: string
        type?: string
      }

      const { title: t, content: c, type } = body

      if (!t || !c) {
        return NextResponse.json(
          { error: 'Titolo e contenuto sono obbligatori' },
          { status: 400 }
        )
      }

      if (t.trim().length < 3) {
        return NextResponse.json(
          { error: 'Il titolo deve avere almeno 3 caratteri' },
          { status: 400 }
        )
      }

      if (c.trim().length < 10) {
        return NextResponse.json(
          { error: 'Il contenuto deve avere almeno 10 caratteri' },
          { status: 400 }
        )
      }

      title = t.trim()
      content = c.trim()
      docType =
        type && ['FAQ', 'TEXT', 'PDF'].includes(type)
          ? (type as 'FAQ' | 'TEXT' | 'PDF')
          : 'TEXT'
    }

    const document = await prisma.knowledgeDocument.create({
      data: {
        companyId: session.user.companyId,
        title,
        content,
        type: docType,
      },
    })

    // Generate and store embedding asynchronously
    embedDocument(document.id, content).catch((err) =>
      logger.error({ err, documentId: document.id }, 'Failed to embed document')
    )

    await logAudit({
      companyId: session.user.companyId,
      userId: session.user.id,
      action: 'KNOWLEDGE_UPLOAD',
      target: document.id,
      metadata: { title, type: docType },
      ip,
    })

    return NextResponse.json(document, { status: 201 })
  } catch (error) {
    logger.error({ error }, 'Knowledge create error')
    return NextResponse.json(
      { error: 'Errore interno del server' },
      { status: 500 }
    )
  }
}
