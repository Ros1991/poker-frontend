import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr'
import type { HubConnection } from '@microsoft/signalr'
import { getAccessToken, hasStoredSession } from '../api/client'
import {
  CONVERSATIONS_QUERY_KEY,
  UNREAD_CONVERSATIONS_QUERY_KEY,
  conversationMessagesQueryKey,
  conversationQueryKey,
} from '../api/chat.api'
import { appendMessage, markDeleted } from '../pages/messages/chatCache'
import type { MessagePages } from '../pages/messages/chatCache'
import type {
  ChatSocketEvents,
  Conversation,
  MessageDeletedEvent,
  MessageReadEvent,
  MessageReceivedEvent,
  UnreadConversations,
} from '../types/chat.types'
import { ChatSocketContext } from './chatSocketContextValue'
import type { ChatEventName, ChatSocketValue } from './chatSocketContextValue'

// Mesma sequência do hub do torneio; depois que a reconexão automática desiste, tenta de novo a cada 30 s
const RECONNECT_DELAYS = [0, 2000, 5000, 10000, 30000]
const RESTART_AFTER_MS = 30_000
const TYPING_INTERVAL_MS = 2000
const EVENTS: ChatEventName[] = ['MessageReceived', 'MessageRead', 'MessageDeleted', 'Typing']

type Handler = (payload: unknown) => void

/**
 * UMA conexão por aba com o `ChatHub` (`/hubs/chat`, SPEC-20261108-1638), montada no AppLayout para toda conta logada:
 * o servidor põe a conexão no grupo `user_{id}` ao conectar e por ela chegam `MessageReceived`, `MessageRead`,
 * `MessageDeleted` e `Typing`. Aqui mesmo o contador de conversas não lidas (envelope do cabeçalho, item do menu e título
 * da aba) é atualizado a partir dos eventos, e ao reconectar as consultas são recarregadas (o que chegou no intervalo
 * não veio pelo socket). A tela da conversa usa `openConversation`/`closeConversation` (presença: a notificação só nasce
 * com a conversa fechada) e `typing`. O token de dealer não tem este layout, então nunca conecta aqui.
 */
