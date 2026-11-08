import { Link } from 'react-router-dom'
import { CalendarClock, ChevronRight, Mail, Medal } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'
import { ROUTES, myRankingPath, myTournamentLivePath } from '../../constants/routes'
import { cn } from '../../utils/cn'
import type { MePlayerSummary, MyNextTournament, MyRankingPosition } from '../../types/mePlayer.types'
import { formatMoney, formatTournamentDay } from './myTournamentFormat'

/**
 * Os números de quem joga (SPEC-20261029-1726): torneios, vitórias, ITM e quanto está em aberto (só dos organizadores
 * com o controle de pagamentos). No Início e em /meus-torneios.
 */
export function PlayerStats({ summary, className }: { summary: MePlayerSummary; className?: string }) {
  const items = [
    { key: 'torneios', label: 'Torneios', value: String(summary.tournamentCount) },
    { key: 'vitorias', label: 'Vitórias', value: String(summary.wins) },
    { key: 'itm', label: 'Na premiação', value: String(summary.inTheMoney) },
    {
      key: 'aberto',
      label: 'Em aberto',
      value: formatMoney(summary.openBalance),
      tone: summary.openBalance > 0 ? 'text-accent-red-deep' : 'text-accent-green-deep',
    },
  ]
  return (
    <dl className={cn('grid grid-cols-2 gap-2 sm:grid-cols-4', className)} data-player-stats>
      {items.map((item) => (
        <div key={item.key} className="rounded-xl border border-border-default bg-bg-card px-3 py-2" data-player-stat={item.key}>
          <dt className="truncate text-[11px] font-semibold uppercase tracking-wider text-text-secondary">{item.label}</dt>
          <dd className={cn('mt-0.5 text-xl font-bold tabular-nums text-text-primary', item.tone)}>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Conta sem nenhuma inscrição vinculada: o organizador liga o jogador à conta cadastrando o e-mail dela (SPEC-20261029-1725).
 * "Clube", não "home game": no Mesa e no Clube a palavra "home game" não aparece (D18; a suíte do Início confere).
 */
export function PlayerEmailHint({
  email,
  className,
  onJoinByCode,
}: {
  email: string
  className?: string
  /** "Vincular-me a um clube" (SPEC-20261108-1632): abre o pedido do código do convite do torneio */
  onJoinByCode?: () => void
}) {
  return (
    <div
      className={cn('flex items-start gap-3 rounded-xl border border-dashed border-border-input bg-bg-secondary p-4', className)}
      data-player-hint
    >
      <Mail className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" aria-hidden />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-text-primary">Você joga em algum clube?</p>
        <p className="mt-0.5 text-sm text-text-secondary">
          Peça ao organizador para cadastrar seu e-mail{' '}
          <span className="break-all font-medium text-text-primary" data-player-hint-email>
            {email}
          </span>{' '}
          — ou, na mesa, leia o QR <strong>Convidar jogadores</strong> que ele mostra e toque em Sou eu. Assim os
          torneios em que você joga aparecem aqui, com rebuys, quanto deve e o relógio ao vivo.
        </p>
        {onJoinByCode && (
          <button
            type="button"
            onClick={onJoinByCode}
            className="mt-2 inline-flex min-h-[36px] items-center text-sm font-medium text-accent-blue hover:underline"
            data-player-hint-join
          >
            Tenho o código do convite
          </button>
        )}
      </div>
    </div>
  )
}

/**
 * Próximo torneio dos clubes onde a conta joga (SPEC-20261108-1633): data, hora, buy-in, estrutura e o bairro/cidade do
 * clube (nunca a rua). Inscrita → abre o torneio dela; senão só mostra (a inscrição é com o organizador). No Início e em
 * /meus-torneios.
 */
export function PlayerNextTournament({ next, className }: { next: MyNextTournament; className?: string }) {
  const details = [
    formatMoney(next.buyInAmount),
    next.structureName,
    next.locationSummary,
  ].filter((x): x is string => !!x)
  const body = (
    <>
      <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-text-secondary">Próximo torneio</span>
        <span className="mt-0.5 block truncate text-sm font-semibold text-text-primary" data-player-next-name>
          {next.name}
        </span>
        <span className="block text-xs text-text-secondary" data-player-next-when>
          {next.homeGameLabel} · {formatTournamentDay(next.date)}
        </span>
        {details.length > 0 && (
          <span className="mt-0.5 block text-xs text-text-secondary" data-player-next-details>
            {details.join(' · ')}
          </span>
        )}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <Badge color={next.registered ? 'green' : 'gray'}>{next.registered ? 'Inscrito' : 'Agendado'}</Badge>
        {next.registered && <ChevronRight className="h-4 w-4 text-text-secondary" aria-hidden />}
      </span>
    </>
  )
  const base = cn('flex items-start gap-3 rounded-xl border border-border-default bg-bg-card px-4 py-3', className)
  return next.registered ? (
    <Link to={myTournamentLivePath(next.tournamentId)} className={cn(base, 'transition-colors hover:bg-bg-tertiary')} data-player-next={next.tournamentId}>
      {body}
    </Link>
  ) : (
    <div className={base} data-player-next={next.tournamentId}>
      {body}
    </div>
  )
}

/**
 * Posição atual da conta em cada ranking de que participa (SPEC-20261108-1633), ao lado dos números da temporada. Cada
 * chip leva ao ranking em Meus rankings. Sem ranking, não aparece.
 */
export function PlayerRankingPositions({ rankings, className }: { rankings: MyRankingPosition[]; className?: string }) {
  if (rankings.length === 0) return null
  return (
    <div className={cn('rounded-xl border border-border-default bg-bg-card px-3 py-2', className)} data-player-rankings>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">Nos rankings</p>
        <Link to={ROUTES.MY_RANKINGS} className="text-xs font-medium text-accent-blue hover:underline" data-player-rankings-all>
          Ver classificação
        </Link>
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-2">
        {rankings.map((r) => (
          <li key={r.rankingId}>
            <Link
              to={myRankingPath(r.rankingId)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border-input bg-bg-secondary px-2.5 py-1 text-sm transition-colors hover:bg-bg-tertiary"
              data-player-ranking={r.rankingId}
              data-player-ranking-position={r.position ?? ''}
            >
              <Medal className={cn('h-4 w-4', r.position === 1 ? 'text-accent-gold-deep' : 'text-text-secondary')} aria-hidden />
              <span className="font-bold tabular-nums text-text-primary">{r.position != null ? `${r.position}º` : '—'}</span>
              <span className="text-text-secondary">
                de {r.playerCount} · {r.name}
                {r.season ? ` ${r.season}` : ''}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
