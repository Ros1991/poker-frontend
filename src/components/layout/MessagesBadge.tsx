import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { ROUTES } from '../../constants/routes'
import { useUnreadConversations } from '../../hooks/useChatSocket'
import { cn } from '../../utils/cn'

const TITLE_PREFIX = /^\(\d+\) /

/**
 * Envelope do cabeçalho (SPEC-20261108-1638), ao lado do sino: leva a /mensagens e mostra quantas conversas têm mensagem
 * não lida (99+). Também põe o prefixo "(N) " no título da aba enquanto houver não lida — e tira quando zera ou ao sair.
 */
export function MessagesBadge({ className }: { className?: string }) {
  const unread = useUnreadConversations()
  const { pathname } = useLocation()
  const active = pathname === ROUTES.MESSAGES || pathname.startsWith(ROUTES.MESSAGES + '/')
  const badge = unread > 99 ? '99+' : String(unread)
  const label = unread > 0 ? `Mensagens: ${unread} ${unread === 1 ? 'conversa não lida' : 'conversas não lidas'}` : 'Mensagens'

  useEffect(() => {
    const base = document.title.replace(TITLE_PREFIX, '')
    document.title = unread > 0 ? `(${unread}) ${base}` : base
    return () => {
      document.title = document.title.replace(TITLE_PREFIX, '')
    }
  }, [unread, pathname])

  return (
    <Link
      to={ROUTES.MESSAGES}
      aria-label={label}
      title="Mensagens"
      aria-current={active ? 'page' : undefined}
      data-messages-badge
      data-messages-unread={unread}
      className={cn(
        'relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition-colors hover:bg-bg-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue',
        active ? 'text-accent-blue' : 'text-text-secondary',
        className,
      )}
    >
      <Mail className="h-5 w-5" aria-hidden />
      {unread > 0 && (
        <span
          aria-hidden="true"
          data-messages-badge-count
          className="absolute right-1 top-1 inline-flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-accent-red-deep px-1 text-[0.65rem] font-bold leading-none text-white"
        >
          {badge}
        </span>
      )}
    </Link>
  )
}
