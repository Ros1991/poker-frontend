import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Trophy, Edit, Link2, Flag, PiggyBank } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { rankingEditPath, tournamentDashboardPath } from '../../constants/routes'
import { TOURNAMENT_STATUS_LABELS } from '../../constants/statuses'
import { formatDay, formatMoney } from '../../utils/seasonFinal'
import type { TournamentStatus } from '../../types/tournament.types'
import { FINAL_TABLE_SIZE } from '../../constants/ranking'
import { PublicLinkModal } from './PublicLinkModal'
import * as rankingsApi from '../../api/rankings.api'
import * as homeGamesApi from '../../api/homeGames.api'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { AccessDeniedState } from '../../components/common/AccessDeniedState'
import { isForbiddenError } from '../../utils/httpErrors'
import { useAuth } from '../../hooks/useAuth'

function positionColor(position: number): string {
  if (position === 1) return 'text-accent-gold-deep'
  if (position === 2) return 'text-text-secondary'
  if (position === 3) return 'text-accent-orange-deep'
  return 'text-text-secondary'
}

function positionBg(position: number): string {
  if (position === 1) return 'bg-accent-gold-soft'
  if (position === 2) return 'bg-bg-tertiary'
  if (position === 3) return 'bg-accent-orange-soft'
  return ''
}

