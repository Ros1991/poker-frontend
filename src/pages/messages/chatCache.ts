// Atualizações do cache do histórico de uma conversa (SPEC-20261108-1638) a partir dos eventos do hub — fora dos
// componentes para o provider (que recebe os eventos mesmo com a conversa fechada) e a tela usarem a mesma regra.
import type { InfiniteData } from '@tanstack/react-query'
import type { ChatMessage, MessagePage } from '../../types/chat.types'

/** O dado do `useInfiniteQuery` do histórico: a página 0 é a mais recente; as seguintes são as anteriores */
export type MessagePages = InfiniteData<MessagePage, string | null>

/** Mensagem nova no fim da página mais recente (sem duplicar: o POST e o evento chegam os dois) */
export function appendMessage(old: MessagePages | undefined, message: ChatMessage): MessagePages | undefined {
  if (!old) return old
  if (old.pages.some((p) => p.items.some((m) => m.id === message.id))) return old
  const pages = old.pages.map((p, i) => (i === 0 ? { ...p, items: [...p.items, message] } : p))
  return { ...old, pages }
}

/** Mensagem apagada pelo autor: vira "mensagem apagada" onde estiver */
export function markDeleted(old: MessagePages | undefined, messageId: string, deletedAt: string): MessagePages | undefined {
  if (!old) return old
  const pages = old.pages.map((p) => ({
    ...p,
    items: p.items.map((m) => (m.id === messageId ? { ...m, isDeleted: true, body: null, deletedAt } : m)),
  }))
  return { ...old, pages }
}
