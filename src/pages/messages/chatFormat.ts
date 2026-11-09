// Apoio das telas de mensagens (SPEC-20261108-1638): formatação de horas e os rótulos dos motivos de denúncia — fora dos
// componentes por causa do react-refresh e para a suíte.
import type { ChatMessage, ReportReason } from '../../types/chat.types'

const TIME_FORMAT = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const DAY_SHORT_FORMAT = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' })
const DAY_LONG_FORMAT = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
const DAY_YEAR_FORMAT = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** "14:05" */
export function formatTime(iso: string): string {
  try {
    return TIME_FORMAT.format(new Date(iso))
  } catch {
    return ''
  }
}

/** Hora da última mensagem na lista: hoje "14:05"; ontem "Ontem"; antes "08/11" */
export function formatListTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)
  if (diffDays === 0) return TIME_FORMAT.format(date)
  if (diffDays === 1) return 'Ontem'
  return DAY_SHORT_FORMAT.format(date)
}

/** Separador de dia no histórico: "Hoje", "Ontem", "sexta-feira, 6 de novembro" (com o ano quando não é o atual) */
export function dayDivider(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)
  if (diffDays === 0) return 'Hoje'
  if (diffDays === 1) return 'Ontem'
  return date.getFullYear() === now.getFullYear() ? DAY_LONG_FORMAT.format(date) : DAY_YEAR_FORMAT.format(date)
}

/** Chave do dia (para agrupar mensagens) */
export function dayKey(iso: string): string {
  return String(startOfDay(new Date(iso)))
}

/** Prévia da última mensagem na lista: "Você: …" quando foi minha; apagada vira o texto em itálico na tela */
export function lastMessagePreview(message: ChatMessage | null, myId: string | undefined): { text: string; deleted: boolean; mine: boolean } {
  if (!message) return { text: 'Nenhuma mensagem ainda', deleted: false, mine: false }
  const mine = message.senderId === myId
  if (message.isDeleted) return { text: 'Mensagem apagada', deleted: true, mine }
  return { text: (message.body ?? '').replace(/\s+/g, ' ').trim(), deleted: false, mine }
}

export const REPORT_REASON_OPTIONS: { value: ReportReason; label: string }[] = [
  { value: 'Spam', label: 'Spam ou propaganda' },
  { value: 'Harassment', label: 'Assédio, ameaça ou ofensa' },
  { value: 'Scam', label: 'Golpe ou pedido de dinheiro' },
  { value: 'Inappropriate', label: 'Conteúdo impróprio' },
  { value: 'Other', label: 'Outro motivo' },
]

export function reportReasonLabel(reason: string): string {
  return REPORT_REASON_OPTIONS.find((o) => o.value === reason)?.label ?? 'Outro motivo'
}

/** Texto do "mensagem apagada" (um lugar só: bolha, lista e suíte) */
export const DELETED_MESSAGE_TEXT = 'Mensagem apagada'

/** Limite do texto (o mesmo do backend) */
export const MESSAGE_MAX_LENGTH = 2000
