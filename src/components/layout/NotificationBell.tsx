import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, BellOff, CheckCheck, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import * as notificationsApi from '../../api/notifications.api'
import { NOTIFICATIONS_QUERY_KEY } from '../../api/notifications.api'
import { useAccountSocket } from '../../hooks/useAccountSocket'
import { cn } from '../../utils/cn'
import { groupByDay } from './notificationGroups'
import type {
  AccountNotification,
  NotificationCreatedEvent,
  NotificationList,
} from '../../types/notification.types'

/** Quantas o painel mostra (as mesmas 20 que a API devolve) */
const LIST_SIZE = 20

const TIME_FORMAT = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

function prependToList(old: NotificationList | undefined, event: NotificationCreatedEvent): NotificationList {
  const { unreadCount, ...item } = event
  const items = [item, ...(old?.items ?? []).filter((n) => n.id !== item.id)].slice(0, LIST_SIZE)
  return { items, unreadCount }
}

function markItemsRead(list: NotificationList, predicate: (n: AccountNotification) => boolean): NotificationList {
  const readAt = new Date().toISOString()
  const items = list.items.map((n) => (!n.readAt && predicate(n) ? { ...n, readAt } : n))
  return { items, unreadCount: items.filter((n) => !n.readAt).length }
}

/**
 * Sino do cabeçalho (SPEC-20261108-1635): badge com as não lidas (99+), painel com as 20 últimas agrupadas por dia,
 * marcar como lida ao tocar (e abrir o link), "Marcar todas como lidas". Uma conexão da conta com o hub traz as novas
 * em tempo real (grupo `user_{id}`). No celular o painel ocupa a largura da tela, logo abaixo do cabeçalho.
 */
