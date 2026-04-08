import { Badge } from '@/components/ui/Badge'
import type { ConversationStatus } from '@/types'

interface StatusBadgeProps {
  status: ConversationStatus
}

const STATUS_CONFIG: Record<
  ConversationStatus,
  { label: string; variant: 'success' | 'warning' | 'gray' }
> = {
  OPEN: { label: 'Aperta', variant: 'success' },
  WAITING_HUMAN: { label: 'Attende operatore', variant: 'warning' },
  CLOSED: { label: 'Chiusa', variant: 'gray' },
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status]
  return <Badge variant={config.variant}>{config.label}</Badge>
}
