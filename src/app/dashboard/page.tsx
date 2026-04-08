import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { prisma } from '@/lib/db/prisma'
import { Card, CardContent } from '@/components/ui/Card'
import { MessageSquare, BookOpen, Zap, PhoneCall } from 'lucide-react'
import Link from 'next/link'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session) return null

  const companyId = session.user.companyId

  const [
    openConversations,
    waitingHuman,
    totalDocs,
    company,
  ] = await Promise.all([
    prisma.conversation.count({ where: { companyId, status: 'OPEN' } }),
    prisma.conversation.count({ where: { companyId, status: 'WAITING_HUMAN' } }),
    prisma.knowledgeDocument.count({ where: { companyId } }),
    prisma.company.findUnique({
      where: { id: companyId },
      select: { name: true, widgetToken: true, botName: true },
    }),
  ])

  const stats = [
    {
      title: 'Conversazioni Aperte',
      value: openConversations,
      icon: MessageSquare,
      color: 'bg-blue-50 text-blue-600',
      href: '/dashboard/conversations?status=OPEN',
    },
    {
      title: 'In Attesa Operatore',
      value: waitingHuman,
      icon: PhoneCall,
      color: 'bg-orange-50 text-orange-600',
      href: '/dashboard/conversations?status=WAITING_HUMAN',
    },
    {
      title: 'Documenti Knowledge',
      value: totalDocs,
      icon: BookOpen,
      color: 'bg-green-50 text-green-600',
      href: '/dashboard/knowledge',
    },
    {
      title: 'Bot Attivo',
      value: company?.botName ?? 'Assistant',
      icon: Zap,
      color: 'bg-purple-50 text-purple-600',
      href: '/dashboard/settings',
    },
  ]

  return (
    <div className="p-6 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Benvenuto, {session.user.name}
        </h1>
        <p className="text-gray-500 mt-1">
          Dashboard di {company?.name ?? 'la tua azienda'}
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Link key={stat.title} href={stat.href}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="flex items-center gap-4">
                  <div
                    className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${stat.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">{stat.title}</p>
                    <p className="text-xl font-bold text-gray-900">
                      {stat.value}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* Widget embed info */}
      <Card>
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">
            Incorpora il widget
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Aggiungi questo script al tuo sito web per attivare il chatbot
          </p>
        </div>
        <CardContent>
          <div className="rounded-lg bg-gray-900 p-4 font-mono text-xs text-gray-100 overflow-x-auto">
            <pre>{`<script
  src="${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/widget.js"
  data-token="${company?.widgetToken ?? 'IL_TUO_TOKEN'}"
  defer
></script>`}</pre>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Incolla questo script prima della chiusura del tag &lt;/body&gt;
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
