import { useContext, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import * as chatApi from '../api/chat.api'
import { UNREAD_CONVERSATIONS_QUERY_KEY } from '../api/chat.api'
import { ChatSocketContext } from '../contexts/chatSocketContextValue'
import type { ChatEventName, ChatSocketValue } from '../contexts/chatSocketContextValue'
import type { ChatSocketEvents } from '../types/chat.types'
import { useAuth } from './useAuth'

/** A conexão da conta com o `ChatHub` (SPEC-20261108-1638), montada no AppLayout pelo `ChatSocketProvider`. */
export function useChatSocket(): ChatSocketValue {
  const context = useContext(ChatSocketContext)
  if (!context) {
    throw new Error('useChatSocket deve ser usado dentro de um ChatSocketProvider')
  }
  return context
}

/** Registra um handler para um evento do hub enquanto o componente estiver montado (a referência pode mudar à vontade). */
export function useChatEvent<K extends ChatEventName>(event: K, handler: (payload: ChatSocketEvents[K]) => void) {
  const { subscribe } = useChatSocket()
  useEffect(() => subscribe(event, handler), [subscribe, event, handler])
}

/**
 * Quantas conversas têm mensagem não lida: o envelope do cabeçalho, o item "Mensagens" do menu e o prefixo "(N) " do
 * título da aba leem daqui. A consulta é a inicial; os eventos do hub (`MessageReceived`, `MessageRead`) atualizam o
 * cache no provider, e ao reconectar ela é recarregada.
 */
export function useUnreadConversations(): number {
  const { user } = useAuth()
  const unread = useQuery({
    queryKey: UNREAD_CONVERSATIONS_QUERY_KEY,
    queryFn: chatApi.getUnreadConversations,
    enabled: !!user?.id,
    staleTime: 60_000,
  })
  return unread.data?.count ?? 0
}
