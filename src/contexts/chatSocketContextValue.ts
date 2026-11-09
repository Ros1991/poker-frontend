import { createContext } from 'react'
import type { ChatSocketEvents } from '../types/chat.types'

// Contexto da conexão com o ChatHub (SPEC-20261108-1638), separado do provider (ChatSocketContext.tsx) para o arquivo do
// provider só exportar componente (react-refresh/only-export-components). Leia com `useChatSocket`.

export type ChatEventName = keyof ChatSocketEvents

export interface ChatSocketValue {
  isConnected: boolean
  /** Registra um handler para um evento do hub; devolve a função que desinscreve */
  subscribe: <K extends ChatEventName>(event: K, handler: (payload: ChatSocketEvents[K]) => void) => () => void
  /** A conexão voltou depois de cair: hora de recarregar o que pode ter chegado no intervalo */
  onReconnected: (handler: () => void) => () => void
  /** A tela da conversa abriu nesta aba (as mensagens dela não viram notificação) — refeito sozinho ao reconectar */
  openConversation: (conversationId: string) => void
  closeConversation: (conversationId: string) => void
  /** Avisa a outra conta que estou digitando (no máximo 1 a cada 2 s; o excesso é descartado aqui mesmo) */
  typing: (conversationId: string) => void
}

export const ChatSocketContext = createContext<ChatSocketValue | null>(null)
