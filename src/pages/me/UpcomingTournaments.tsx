import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarClock, ExternalLink, MapPin, MessageCircle, Navigation, X } from 'lucide-react'
import { toast } from 'sonner'
import * as chatApi from '../../api/chat.api'
import { CONVERSATIONS_QUERY_KEY } from '../../api/chat.api'
import * as joinRequestsApi from '../../api/joinRequests.api'
import { ME_PLAYER_QUERY_KEY } from '../../api/mePlayer.api'
import { Badge } from '../../components/ui/Badge'
import type { BadgeColor } from '../../components/ui/Badge'
import { MY_TOURNAMENTS_UPCOMING_HASH, myTournamentLivePath, publicTournamentPath } from '../../constants/routes'
import { cn } from '../../utils/cn'
import { errorMessage } from '../../utils/httpErrors'
import type { MyUpcomingTournament } from '../../types/joinRequest.types'
import { formatMoney, formatTournamentDay } from './myTournamentFormat'

function stateOf(t: MyUpcomingTournament): { label: string; color: BadgeColor } {
  if (t.registered) return { label: 'Inscrito', color: 'green' }
  switch (t.requestStatus) {
    case 'Approved':
      return { label: 'Vaga reservada', color: 'green' }
    case 'Waitlisted':
      return { label: t.waitlistPosition ? `${t.waitlistPosition}º da espera` : 'Lista de espera', color: 'yellow' }
    case 'Pending':
      return { label: 'Aguardando', color: 'blue' }
    default:
      return { label: 'Agendado', color: 'gray' }
  }
}

/**
 * "Próximos" (SPEC-20261108-1639): os torneios futuros da conta — pedido de vaga aberto (aguardando, reservado ou na
 * espera) e inscrições que ainda não começaram. Aprovado/inscrito vê o endereço completo e o "Como chegar" (link de mapa);
 * os outros só bairro e cidade (D6). Cancelar o pedido e Conversar com o organizador ficam aqui; a linha do inscrito abre
 * o torneio dele. No Início ("Como jogador") e em /meus-torneios.
 */
export function UpcomingTournaments({ items, limit, className }: { items: MyUpcomingTournament[]; limit?: number; className?: string }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const cancel = useMutation({
    mutationFn: (t: MyUpcomingTournament) => joinRequestsApi.cancel(t.requestId!),
    onSuccess: (_r, t) => {
      void queryClient.invalidateQueries({ queryKey: ME_PLAYER_QUERY_KEY })
      toast.success(t.requestStatus === 'Approved' ? 'Você desistiu da vaga.' : 'Pedido cancelado.')
    },
    onError: (err) => {
      toast.error(errorMessage(err) ?? 'Não foi possível cancelar.')
      void queryClient.invalidateQueries({ queryKey: ME_PLAYER_QUERY_KEY })
    },
  })
  const talk = useMutation({
    mutationFn: (t: MyUpcomingTournament) => chatApi.openTournamentRequestConversation(t.requestId!),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
      navigate(`/mensagens/${result.conversation.id}`)
    },
    onError: (err) => toast.error(errorMessage(err) ?? 'Não foi possível abrir a conversa.'),
  })

  if (items.length === 0) return null
  const shown = limit ? items.slice(0, limit) : items

  return (
    <div id={MY_TOURNAMENTS_UPCOMING_HASH} className={cn('rounded-xl border border-border-default bg-bg-card', className)} data-player-upcoming>
      <div className="flex items-center justify-between gap-2 px-4 pt-3">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
          <CalendarClock className="h-3.5 w-3.5 text-accent-blue" aria-hidden />
          Próximos
        </p>
        {limit && items.length > limit && <span className="text-xs text-text-secondary">+{items.length - limit}</span>}
      </div>
      <ul className="mt-1 divide-y divide-border-default">
        {shown.map((t) => {
          const state = stateOf(t)
          const approved = t.registered || t.requestStatus === 'Approved'
          const canCancel = !!t.requestId && !t.registered
          const busy = cancel.isPending && cancel.variables?.tournamentId === t.tournamentId
          return (
            <li key={t.tournamentId} className="px-4 py-3" data-upcoming={t.tournamentId} data-upcoming-state={t.registered ? 'registered' : (t.requestStatus ?? 'none').toLowerCase()}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  {t.registered ? (
                    <Link to={myTournamentLivePath(t.tournamentId)} className="block truncate text-sm font-semibold text-text-primary hover:underline" data-upcoming-name>
                      {t.name}
                    </Link>
                  ) : t.publicSlug ? (
                    <Link to={publicTournamentPath(t.publicSlug)} className="block truncate text-sm font-semibold text-text-primary hover:underline" data-upcoming-name>
                      {t.name}
                    </Link>
                  ) : (
                    <p className="truncate text-sm font-semibold text-text-primary" data-upcoming-name>
                      {t.name}
                    </p>
                  )}
                  <p className="text-xs text-text-secondary">
                    {t.homeGameLabel} · {formatTournamentDay(t.date)} · {formatMoney(t.buyInAmount)}
                  </p>
                  <p className="mt-1 flex items-start gap-1 text-xs text-text-secondary" data-upcoming-address={approved ? 'full' : 'summary'}>
                    <MapPin className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span className="min-w-0">
                      {approved && t.fullAddress
                        ? t.fullAddress
                        : (t.locationSummary ?? 'Endereço com o organizador')}
                      {!approved && t.requestStatus && !t.addressIsPublic && <span className="block text-text-muted">O endereço completo aparece quando a vaga for aprovada.</span>}
                    </span>
                  </p>
                </div>
                <Badge color={state.color}>{state.label}</Badge>
              </div>
              {(approved && t.mapUrl) || canCancel ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {approved && t.mapUrl && (
                    <a
                      href={t.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-accent-blue px-3 text-sm font-medium text-white hover:bg-accent-blue-hover"
                      data-upcoming-map
                    >
                      <Navigation className="h-4 w-4" aria-hidden />
                      Como chegar
                      <ExternalLink className="h-3.5 w-3.5 opacity-70" aria-hidden />
                    </a>
                  )}
                  {t.requestId && !t.registered && (
                    <button
                      type="button"
                      onClick={() => talk.mutate(t)}
                      disabled={talk.isPending}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border-input bg-bg-card px-3 text-sm font-medium text-text-primary hover:bg-bg-tertiary disabled:opacity-60"
                      data-upcoming-talk
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden />
                      Conversar
                    </button>
                  )}
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => cancel.mutate(t)}
                      disabled={busy}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-sm font-medium text-text-secondary hover:text-accent-red-deep disabled:opacity-60"
                      data-upcoming-cancel
                    >
                      <X className="h-4 w-4" aria-hidden />
                      {t.requestStatus === 'Approved' ? 'Desistir' : 'Cancelar pedido'}
                    </button>
                  )}
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
