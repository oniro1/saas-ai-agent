import Link from 'next/link'
import { Bot, MessageSquare, Zap, Shield, BarChart2, BookOpen } from 'lucide-react'

const features = [
  {
    icon: MessageSquare,
    title: 'Chat in tempo reale',
    description:
      'Widget embeddabile per il tuo sito web. I clienti possono chiedere aiuto 24/7.',
  },
  {
    icon: Zap,
    title: 'Risposte istantanee con AI',
    description:
      'Claude risponde automaticamente usando la tua knowledge base aziendale.',
  },
  {
    icon: BookOpen,
    title: 'Knowledge Base integrata',
    description:
      'Carica FAQ, documenti e testi. L\'AI usa RAG per trovare le risposte più rilevanti.',
  },
  {
    icon: Shield,
    title: 'Sicuro e controllato',
    description:
      'Anti-prompt injection, sanitizzazione input, rate limiting integrato.',
  },
  {
    icon: BarChart2,
    title: 'Analytics avanzate',
    description:
      'Monitora conversazioni, messaggi, tasso di automazione e handoff a operatori.',
  },
  {
    icon: MessageSquare,
    title: 'Human Handoff',
    description:
      'Gli agenti possono prendere in carico le conversazioni quando necessario.',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="border-b border-gray-100 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <span className="font-semibold text-gray-900">AI Support Agent</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              Accedi
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              Inizia gratis
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-1.5 text-sm text-blue-700 font-medium mb-6">
          <Zap className="h-3.5 w-3.5" />
          Powered by Claude AI
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6 leading-tight">
          Supporto clienti AI{' '}
          <span className="text-blue-600">automatico e intelligente</span>
        </h1>
        <p className="text-xl text-gray-500 mb-8 max-w-2xl mx-auto">
          Crea il tuo chatbot personalizzato in pochi minuti. Carica la tua
          knowledge base, incorpora il widget e lascia che l&apos;AI risponda
          ai tuoi clienti 24/7.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link
            href="/register"
            className="rounded-xl bg-blue-600 px-8 py-3.5 text-base font-semibold text-white hover:bg-blue-700 transition-colors shadow-sm"
          >
            Inizia gratis
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-gray-300 bg-white px-8 py-3.5 text-base font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Hai già un account?
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 border-t border-gray-100">
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
          Tutto quello di cui hai bisogno
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => {
            const Icon = feature.icon
            return (
              <div
                key={feature.title}
                className="rounded-xl border border-gray-100 bg-white p-6 hover:border-blue-200 hover:shadow-sm transition-all"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 mb-4">
                  <Icon className="h-5 w-5 text-blue-600" />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-gray-500">{feature.description}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-blue-600 py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Pronto a iniziare?
          </h2>
          <p className="text-blue-100 mb-8">
            Registrati ora e configura il tuo assistente AI in pochi minuti.
          </p>
          <Link
            href="/register"
            className="rounded-xl bg-white px-8 py-3.5 text-base font-semibold text-blue-600 hover:bg-blue-50 transition-colors"
          >
            Crea il tuo account
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600">
              <Bot className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm text-gray-600">AI Support Agent</span>
          </div>
          <p className="text-sm text-gray-400">
            &copy; {new Date().getFullYear()} AI Support Agent. Tutti i diritti riservati.
          </p>
        </div>
      </footer>
    </div>
  )
}
