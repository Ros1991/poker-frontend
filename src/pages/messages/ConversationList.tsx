import { Link } from 'react-router-dom'
import type { UseQueryResult } from '@tanstack/react-query'
import { Loader2, MessageCircle, Trophy } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { ROUTES, conversationPath } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { cn } from '../../utils/cn'
import type { Conversation } from '../../types/chat.types'
import { formatListTime, lastMessagePreview } from './chatFormat'

interface ConversationListProps {
  query: UseQueryResult<Conversation[]>
  activeId: string | null
}

/**
 * Lista de conversas (SPEC-20261108-1638): foto, apelido, @handle, a última mensagem ("Você: …" quando foi minha), a hora
 * e as não lidas. No computador a conversa aberta fica marcada; no celular cada item abre a tela cheia.
 */
export function ConversationList({ query, activeId }: ConversationListProps) {
  const { user } = useAuth()

  if (query.isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-text-muted" aria-label="Carregando" />
      </div>
    )
  }
  if (query.isError && !query.data) {
    return (
      <div className="rounded-xl border border-border-default bg-bg-secondary p-6 text-center">
        <p className="text-text-secondary">Não foi possível carregar as suas conversas.</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => void query.refetch()}>
          Tentar de novo
        </Button>
      </div>
    )
  }
  const conversations = query.data ?? []
  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-border-input bg-bg-secondary px-6 py-10 text-center" data-conversations-empty>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bg-tertiary text-text-secondary" aria-hidden>
          <MessageCircle className="h-6 w-6" />
        </span>
        <p className="mt-3 text-sm font-medium text-text-primary">Nenhuma conversa ainda</p>
        <p className="mt-1 max-w-md text-sm text-text-secondary">
          Abra o perfil de um amigo (ou a sua lista de amigos) e toque em Enviar mensagem. As conversas aparecem aqui.
        </p>
        <Link
          to={ROUTES.FRIENDS}
          className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-border-input bg-bg-card px-3 text-sm font-medium text-text-primary hover:bg-bg-tertiary"
        >
          Ver meus amigos
        </Link>
      </div>
    )
  }

  return (
    <ul className="flex flex-col divide-y divide-border-default" data-conversations-list>
      {conversations.map((c) => {
        const preview = lastMessagePreview(c.lastMessage, user?.id)
        const active = c.id === activeId
        const unread = c.unreadCount > 0
        return (
          <li key={c.id} data-conversation={c.id} data-conversation-unread={c.unreadCount}>
            <Link
              to={conversationPath(c.id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-[64px] w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-blue',
                active && 'bg-accent-blue-soft',
              )}
            >
              <Avatar src={c.other.photoUrl} name={c.other.displayName} size="md" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn('truncate text-sm text-text-primary', unread ? 'font-bold' : 'font-semibold')}>
                    {c.other.displayName}
                  </span>
                  {c.lastMessageAt && (
                    <time
                      dateTime={c.lastMessageAt}
                      className={cn('shrink-0 text-xs', unread ? 'font-semibold text-accent-blue' : 'text-text-secondary')}
                    >
                      {formatListTime(c.lastMessageAt)}
                    </time>
                  )}
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'truncate text-sm',
                      preview.deleted ? 'italic text-text-secondary' : unread ? 'font-medium text-text-primary' : 'text-text-secondary',
                    )}
                    data-conversation-preview
                  >
                    {preview.mine && !preview.deleted ? 'Você: ' : ''}
                    {preview.text}
                  </span>
                  {unread && (
                    <span
                      className="inline-flex h-5 min-w-[1.25rem] shrink-0 items-center justify-center rounded-full bg-accent-blue px-1.5 text-xs font-bold leading-none text-white"
                      aria-label={`${c.unreadCount} não ${c.unreadCount === 1 ? 'lida' : 'lidas'}`}
                      data-conversation-badge
                    >
                      {c.unreadCount > 99 ? '99+' : c.unreadCount}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 flex items-center gap-2 text-xs text-text-secondary">
                  <span className="truncate">@{c.other.handle}</span>
                  {c.type === 'TournamentRequest' && (
                    <span className="inline-flex min-w-0 items-center gap-1 truncate text-accent-gold-deep">
                      <Trophy className="h-3 w-3 shrink-0" aria-hidden />
                      <span className="truncate">{c.tournamentName ?? 'Pedido de vaga'}</span>
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