export function RankingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [publicLinkOpen, setPublicLinkOpen] = useState(false)

  const {
    data: ranking,
    isLoading: rankingLoading,
    error: rankingError,
  } = useQuery({
    queryKey: ['ranking', id],
    queryFn: () => rankingsApi.getById(id!),
    enabled: !!id,
  })

  const { data: homeGame } = useQuery({
    queryKey: ['homeGame', ranking?.homeGameId],
    queryFn: () => homeGamesApi.getById(ranking!.homeGameId),
    enabled: !!ranking?.homeGameId,
  })

  const { data: members } = useQuery({
    queryKey: ['homeGameMembers', ranking?.homeGameId],
    queryFn: () => homeGamesApi.getMembers(ranking!.homeGameId),
    enabled: !!ranking?.homeGameId,
  })

  const canManage =
    user?.role === 'Admin' ||
    homeGame?.ownerId === user?.id ||
    (members ?? []).some((m) => m.userId === user?.id && m.isAdmin)

  const {
    data: leaderboard,
    isLoading: leaderboardLoading,
  } = useQuery({
    queryKey: ['ranking-leaderboard', id],
    queryFn: () => rankingsApi.getLeaderboard(id!),
    enabled: !!id,
  })

  const isLoading = rankingLoading || leaderboardLoading

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" text="Carregando leaderboard..." />
      </div>
    )
  }

  // 403: o ranking é de um home game de que o usuário não é dono, membro nem Admin
  if (isForbiddenError(rankingError)) {
    return <AccessDeniedState />
  }

  if (!ranking) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-sm text-accent-red-deep">Ranking não encontrado.</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors mb-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-gold-soft">
            <Trophy className="h-5 w-5 text-accent-gold-deep" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-text-primary">
              {ranking.name}
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              {ranking.season && (
                <span className="text-sm text-text-secondary">
                  {ranking.season}
                </span>
              )}
              {/* Temporada encerrada pelo final (SPEC-20261210-1358, D6) */}
              {ranking.closedAt ? (
                <Badge color="gold">
                  <span data-ranking-closed-badge>Temporada encerrada</span>
                </Badge>
              ) : (
                <Badge color={ranking.isActive ? 'green' : 'gray'}>
                  {ranking.isActive ? 'Ativo' : 'Inativo'}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            {ranking.slug && (
              <Button
                variant="secondary"
                onClick={() => setPublicLinkOpen(true)}
                aria-label="Link público"
              >
                <Link2 className="h-4 w-4" />
                <span className="hidden sm:inline">Link público</span>
              </Button>
            )}
            {canManage && (
              <Button
                variant="secondary"
                onClick={() => navigate(rankingEditPath(ranking.id))}
                aria-label="Editar"
              >
                <Edit className="h-4 w-4" />
                <span className="hidden sm:inline">Editar</span>
              </Button>
            )}
          </div>
        </div>
        {ranking.description && (
          <p className="text-sm text-text-secondary mt-2">
            {ranking.description}
          </p>
        )}
        {/* Final da temporada (SPEC-20261210-1358): o final em destaque, o acumulado transferido e o encerramento */}
        {ranking.seasonFinal && (
          <div
            className="mt-3 flex flex-col gap-2 rounded-xl border border-accent-gold/40 bg-accent-gold-soft/40 p-4 sm:flex-row sm:items-center sm:justify-between"
            data-ranking-season-final
          >
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                <Flag className="h-4 w-4 shrink-0 text-accent-gold-deep" aria-hidden />
                {ranking.closedAt ? (
                  <span data-ranking-closed>
                    Temporada encerrada em {formatDay(ranking.closedAt)} — final: {ranking.seasonFinal.name}
                  </span>
                ) : (
                  <span>
                    Final da temporada: {ranking.seasonFinal.name} · {formatDay(ranking.seasonFinal.date)} ·{' '}
                    {TOURNAMENT_STATUS_LABELS[ranking.seasonFinal.status as TournamentStatus] ?? ranking.seasonFinal.status}
                  </span>
                )}
              </p>
              {ranking.seasonFinal.rankingPrizeTakenAt && (
                <p className="mt-1 flex items-center gap-2 text-sm text-text-secondary tabular-nums" data-ranking-prize-taken>
                  <PiggyBank className="h-4 w-4 shrink-0 text-accent-gold-deep" aria-hidden />
                  Acumulado transferido para o final: {formatMoney(ranking.seasonFinal.rankingPrizeTaken)} em{' '}
                  {formatDay(ranking.seasonFinal.rankingPrizeTakenAt)}
                  {ranking.seasonFinal.finalEligibility === 'TopN' && ranking.seasonFinal.finalTopN
                    ? ` · só o Top ${ranking.seasonFinal.finalTopN} joga`
                    : ''}
                </p>
              )}
            </div>
            <Link
              to={tournamentDashboardPath(ranking.seasonFinal.tournamentId)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-border-input bg-bg-card px-4 text-sm font-medium text-text-primary transition-colors hover:bg-bg-tertiary"
              data-ranking-season-final-link
            >
              Abrir o final
            </Link>
          </div>
        )}
        {/* Etapa finalizada depois do encerramento (revisão da 1358): acumulou sem destino — só reabrindo o final dá para trazer */}
        {ranking.accumulatedAfterClose != null && ranking.accumulatedAfterClose > 0 ? (
          <div className="mt-3 inline-flex items-start gap-2 rounded-lg bg-accent-gold-soft px-4 py-2">
            <span className="text-sm font-medium text-accent-gold-deep tabular-nums" data-ranking-accumulated-after-close>
              {formatMoney(ranking.accumulatedAfterClose)} acumulados depois do encerramento — reabra o final (desfazer a
              finalização) para trazê-los.
            </span>
          </div>
        ) : ranking.accumulatedPrize > 0 ? (
          <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-accent-green-soft px-4 py-2">
            <span className="text-sm font-medium text-accent-green-deep tabular-nums" data-ranking-accumulated>
              {ranking.seasonFinal ? 'Acúmulo novo (ainda não trazido para o final): ' : 'Premio acumulado: '}
              R$ {ranking.accumulatedPrize.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>
        ) : null}
      </div>

      {leaderboard && leaderboard.length > 0 && (
        <div className="flex items-center gap-2 mb-3 text-xs text-text-secondary">
          <span className="inline-block w-2 h-2 rounded-full bg-accent-gold-deep" />
          <span>Top {FINAL_TABLE_SIZE} — classificados para a Mesa Final</span>
        </div>
      )}

      {!leaderboard || leaderboard.length === 0 ? (
        <div className="space-y-4">
          <div className="flex flex-col items-center justify-center rounded-xl border border-border-default bg-bg-secondary py-16">
            <Trophy className="h-12 w-12 text-text-muted mb-4" />
            <h2 className="text-lg font-semibold text-text-primary mb-2">
              Nenhum torneio computado ainda
            </h2>
            <p className="text-sm text-text-secondary">
              Os resultados aparecerão aqui apos a conclusao dos torneios.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border-default bg-bg-secondary overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-default bg-bg-tertiary/50">
                  <th className="px-4 py-3 text-left font-medium text-text-secondary w-16">
                    #
                  </th>
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">
                    Jogador
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-text-secondary">
                    Pontos
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-text-secondary hidden sm:table-cell">
                    Torneios
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-text-secondary hidden md:table-cell">
                    Melhor Pos.
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-text-secondary hidden md:table-cell">
                    Media/Torneio
                  </th>
                  <th className="px-4 py-3 text-right font-medium text-text-secondary hidden md:table-cell">
                    Descartados
                  </th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry) => (
                  /* Abaixo da Mesa Final: fundo zebra e nome em text-secondary, sem opacidade (que derrubava o texto abaixo de AA) */
                  <tr
                    key={entry.person.id}
                    className={`border-b last:border-0 ${positionBg(entry.position)} ${
                      entry.position <= FINAL_TABLE_SIZE
                        ? 'border-border-default'
                        : 'border-border-default bg-bg-zebra'
                    } ${entry.position === FINAL_TABLE_SIZE ? 'border-b-2 border-b-accent-gold' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-base font-bold tabular-nums ${positionColor(entry.position)}`}
                        >
                          {entry.position}
                        </span>
                        {entry.position <= FINAL_TABLE_SIZE && (
                          <span className="inline-block w-2 h-2 rounded-full bg-accent-gold-deep" title="Mesa Final" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={entry.person.photoUrl}
                          name={entry.person.nickname ?? entry.person.fullName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <span
                            className={`font-medium block truncate ${
                              entry.position <= FINAL_TABLE_SIZE ? 'text-text-primary' : 'text-text-secondary'
                            }`}
                          >
                            {entry.person.nickname ?? entry.person.fullName}
                          </span>
                          <span className="text-[10px] text-text-secondary tabular-nums sm:hidden">
                            {entry.tournamentsPlayed} torneios · Melhor {entry.bestPosition}º · Media {entry.averagePoints.toFixed(1)}
                            {entry.discardedPoints > 0 && (
                              <> · <span className="text-accent-red-deep">Desc. -{entry.discardedPoints}</span></>
                            )}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-semibold text-text-primary tabular-nums">
                        {entry.totalPoints}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-text-secondary tabular-nums hidden sm:table-cell">
                      {entry.tournamentsPlayed}
                    </td>
                    <td className="px-4 py-3 text-right text-text-secondary tabular-nums hidden md:table-cell">
                      {entry.bestPosition}º
                    </td>
                    <td className="px-4 py-3 text-right text-text-secondary tabular-nums hidden md:table-cell">
                      {entry.averagePoints.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-right text-text-secondary tabular-nums hidden md:table-cell">
                      {entry.discardedPoints > 0 ? (
                        <span className="text-accent-red-deep">-{entry.discardedPoints}</span>
                      ) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {ranking.slug && (
        <PublicLinkModal
          isOpen={publicLinkOpen}
          onClose={() => setPublicLinkOpen(false)}
          slug={ranking.slug}
          rankingName={ranking.name}
        />
      )}
    </div>
  )
}
