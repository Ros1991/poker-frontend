import { useEffect, useRef, useState } from 'react'
import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr'
import { getAccessToken, hasStoredSession } from '../api/client'
import type { NotificationCreatedEvent } from '../types/notification.types'

interface UseAccountSocketOptions {
  /** Chega uma notificação nova da conta (evento `NotificationCreated` do grupo `user_{id}`) */
  onNotificationCreated?: (event: NotificationCreatedEvent) => void
  /** A conexão voltou depois de cair: hora de recarregar a lista (o que chegou no intervalo não veio pelo socket) */
  onReconnected?: () => void
  enabled?: boolean
}

// Depois que a reconexão automática desiste (a sequência abaixo acaba em 30 s), tenta de novo a cada 30 s enquanto a
// tela estiver aberta — a conta fica horas logada no mesmo navegador
const RECONNECT_DELAYS = [0, 2000, 5000, 10000, 30000]
const RESTART_AFTER_MS = 30_000

/**
 * Uma conexão da CONTA com o hub (SPEC-20261108-1635), independente de torneio: o servidor põe toda conexão com token de
 * usuário no grupo `user_{id}` ao conectar (sem `JoinTournament`), e por ela chegam as notificações em tempo real. O
 * `useWebSocket` continua sendo a conexão de um torneio aberto (painel, terminal, telão). Aberta pelo sino do cabeçalho
 * (uma por aba), com reconexão automática e nova tentativa depois que ela desiste.
 */
export function useAccountSocket({ onNotificationCreated, onReconnected, enabled = true }: UseAccountSocketOptions) {
  const [isConnected, setIsConnected] = useState(false)

  // Refs para os callbacks: trocar o handler não derruba a conexão
  const onCreatedRef = useRef(onNotificationCreated)
  const onReconnectedRef = useRef(onReconnected)
  useEffect(() => {
    onCreatedRef.current = onNotificationCreated
    onReconnectedRef.current = onReconnected
  }, [onNotificationCreated, onReconnected])

  useEffect(() => {
    if (!enabled || !hasStoredSession()) return

    let cancelled = false
    let restartTimer: ReturnType<typeof setTimeout> | null = null

    const hubUrl = (import.meta.env.VITE_API_BASE_URL ?? '') + '/hubs/tournament'
    const connection = new HubConnectionBuilder()
      .withUrl(hubUrl, { accessTokenFactory: () => getAccessToken() ?? '' })
      .withAutomaticReconnect(RECONNECT_DELAYS)
      .configureLogging(LogLevel.Warning)
      .build()

    connection.on('NotificationCreated', (event: NotificationCreatedEvent) => {
      if (!cancelled) onCreatedRef.current?.(event)
    })

    const start = async () => {
      if (cancelled) return
      try {
        await connection.start()
        if (cancelled) {
          await connection.stop()
          return
        }
        setIsConnected(true)
      } catch (err) {
        if (cancelled) return
        console.error('Erro ao conectar às notificações da conta:', err)
        restartTimer = setTimeout(() => void start(), RESTART_AFTER_MS)
      }
    }

    connection.onreconnecting(() => {
      if (!cancelled) setIsConnected(false)
    })
    connection.onreconnected(() => {
      if (cancelled) return
      setIsConnected(true)
      onReconnectedRef.current?.()
    })
    // Fechou de vez (a reconexão automática desistiu, ou o JWT venceu e o servidor derrubou): tenta de novo mais tarde,
    // se ainda houver sessão guardada
    connection.onclose(() => {
      if (cancelled) return
      setIsConnected(false)
      if (hasStoredSession()) restartTimer = setTimeout(() => void start(), RESTART_AFTER_MS)
    })

    void start()

    return () => {
      cancelled = true
      if (restartTimer) clearTimeout(restartTimer)
      if (
        connection.state === HubConnectionState.Connected ||
        connection.state === HubConnectionState.Connecting ||
        connection.state === HubConnectionState.Reconnecting
      ) {
        void connection.stop()
      }
      setIsConnected(false)
    }
  }, [enabled])

  return { isConnected }
}
