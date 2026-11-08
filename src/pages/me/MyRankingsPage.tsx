import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, ExternalLink, Loader2, Medal, Trophy } from 'lucide-react'
import * as mePlayerApi from '../../api/mePlayer.api'
import { MY_RANKINGS_QUERY_KEY } from '../../api/mePlayer.api'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ROUTES, publicRankingPath } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { useMePlayer } from '../../hooks/useMePlayer'
import type { MyRanking } from '../../types/mePlayer.types'
import type { PublicRankingPlayer } from '../../types/publicRanking.types'
import { cn } from '../../utils/cn'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import {
  buildPlayerRows,
  formatPoints,
  formatShortDate,
  plural,
  pointsRule,
  positionTone,
  scoringRule,
  stageStatus,
} from '../public-ranking/publicRanking.utils'
import type { PlayerStageRow, StageStatus } from '../public-ranking/publicRanking.utils'
import { PlayerEmailHint } from './PlayerSummaryParts'

/** Classificação longa: mostra o topo e a vizinhança da conta; "Ver todos" abre o resto */
const SHORT_TOP = 10
const AROUND_ME = 2

/**
 * /meus-rankings (SPEC-20261108-1633): cada ranking dos clubes em que a conta tem inscrição vinculada em algum torneio,
 * com a classificação completa (apelido, foto e pontos de todo mundo — o mesmo cálculo e o mesmo DTO da página pública
 * /r/:slug e do ranking do organizador), a linha da conta em destaque, os pontos dela por etapa (contou, descartado,
 * falta) e os descartes. Conta sem inscrição vinculada não vê ranking nenhum (a API devolve a lista vazia).
 */
export function MyRankingsPage() {
  const { user } = useAuth()
  const { hash } = useLocation()
  const summary = useMePlayer()
  const query = useQuery({
    queryKey: [...MY_RANKINGS_QUERY_KEY, user?.id ?? 'anon'],
    queryFn: mePlayerApi.getMyRankings,
    enabled: !!user?.id,
    refetchOnMount: 'always',
  })

  // Chegou por um chip do Início/Meus torneios (#ranking-<id>): rola até o ranking
  useEffect(() => {
    if (!query.data || !hash) return
    const el = document.getElementById(hash.slice(1))
    el?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [query.data, hash])

  const rankings = query.data ?? []

  return (
    <div className="mx-auto max-w-4xl space-y-6" data-my-rankings>
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Meus rankings</h1>
        <p className="mt-1 text-sm text-text-secondary">
          A classificação de cada ranking em que você joga, com a sua posição em destaque e os seus pontos etapa por etapa.
        </p>
      </div>

      {query.isLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-text-muted" />
        </div>
      )}

      {query.isError && !query.isLoading && (
        <div className="rounded-xl border border-border-default bg-bg-secondary p-6 text-center">
          <p className="text-text-secondary">Não foi possível carregar os seus rankings.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => query.refetch()}>
            Tentar de novo
          </Button>
        </div>
      )}

      {query.data && rankings.length === 0 && (
        <>
          <div
            className="rounded-xl border border-border-default bg-bg-secondary px-6 py-10 text-center"
            data-my-rankings-empty
          >
            <Medal className="mx-auto mb-3 h-10 w-10 text-text-muted" aria-hidden />
            <p className="font-semibold text-text-primary">Você ainda não participa de nenhum ranking.</p>
            <p className="mt-1 text-sm text-text-secondary">
              Quando um clube onde você joga puser um torneio seu num ranking, a classificação aparece aqui.
            </p>
            <Link to={ROUTES.MY_TOURNAMENTS} className="mt-3 inline-flex min-h-[40px] items-center text-sm font-medium text-accent-blue hover:underline">
              Meus torneios
            </Link>
          </div>
          {summary.data && summary.data.tournamentCount === 0 && <PlayerEmailHint email={summary.data.email} />}
        </>
      )}

      {rankings.map((r) => (
        <RankingCard key={r.rankingId} ranking={r} highlighted={hash === `#ranking-${r.rankingId}`} />
      ))}
    </div>
  )
}

// ------------------------------------------------------------------ um ranking