export function NotificationBell({ className }: { className?: string }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  const list = useQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: notificationsApi.getNotifications,
    staleTime: 30_000,
  })

  // Tempo real: a nova entra no topo da lista em cache e o badge usa a contagem que veio no evento
  const onCreated = useCallback(
    (event: NotificationCreatedEvent) => {
      queryClient.setQueryData<NotificationList>(NOTIFICATIONS_QUERY_KEY, (old) => prependToList(old, event))
    },
    [queryClient],
  )
  const onReconnected = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY })
  }, [queryClient])
  useAccountSocket({ onNotificationCreated: onCreated, onReconnected })

  const markRead = useMutation({
    mutationFn: notificationsApi.markNotificationRead,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_QUERY_KEY })
      const previous = queryClient.getQueryData<NotificationList>(NOTIFICATIONS_QUERY_KEY)
      if (previous) {
        queryClient.setQueryData<NotificationList>(NOTIFICATIONS_QUERY_KEY, markItemsRead(previous, (n) => n.id === id))
      }
      return { previous }
    },
    onError: (_error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(NOTIFICATIONS_QUERY_KEY, context.previous)
    },
    onSuccess: (result) => {
      queryClient.setQueryData<NotificationList>(NOTIFICATIONS_QUERY_KEY, (old) =>
        old ? { ...old, unreadCount: result.unreadCount } : old,
      )
    },
  })

  const markAll = useMutation({
    mutationFn: notificationsApi.markAllNotificationsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_QUERY_KEY })
      const previous = queryClient.getQueryData<NotificationList>(NOTIFICATIONS_QUERY_KEY)
      if (previous) queryClient.setQueryData<NotificationList>(NOTIFICATIONS_QUERY_KEY, markItemsRead(previous, () => true))
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(NOTIFICATIONS_QUERY_KEY, context.previous)
      toast.error('Não foi possível marcar as notificações como lidas. Tente de novo.')
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY })
    },
  })

  // Fecha ao tocar fora, no Esc e ao trocar de tela (como o seletor de home game)
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }

  const unread = list.data?.unreadCount ?? 0
  const badge = unread > 99 ? '99+' : String(unread)
  const items = list.data?.items ?? []
  const groups = groupByDay(items)
  const buttonLabel =
    unread > 0 ? `Notificações: ${unread} não ${unread === 1 ? 'lida' : 'lidas'}` : 'Notificações'

  function openItem(notification: AccountNotification) {
    if (!notification.readAt) markRead.mutate(notification.id)
    setOpen(false)
    if (notification.link) navigate(notification.link)
  }

  return (
    <div ref={box} className={cn('relative', className)} data-notification-bell>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="notificacoes-painel"
        aria-label={buttonLabel}
        title="Notificações"
        className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue"
      >
        <Bell className="h-5 w-5" aria-hidden />
        {unread > 0 && (
          <span
            aria-hidden="true"
            data-notification-badge
            className="absolute right-1 top-1 inline-flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-accent-red-deep px-1 text-[0.65rem] font-bold leading-none text-white"
          >
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div
          id="notificacoes-painel"
          role="dialog"
          aria-label="Notificações"
          className="fixed inset-x-2 top-[4.25rem] z-50 flex max-h-[min(70dvh,32rem)] flex-col overflow-hidden rounded-xl border border-border-default bg-bg-card shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border-default px-4 py-2.5">
            <h2 className="text-sm font-bold text-text-primary">Notificações</h2>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => markAll.mutate()}
                disabled={markAll.isPending}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-accent-blue hover:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue disabled:opacity-60"
              >
                <CheckCheck className="h-4 w-4" aria-hidden />
                Marcar todas como lidas
              </button>
            )}
          </div>

          <div className="overflow-y-auto overscroll-contain">
            {list.isLoading && (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-text-secondary" aria-label="Carregando" />
              </div>
            )}

            {list.isError && !list.data && (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-text-primary">Não foi possível carregar as notificações.</p>
                <button
                  type="button"
                  onClick={() => void list.refetch()}
                  className="mt-3 inline-flex min-h-[36px] items-center rounded-lg border border-border-input bg-bg-card px-3 text-sm font-medium text-text-primary hover:bg-bg-tertiary"
                >
                  Tentar de novo
                </button>
              </div>
            )}

            {list.data && items.length === 0 && (
              <div className="flex flex-col items-center px-6 py-10 text-center" data-notifications-empty>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bg-tertiary text-text-secondary" aria-hidden>
                  <BellOff className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-medium text-text-primary">Nada por aqui ainda</p>
                <p className="mt-1 text-sm text-text-secondary">
                  Quando um torneio seu começar, sair o resultado ou alguém pedir algo, avisamos aqui.
                </p>
              </div>
            )}

            {groups.map((group) => (
              <section key={group.key} aria-labelledby={`notificacoes-dia-${group.key}`}>
                <h3
                  id={`notificacoes-dia-${group.key}`}
                  className="sticky top-0 bg-bg-card px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-text-secondary"
                >
                  {group.label}
                </h3>
                <ul role="list" className="divide-y divide-border-default">
                  {group.items.map((notification) => {
                    const unreadItem = !notification.readAt
                    return (
                      <li key={notification.id}>
                        <button
                          type="button"
                          onClick={() => openItem(notification)}
                          data-notification-item
                          data-unread={unreadItem ? 'true' : 'false'}
                          aria-label={`${notification.title}. ${notification.body}${unreadItem ? '. Não lida' : ''}`}
                          className={cn(
                            'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-blue',
                            unreadItem && 'bg-accent-blue-soft',
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', unreadItem ? 'bg-accent-blue' : 'bg-transparent')}
                          />
                          <span className="min-w-0 flex-1">
                            <span className={cn('block text-sm text-text-primary', unreadItem && 'font-semibold')}>
                              {notification.title}
                            </span>
                            <span className="mt-0.5 block text-sm text-text-secondary">{notification.body}</span>
                            <time dateTime={notification.createdAt} className="mt-1 block text-xs text-text-secondary">
                              {TIME_FORMAT.format(new Date(notification.createdAt))}
                            </time>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