export function ChatSocketProvider({ children, enabled = true }: { children: ReactNode; enabled?: boolean }) {
  const queryClient = useQueryClient()
  const [isConnected, setIsConnected] = useState(false)
  const connectionRef = useRef<HubConnection | null>(null)
  const handlersRef = useRef(new Map<ChatEventName, Set<Handler>>())
  const reconnectHandlersRef = useRef(new Set<() => void>())
  const openIdRef = useRef<string | null>(null)
  const lastTypingRef = useRef(0)

  const emit = useCallback((event: ChatEventName, payload: unknown) => {
    handlersRef.current.get(event)?.forEach((h) => {
      try {
        h(payload)
      } catch (err) {
        console.error(`Erro no handler de ${event}:`, err)
      }
    })
  }, [])

  useEffect(() => {
    if (!enabled || !hasStoredSession()) return

    let cancelled = false
    let restartTimer: ReturnType<typeof setTimeout> | null = null
    const hubUrl = (import.meta.env.VITE_API_BASE_URL ?? '') + '/hubs/chat'
    const connection = new HubConnectionBuilder()
      .withUrl(hubUrl, { accessTokenFactory: () => getAccessToken() ?? '' })
      .withAutomaticReconnect(RECONNECT_DELAYS)
      .configureLogging(LogLevel.Warning)
      .build()
    connectionRef.current = connection

    const setUnread = (count: number) =>
      queryClient.setQueryData<UnreadConversations>(UNREAD_CONVERSATIONS_QUERY_KEY, { count })

    for (const event of EVENTS) {
      connection.on(event, (payload: unknown) => {
        if (cancelled) return
        // O contador do envelope segue o que o servidor mandou para ESTA conta; a lista de conversas recarrega; e o
        // histórico em cache da conversa (aberto ou não nesta aba) ganha a mensagem — assim, voltar a uma conversa que
        // ficou fechada enquanto chegavam mensagens não mostra o cache velho
        if (event === 'MessageReceived') {
          const e = payload as MessageReceivedEvent
          setUnread(e.unreadConversations)
          queryClient.setQueryData<MessagePages>(conversationMessagesQueryKey(e.conversationId), (old) => appendMessage(old, e.message))
          void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
        } else if (event === 'MessageRead') {
          const e = payload as MessageReadEvent
          setUnread(e.unreadConversations)
          queryClient.setQueryData<Conversation>(conversationQueryKey(e.conversationId), (old) =>
            old && old.other.id === e.userId ? { ...old, otherLastReadAt: e.readAt } : old,
          )
          void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
        } else if (event === 'MessageDeleted') {
          const e = payload as MessageDeletedEvent
          queryClient.setQueryData<MessagePages>(conversationMessagesQueryKey(e.conversationId), (old) =>
            markDeleted(old, e.messageId, new Date().toISOString()),
          )
          void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
        }
        emit(event, payload)
      })
    }

    const reopen = async () => {
      const id = openIdRef.current
      if (!id || connection.state !== HubConnectionState.Connected) return
      try {
        await connection.invoke('OpenConversation', id)
      } catch (err) {
        console.error('Erro ao reabrir a conversa no hub:', err)
      }
    }

    const start = async () => {
      if (cancelled) return
      try {
        await connection.start()
        if (cancelled) {
          await connection.stop()
          return
        }
        setIsConnected(true)
        await reopen()
      } catch (err) {
        if (cancelled) return
        console.error('Erro ao conectar às mensagens:', err)
        restartTimer = setTimeout(() => void start(), RESTART_AFTER_MS)
      }
    }

    connection.onreconnecting(() => {
      if (!cancelled) setIsConnected(false)
    })
    connection.onreconnected(() => {
      if (cancelled) return
      setIsConnected(true)
      void reopen()
      void queryClient.invalidateQueries({ queryKey: UNREAD_CONVERSATIONS_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
      reconnectHandlersRef.current.forEach((h) => h())
    })
    connection.onclose(() => {
      if (cancelled) return
      setIsConnected(false)
      if (hasStoredSession()) restartTimer = setTimeout(() => void start(), RESTART_AFTER_MS)
    })

    void start()

    return () => {
      cancelled = true
      if (restartTimer) clearTimeout(restartTimer)
      connectionRef.current = null
      if (
        connection.state === HubConnectionState.Connected ||
        connection.state === HubConnectionState.Connecting ||
        connection.state === HubConnectionState.Reconnecting
      ) {
        void connection.stop()
      }
      setIsConnected(false)
    }
  }, [enabled, queryClient, emit])

  const subscribe = useCallback(<K extends ChatEventName>(event: K, handler: (payload: ChatSocketEvents[K]) => void) => {
    const set = handlersRef.current.get(event) ?? new Set<Handler>()
    handlersRef.current.set(event, set)
    const wrapped: Handler = (payload) => handler(payload as ChatSocketEvents[K])
    set.add(wrapped)
    return () => {
      set.delete(wrapped)
    }
  }, [])

  const onReconnected = useCallback((handler: () => void) => {
    reconnectHandlersRef.current.add(handler)
    return () => {
      reconnectHandlersRef.current.delete(handler)
    }
  }, [])

  const openConversation = useCallback((conversationId: string) => {
    openIdRef.current = conversationId
    const connection = connectionRef.current
    if (connection?.state === HubConnectionState.Connected) {
      connection.invoke('OpenConversation', conversationId).catch((err: unknown) => {
        console.error('Erro ao abrir a conversa no hub:', err)
      })
    }
  }, [])

  const closeConversation = useCallback((conversationId: string) => {
    if (openIdRef.current === conversationId) openIdRef.current = null
    const connection = connectionRef.current
    if (connection?.state === HubConnectionState.Connected) {
      connection.invoke('CloseConversation', conversationId).catch(() => {
        // a conexão pode ter caído: o servidor limpa ao desconectar
      })
    }
  }, [])

  const typing = useCallback((conversationId: string) => {
    const now = Date.now()
    if (now - lastTypingRef.current < TYPING_INTERVAL_MS) return
    lastTypingRef.current = now
    const connection = connectionRef.current
    if (connection?.state === HubConnectionState.Connected) {
      connection.invoke('Typing', conversationId).catch(() => {
        // "digitando" é só conveniência
      })
    }
  }, [])

  const value = useMemo<ChatSocketValue>(
    () => ({ isConnected, subscribe, onReconnected, openConversation, closeConversation, typing }),
    [isConnected, subscribe, onReconnected, openConversation, closeConversation, typing],
  )

  return <ChatSocketContext.Provider value={value}>{children}</ChatSocketContext.Provider>
}