function RankingCard({ ranking, highlighted }: { ranking: MyRanking; highlighted: boolean }) {
  const [showAll, setShowAll] = useState(false)
  const [showStages, setShowStages] = useState(highlighted)
  const mine = new Set(ranking.myPersonIds)
  const myRows = ranking.leaderboard.filter((p) => mine.has(p.personId))
  const myBest = myRows[0] ?? null
  const total = ranking.leaderboard.length
  const long = total > SHORT_TOP + AROUND_ME * 2 + 1
  const visible = showAll || !long ? ranking.leaderboard : shortList(ranking.leaderboard, mine)
  const stageRows = myBest ? buildPlayerRows(ranking, myBest, 'points') : []
  const discarded = myRows.reduce((sum, p) => sum + p.discardedPoints, 0)

  return (
    <section
      id={`ranking-${ranking.rankingId}`}
      className={cn(
        'scroll-mt-20 space-y-4 rounded-2xl border bg-bg-secondary p-4',
        highlighted ? 'border-accent-blue/50' : 'border-border-default',
      )}
      data-my-ranking={ranking.rankingId}
      aria-labelledby={`ranking-title-${ranking.rankingId}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`ranking-title-${ranking.rankingId}`} className="text-lg font-semibold text-text-primary" data-my-ranking-name>
            {ranking.name}
            {ranking.season && <span className="font-normal text-text-secondary"> · {ranking.season}</span>}
          </h2>
          <p className="mt-0.5 text-sm text-text-secondary">
            {ranking.homeGameLabel} · {plural(ranking.totalStages, 'etapa finalizada', 'etapas finalizadas')}
            {ranking.discardCount > 0 && ` · descarta ${plural(ranking.discardCount, 'pior resultado', 'piores resultados')}`}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1" data-my-ranking-me-position={myBest?.position ?? ''}>
          {myBest ? (
            <>
              <Badge color={myBest.position === 1 ? 'gold' : myBest.position <= 3 ? 'orange' : 'blue'}>
                Você: {myBest.position}º de {total}
              </Badge>
              <span className="text-xs tabular-nums text-text-secondary">
                {formatPoints(myBest.totalPoints)} pts
                {discarded > 0 && ` · ${formatPoints(discarded)} descartados`}
              </span>
            </>
          ) : (
            <Badge color="gray">Sem etapa pontuada</Badge>
          )}
        </div>
      </div>

      {total === 0 ? (
        <div className="rounded-xl border border-border-default bg-bg-card px-6 py-8 text-center">
          <Trophy className="mx-auto mb-2 h-8 w-8 text-text-muted" aria-hidden />
          <p className="font-semibold text-text-primary">Nenhuma etapa finalizada ainda</p>
          <p className="mt-1 text-sm text-text-secondary">A classificação aparece quando o primeiro torneio terminar.</p>
        </div>
      ) : (
        <ol aria-label={`Classificação de ${ranking.name}`} className="flex flex-col gap-0.5 rounded-2xl border border-border-default bg-bg-card p-1.5" data-my-ranking-board>
          {visible.map((item, i) =>
            item === 'gap' ? (
              <li key={`gap-${i}`} aria-hidden className="py-1 text-center text-xs text-text-secondary">
                ···
              </li>
            ) : (
              <li key={item.personId}>
                <PlayerRow player={item} isMe={mine.has(item.personId)} />
              </li>
            ),
          )}
        </ol>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {long && (
          <Button variant="secondary" size="sm" onClick={() => setShowAll((v) => !v)} data-my-ranking-toggle-all>
            {showAll ? <ChevronUp className="h-4 w-4" aria-hidden /> : <ChevronDown className="h-4 w-4" aria-hidden />}
            {showAll ? 'Ver menos' : `Ver todos (${total})`}
          </Button>
        )}
        {myBest && (
          <Button variant="secondary" size="sm" onClick={() => setShowStages((v) => !v)} data-my-ranking-toggle-stages aria-expanded={showStages}>
            {showStages ? <ChevronUp className="h-4 w-4" aria-hidden /> : <ChevronDown className="h-4 w-4" aria-hidden />}
            Meus pontos por etapa
          </Button>
        )}
        {ranking.slug && (
          <a
            href={publicRankingPath(ranking.slug)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-accent-blue hover:underline"
            data-my-ranking-public
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            Página pública
          </a>
        )}
      </div>

      {showStages && myBest && (
        <div className="rounded-2xl border border-border-default bg-bg-card p-2" data-my-ranking-stages>
          <p className="px-2.5 pb-1 pt-1.5 text-xs text-text-secondary">
            {pointsRule(ranking)} {scoringRule(ranking)}
            {ranking.discardCount > 0 &&
              ` Contam ${plural(ranking.countedSlots, 'resultado', 'resultados')}; os descartados aparecem riscados.`}
          </p>
          <div className="divide-y divide-border-default">
            {stageRows.map((row) => (
              <StageRow key={row.key} row={row} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

/** Topo + vizinhança da conta, com "···" nos saltos (a conta sempre aparece) */
function shortList(board: PublicRankingPlayer[], mine: Set<string>): (PublicRankingPlayer | 'gap')[] {
  const keep = new Set<number>()
  board.forEach((p, i) => {
    if (i < SHORT_TOP) keep.add(i)
    if (mine.has(p.personId)) for (let k = i - AROUND_ME; k <= i + AROUND_ME; k++) keep.add(k)
  })
  const out: (PublicRankingPlayer | 'gap')[] = []
  let last = -1
  board.forEach((p, i) => {
    if (!keep.has(i)) return
    if (last >= 0 && i > last + 1) out.push('gap')
    out.push(p)
    last = i
  })
  if (last < board.length - 1) out.push('gap')
  return out
}

function PlayerRow({ player, isMe }: { player: PublicRankingPlayer; isMe: boolean }) {
  const tone = positionTone(player.position)
  return (
    <div
      className={cn(
        'flex min-h-14 items-center gap-3 rounded-xl border px-2.5 py-2',
        isMe ? 'border-accent-blue bg-accent-blue-soft' : tone.row || 'border-transparent',
      )}
      data-my-ranking-row={player.personId}
      data-my-ranking-me={isMe ? '1' : undefined}
    >
      <span className={cn('w-7 shrink-0 text-center text-lg font-bold tabular-nums', isMe ? 'text-accent-blue' : tone.text)}>
        {player.position}
      </span>
      <Avatar src={resolveMediaUrl(player.photoUrl)} name={player.displayName} size="md" />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold text-text-primary">{player.displayName}</span>
          {isMe && <Badge color="blue">Você</Badge>}
        </span>
        <span className="block text-xs tabular-nums text-text-secondary">
          {plural(player.tournamentsPlayed, 'etapa', 'etapas')}
          {player.bestPosition != null && ` · melhor ${player.bestPosition}º`}
          {player.discardedPoints > 0 && ` · ${formatPoints(player.discardedPoints)} descartados`}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-lg font-bold leading-none tabular-nums text-text-primary">{formatPoints(player.totalPoints)}</span>
        <span className="mt-1 block text-[11px] uppercase tracking-wider text-text-secondary">pts</span>
      </span>
    </div>
  )
}

// Chip da etapa, como na página pública do jogador: contou = verde, descartada = neutra, falta = vermelho tracejado
const STATUS_PILL: Record<StageStatus, { label: string; className: string }> = {
  counted: { label: 'Contou', className: 'bg-accent-green-soft text-accent-green-deep' },
  discarded: { label: 'Descartado', className: 'bg-bg-tertiary text-text-secondary' },
  absent: { label: 'Falta', className: 'border border-dashed border-accent-red/40 text-accent-red-deep' },
}

function StageRow({ row }: { row: PlayerStageRow }) {
  const { stage, result } = row
  const status = stageStatus(row)
  const pill = STATUS_PILL[status]
  const podiumText = result && result.position <= 3 ? positionTone(result.position).text : 'text-text-secondary'
  return (
    <div className="flex min-h-14 items-center gap-3 px-2.5 py-2" data-my-ranking-stage={status}>
      <span className="w-10 shrink-0 text-xs font-medium tabular-nums text-text-secondary">{formatShortDate(stage.date)}</span>
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate text-sm font-medium', result ? 'text-text-primary' : 'text-text-secondary')}>{stage.name}</span>
        <span className={cn('block text-xs tabular-nums', result ? podiumText : 'text-text-secondary')}>
          {result ? `${result.position}º de ${stage.playerCount}` : 'Não jogou'}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span
          className={cn(
            'text-base font-bold leading-none tabular-nums',
            status === 'counted' && 'text-text-primary',
            status === 'discarded' && 'text-text-muted line-through decoration-text-secondary decoration-2',
            status === 'absent' && 'text-text-secondary',
          )}
        >
          {result ? formatPoints(result.points) : '0'}
        </span>
        <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium leading-tight', pill.className)}>{pill.label}</span>
      </span>
    </div>
  )
}
