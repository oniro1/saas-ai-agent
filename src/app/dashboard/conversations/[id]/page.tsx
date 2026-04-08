import { ChatView } from '@/components/dashboard/ChatView'

interface ConversationPageProps {
  params: { id: string }
}

export default function ConversationPage({ params }: ConversationPageProps) {
  return (
    <div className="h-full flex flex-col">
      <ChatView conversationId={params.id} />
    </div>
  )
}
