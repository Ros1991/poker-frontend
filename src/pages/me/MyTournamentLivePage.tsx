import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ArrowRightLeft,
  CalendarClock,
  Copy,
  History,
  Hourglass,
  Loader2,
  Medal,
  MessageCircle,
  Radio,
  Skull,
  Trophy,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import * as mePlayerApi from '../../api/mePlayer.api'
import { ResultCard } from '../../components/me/ResultCard'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { CompactClock, CompactClockTile } from '../../components/tv/CompactClock'
import { SoundToggle } from '../../components/tv/SoundToggle'
import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { useBlindTimer } from '../../hooks/useBlindTimer'
import { useLevelChangeSound } from '../../hooks/useLevelChangeSound'
import { useWebSocket } from '../../hooks/useWebSocket'
import { cn } from '../../utils/cn'
import { copyToClipboard } from '../../utils/clipboard'
import { DUE_TONE_CLASS, addonCountLabel, dueStatus, rebuyCountLabel } from '../../utils/entryStatusLine'
import { errorStatus } from '../../utils/httpErrors'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { buildPixPayload, normalizePixKey, PIX_KEY_TYPE_LABELS } from '../../utils/pix'
import { formatDuration, secondsToBreak } from '../../utils/timerDisplay'
import { compositionLine, isSatellite, isSeasonFinal, satelliteBadge, SEASON_FINAL_BADGE } from '../../utils/seasonFinal'
import type { BadgeColor } from '../../components/ui/Badge'
import type { TimerState } from '../../types/blind.types'
import type { MyHistoryItem, MyTournamentLive } from '../../types/mePlayer.types'
import {
  formatMoney,
  formatPoints,
  formatTournamentDay,
  isLiveStatus,
  isStillPlaying,
  playerTournamentStatus,
} from './myTournamentFormat'

/** Torneio acontecendo sem o hub: a ficha e o relógio voltam do servidor a cada 5 s (o relógio anda sozinho entre uma e outra) */
const LIVE_REFRESH_MS = 5_000
/** Com o hub ligado, a consulta vira reserva (pagamentos e o que não chega por evento) */
const LIVE_HUB_REFRESH_MS = 15_000
/** Agendado: confere de minuto em minuto se começou */
const SCHEDULED_REFRESH_MS = 60_000

/**
 * /meus-torneios/:id (SPEC-20261029-1726): o torneio para quem joga — o relógio compacto do telão no celular
 * (SPEC-20261029-1721) com "Jogando X / Y" e a premiação total (com Prizes no plano do organizador) e a MINHA ficha:
 * mesa e lugar (com Tables), rebuys, add-ons, bounty (torneio com bounty), devido/pago/saldo com o PIX do torneio como
 * atalho (com Payments) e a posição quando sai. Nada dos outros jogadores além do que é público no clube.
 *
 * SPEC-20261108-1633 (terminal do jogador, D2/D3): o hub do torneio em tempo real (o `JoinTournament` aceita a conta
 * inscrita) — relógio, troca de nível, mesas e inscrições chegam na hora; a consulta periódica fica de reserva (15 s com o
 * hub, 5 s sem). Som (e vibração) na troca de nível com o mesmo botão dos telões; timebanks restantes e "você está no
 * tempo"; a mesa dele com os lugares (apelido/foto dos demais, lugar livre) e o aviso ao ser movido; a bolha (quantos
 * faltam para a premiação e quanto paga cada posição); "Chamar o organizador" pelo WhatsApp; os lançamentos com a hora;
 * no torneio terminado, pontos/posição no ranking, eliminações e o cartão de resultado para compartilhar.
 */
export function MyTournamentLivePage() {
  const { id = '' } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const queryKey = ['me', 'tournament', id]
  const historyKey = ['me', 'tournament', id, 'history']

  const { formattedTime, timerState, syncFromServer, progressPercentage } = useBlindTimer(() => {
    void queryClient.invalidateQueries({ queryKey })
  })
  // O relógio só aparece depois da primeira sincronização desta tela (como no telão no celular)
  const [synced, setSynced] = useState(false)
  // Aviso "você foi movido": comparado na própria consulta (mesa/lugar da resposta anterior × a nova)
  const [movedNotice, setMovedNotice] = useState<string | null>(null)
  const connectedRef = useRef(false)

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const previous = queryClient.getQueryData<MyTournamentLive>(queryKey)
      const live = await mePlayerApi.getMyTournament(id)
      if (live.timer) {
        syncFromServer(live.timer as unknown as TimerState)
        setSynced(true)
      }
      const moved = movedMessage(previous, live)
      if (moved) {
        setMovedNotice(moved)
        toast.info(moved, { duration: 12_000 })
      }
      return live
    },
    enabled: !!id,
    refetchOnMount: 'always',
    refetchInterval: (q) => {
      const status = q.state.data?.status
      if (!status) return false
      if (isLiveStatus(status)) return connectedRef.current ? LIVE_HUB_REFRESH_MS : LIVE_REFRESH_MS
      return status === 'Draft' ? SCHEDULED_REFRESH_MS : false
    },
    retry: (count, error) => errorStatus(error) !== 404 && count < 2,
  })

  const status = query.data?.status
  const finished = status === 'Finished'

  // Tempo real (D2): o grupo do torneio em leitura. Relógio e troca de nível sincronizam o cronômetro; mudança de
  // inscrição, mesa ou status recarrega a ficha na hora.
  const refetchLive = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey })
    void queryClient.invalidateQueries({ queryKey: historyKey })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient, id])
  const { isConnected } = useWebSocket({
    tournamentId: id,
    enabled: !!id && !!status && !finished,
    onTimerUpdate: (state) => {
      syncFromServer(state as TimerState)
      setSynced(true)
    },
    onEntryUpdate: refetchLive,
    onTournamentUpdate: refetchLive,
    onEliminationUpdate: refetchLive,
    onTablesUpdate: refetchLive,
    // Níveis regravados no painel ou no terminal (SPEC-20261202-1956): a ficha traz os níveis (o "Próximo intervalo")
    onBlindLevelsUpdated: refetchLive,
  })
  useEffect(() => {
    connectedRef.current = isConnected
  }, [isConnected])

  // Som (e vibração) quando o nível sobe, a partir da 1ª sincronização desta tela (SPEC-20261103-1749)
  useLevelChangeSound(id, synced ? timerState.currentLevel : null, timerState.isBreak, { vibrate: true })

  const back = (
    <Link
      to={ROUTES.MY_TOURNAMENTS}
      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg text-sm font-medium text-accent-blue hover:underline"
      data-my-live-back
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      Meus torneios
    </Link>
  )

  if (query.isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        {back}
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-text-muted" />
        </div>
      </div>
    )
  }

  if (query.isError && !query.data) {
    const notMine = errorStatus(query.error) === 404
    return (
      <div className="mx-auto max-w-5xl space-y-4" data-my-live-error={notMine ? 'sem-inscricao' : 'erro'}>
        {back}
        <div className="rounded-xl border border-border-default bg-bg-secondary p-6 text-center">
          <p className="font-semibold text-text-primary">
            {notMine ? 'Você não tem inscrição neste torneio.' : 'Não foi possível carregar o torneio.'}
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            {notMine
              ? 'Aqui aparecem só os torneios em que o organizador inscreveu você com o e-mail da sua conta.'
              : 'Confira a conexão e tente de novo.'}
          </p>
          {!notMine && (
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => query.refetch()}>
              Tentar de novo
            </Button>
          )}
        </div>
      </div>
    )
  }

  const t = query.data
  if (!t) return null

  const statusInfo = playerTournamentStatus(t.status)
  const live = isLiveStatus(t.status)
  const prizePool = t.prizePool != null ? Math.max(0, t.prizePool) : null
  // Final da temporada (SPEC-20261210-1358, D8): "caixinha R$ X" embaixo da premiação
  const composition = isSeasonFinal(t) ? compositionLine(t.rankingPrizeTaken, t.satellitePrizeMoney) : null
  // Relógio ainda não ligado pelo organizador (sem nível atual): aviso em vez de um 20:00 parado no "Nível 1"
  const clockStarted = !!t.timer && t.timer.currentLevel != null
  const breakSeconds = secondsToBreak(timerState, t.blindLevels)

  return (
    <div className="mx-auto max-w-5xl space-y-5" data-my-live={t.tournamentId}>
      {back}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-text-primary" data-my-live-name>
            {t.name}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {t.homeGameLabel} · {formatTournamentDay(t.date)}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {live && clockStarted && <SoundToggle size="md" />}
          <div className="flex items-center gap-2 sm:flex-col sm:items-end sm:gap-1">
            <span className="flex items-center gap-2">
              {isSeasonFinal(t) && (
                <Badge color="gold">
                  <span data-my-live-season-final>{SEASON_FINAL_BADGE}</span>
                </Badge>
              )}
              {/* Satélite do final (SPEC-20261210-1359) */}
              {isSatellite(t) && (
                <Badge color="gold" className="min-w-0">
                  <span className="truncate" data-my-live-satellite>
                    {satelliteBadge(t.seasonFinalName)}
                  </span>
                </Badge>
              )}
              <Badge color={statusInfo.color}>{statusInfo.label}</Badge>
            </span>
            {live && (
              <span className="flex items-center gap-1 text-xs text-text-secondary" data-my-live-auto={isConnected ? 'hub' : 'poll'}>
                <Radio className={cn('h-3.5 w-3.5', isConnected ? 'text-accent-green-deep' : 'text-text-muted')} aria-hidden />
                {isConnected ? 'Tempo real' : 'Atualiza sozinho'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Relógio: só com o torneio acontecendo e a estrutura de blinds */}
      {live && clockStarted && synced && (
        <section className="rounded-2xl border border-border-default bg-bg-secondary p-4" aria-label="Relógio do torneio">
          <CompactClock
            // Dentro do layout do painel (menu lateral e margens), o relógio um degrau abaixo do telão no celular para caber
            className="[&_[data-compact-time]]:text-[length:min(24vw,8rem)] [&_[data-compact-time]]:landscape:text-[length:min(24vh,9vw)]"
            timerState={timerState}
            formattedTime={formattedTime}
            progressPercentage={progressPercentage}
            secondsToBreak={breakSeconds}
          >
            <CompactClockTile label="Jogando" tileId="playing">
              {t.playersRemaining} / {t.totalEntries}
            </CompactClockTile>
            {prizePool != null && (
              <CompactClockTile label="Premiação" tileId="prize" valueClassName="text-xl text-accent-green-deep">
                {formatMoney(prizePool)}
                {composition && (
                  <span className="block truncate text-xs font-medium text-text-secondary" data-my-live-composition>
                    {composition}
                  </span>
                )}
              </CompactClockTile>
            )}
          </CompactClock>
        </section>
      )}

      {live && !clockStarted && (
        <p
          className="rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-6 text-center text-sm text-text-secondary"
          data-my-live-no-clock
        >
          {t.timer ? 'O relógio ainda não começou.' : 'Este torneio não tem relógio de blinds.'} {t.playersRemaining} de{' '}
          {t.totalEntries} jogando.
        </p>
      )}

      {t.status === 'Draft' && (
        <p
          className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-6 text-center text-sm text-text-secondary"
          data-my-live-scheduled
        >
          <CalendarClock className="h-5 w-5 shrink-0" aria-hidden />
          O torneio ainda não começou. Quando o organizador iniciar, o relógio aparece aqui.
        </p>
      )}

      {live && t.onTheClockUntil && <OnTheClock until={t.onTheClockUntil} serverNow={t.serverNow} />}

      {movedNotice && live && isStillPlaying(t) && (
        <p
          className="flex items-center gap-2 rounded-xl border border-accent-blue/40 bg-accent-blue-soft px-4 py-3 text-sm font-medium text-text-primary"
          data-my-live-moved
        >
          <ArrowRightLeft className="h-5 w-5 shrink-0 text-accent-blue" aria-hidden />
          {movedNotice}
        </p>
      )}

      {t.status === 'Finished' && <FinishedBanner t={t} />}

      <MyEntryCard t={t} />

      {live && t.table && isStillPlaying(t) && <MyTableCard table={t.table} />}

      {live && t.bubble && <BubbleCard t={t} />}

      {t.status === 'Finished' && <ResultSection t={t} />}

      {live && t.organizerWhatsapp && <CallOrganizer t={t} />}

      <HistorySection tournamentId={id} queryKey={historyKey} enabled={t.status !== 'Draft'} />
    </div>
  )
}

/** "Você foi para a Mesa 2, lugar 5": a mesa/lugar da resposta anterior mudou (só com mesa nova e ainda jogando) */
function movedMessage(previous: MyTournamentLive | undefined, current: MyTournamentLive): string | null {
  if (!previous || !current.showsTables || !isStillPlaying(current) || !isLiveStatus(current.status)) return null
  const prevTable = previous.table?.tableId ?? previous.tableNumber ?? null
  const currTable = current.table?.tableId ?? current.tableNumber ?? null
  if (currTable == null || current.seatNumber == null) return null
  if (prevTable === currTable && previous.seatNumber === current.seatNumber) return null
  if (prevTable == null && previous.seatNumber == null) return null
  const tableLabel = current.tableName?.trim() || `Mesa ${current.tableNumber ?? ''}`.trim()
  return prevTable === currTable
    ? `Você mudou para o lugar ${current.seatNumber} da ${tableLabel}.`
    : `Você foi para a ${tableLabel}, lugar ${current.seatNumber}.`
}

// ------------------------------------------------------------------ timebank "você está no tempo"

function OnTheClock({ until, serverNow }: { until: string; serverNow: string }) {
  // O celular conta a partir da hora do servidor (o relógio do aparelho pode estar adiantado/atrasado)
  const [offset] = useState(() => Date.parse(serverNow) - Date.now())
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const handle = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(handle)
  }, [])
  const remaining = Math.max(0, Math.round((Date.parse(until) - (now + offset)) / 1000))
  if (remaining <= 0) return null
  return (
    <p
      className="flex items-center justify-center gap-2 rounded-xl border border-accent-gold/50 bg-accent-gold-soft px-4 py-3 text-base font-semibold text-text-primary"
      data-my-on-clock={remaining}
    >
      <Hourglass className="h-5 w-5 shrink-0 text-accent-gold-deep" aria-hidden />
      Você está no tempo · {formatDuration(remaining)}
    </p>
  )
}

// ------------------------------------------------------------------ resultado

function FinishedBanner({ t }: { t: MyTournamentLive }) {
  const champion = t.finalPosition === 1
  return (
    <section
      className={cn(
        'flex items-center gap-3 rounded-2xl border p-4',
        champion ? 'border-accent-gold/40 bg-accent-gold-soft' : 'border-border-default bg-bg-secondary',
      )}
      data-my-live-finished
    >
      <Trophy className={cn('h-8 w-8 shrink-0', champion ? 'text-accent-gold-deep' : 'text-text-muted')} aria-hidden />
      <div className="min-w-0">
        <p className="font-semibold text-text-primary">
          {champion
            ? 'Você foi o campeão!'
            : t.finalPosition != null
              ? `Torneio encerrado: você terminou em ${t.finalPosition}º de ${t.totalEntries}.`
              : 'Torneio encerrado.'}
        </p>
        {t.prizeAmount != null && t.prizeAmount > 0 && (
          <p className="text-sm text-text-secondary">Prêmio: {formatMoney(t.prizeAmount)}</p>
        )}
        {t.rankingPoints != null && t.rankingPositionAfter != null && (
          <p className="mt-0.5 flex items-center gap-1 text-sm text-text-secondary" data-my-live-ranking>
            <Medal className="h-4 w-4 text-accent-gold-deep" aria-hidden />
            {formatPoints(t.rankingPoints)} pts no ranking{t.rankingName ? ` ${t.rankingName}` : ''} · {t.rankingPositionAfter}º de{' '}
            {t.rankingPlayersAfter} depois deste torneio
          </p>
        )}
      </div>
    </section>
  )
}

function ResultSection({ t }: { t: MyTournamentLive }) {
  return (
    <ResultCard
      data={{
        clubName: t.homeGameLabel,
        tournamentName: t.name,
        date: t.date,
        position: t.finalPosition,
        totalEntries: t.totalEntries,
        prizeAmount: t.showsPrizes ? t.prizeAmount : null,
        bountyWon: t.bountyWon,
        eliminations: t.eliminationsCount,
        rebuyCount: t.rebuyCount,
        addonCount: t.addonCount,
      }}
    />
  )
}

// ------------------------------------------------------------------ minha ficha

function entryBadge(t: MyTournamentLive): { label: string; color: BadgeColor } {
  if (t.finalPosition === 1) return { label: 'Campeão', color: 'gold' }
  if (t.entryStatus === 'Awarded' || t.entryStatus === 'PaidOut') return { label: 'Na premiação', color: 'gold' }
  if (t.entryStatus === 'Eliminated') return { label: 'Eliminado', color: 'red' }
  if (isStillPlaying(t)) return isLiveStatus(t.status) ? { label: 'Jogando', color: 'green' } : { label: 'Inscrito', color: 'blue' }
  return { label: 'Inscrito', color: 'blue' }
}

function Fact({
  label,
  children,
  tone,
  factId,
  compact = false,
}: {
  label: string
  children: ReactNode
  tone?: string
  factId: string
  /** Valor em reais em 3 colunas: um degrau menor no celular, para "R$ 1.160,00" caber */
  compact?: boolean
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border-default bg-bg-card px-3 py-2" data-my-fact={factId}>
      <dt className="truncate text-[11px] font-semibold uppercase tracking-wider text-text-secondary">{label}</dt>
      <dd
        className={cn(
          'mt-0.5 font-bold tabular-nums text-text-primary',
          compact ? 'text-sm min-[400px]:text-base sm:text-lg' : 'text-lg',
          tone,
        )}
      >
        {children}
      </dd>
    </div>
  )
}

function MyEntryCard({ t }: { t: MyTournamentLive }) {
  const badge = entryBadge(t)
  const knockout = t.knockoutType !== 'None'
  const where =
    t.showsTables && t.tableNumber != null && isStillPlaying(t)
      ? `${t.tableName?.trim() || `Mesa ${t.tableNumber}`}${t.seatNumber != null ? ` · lugar ${t.seatNumber}` : ''}`
      : null
  const out = t.finalPosition != null && t.finalPosition > 1 ? `Saiu em ${t.finalPosition}º de ${t.totalEntries}` : null
  const timebankLow = t.timebanksRemaining != null && t.timebanksRemaining === 0

  return (
    <section className="space-y-4 rounded-2xl border border-border-default bg-bg-secondary p-4" data-my-entry>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-text-primary">Minha ficha</h2>
        <Badge color={badge.color}>{badge.label}</Badge>
      </div>

      {(where || out || t.entryCount > 1) && (
        <p className="text-sm font-medium text-text-primary" data-my-entry-where>
          {where ?? out}
          {t.entryCount > 1 && (
            <span className="text-text-secondary">{where || out ? ' · ' : ''}{t.entryCount} inscrições suas neste torneio</span>
          )}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Fact label="Rebuys" factId="rebuys">
          {t.rebuyCount}
        </Fact>
        <Fact label="Add-ons" factId="addons">
          {t.addonCount}
        </Fact>
        {/* Bônus de fichas por posição no ranking no final da temporada (SPEC-20261210-1400) */}
        {t.bonusChips > 0 && (
          <Fact label="Bônus de fichas" factId="bonus" tone="text-accent-gold-deep">
            <span data-my-bonus={t.bonusChips}>+{t.bonusChips.toLocaleString('pt-BR')}</span>
            {t.bonusPosition != null && (
              <span className="block truncate text-xs font-medium text-text-secondary" data-my-bonus-position={t.bonusPosition}>
                {t.bonusPosition}º da temporada
              </span>
            )}
          </Fact>
        )}
        {t.timebanksRemaining != null && (
          <Fact label="Timebanks" factId="timebanks" tone={timebankLow ? 'text-accent-red-deep' : undefined}>
            <span data-my-timebanks={t.timebanksRemaining}>
              {t.timebanksRemaining}
              {t.timebankCount != null && <span className="text-sm font-medium text-text-secondary"> de {t.timebankCount}</span>}
            </span>
          </Fact>
        )}
        {knockout && t.bountyHead != null && (
          <Fact label="Na sua cabeça" factId="head" tone="text-accent-purple-deep">
            {formatMoney(t.bountyHead)}
          </Fact>
        )}
        {knockout && t.bountyWon != null && (
          <Fact label="Bounties ganhos" factId="bounty" tone="text-accent-green-deep">
            {formatMoney(t.bountyWon)}
          </Fact>
        )}
        {t.showsPrizes && t.prizeAmount != null && t.prizeAmount > 0 && (
          <Fact label="Prêmio" factId="prize" tone="text-accent-green-deep">
            {formatMoney(t.prizeAmount)}
          </Fact>
        )}
      </dl>

      {(t.eliminations.length > 0 || t.eliminatedByName) && (
        <div className="flex flex-wrap items-start gap-x-4 gap-y-1 text-sm text-text-secondary" data-my-entry-knockouts>
          <Skull className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {t.eliminations.length > 0 && (
            <span>
              <span className="font-medium text-text-primary">Você eliminou:</span>{' '}
              {t.eliminations.map((e) => `${e.displayName}${e.position != null ? ` (${e.position}º)` : ''}`).join(', ')}
            </span>
          )}
          {t.eliminatedByName && (
            <span>
              <span className="font-medium text-text-primary">Eliminado por:</span> {t.eliminatedByName}
            </span>
          )}
        </div>
      )}

      {t.showsPayments && t.balance != null ? (
        <MoneyBlock t={t} />
      ) : (
        <p className="text-xs text-text-secondary" data-my-entry-summary>
          {rebuyCountLabel(t.rebuyCount)} · {addonCountLabel(t.addonCount)}. Os pagamentos deste torneio são combinados direto
          com o organizador.
        </p>
      )}
    </section>
  )
}

function MoneyBlock({ t }: { t: MyTournamentLive }) {
  const due = dueStatus(t.balance ?? 0)
  return (
    <div className="space-y-3" data-my-entry-money>
      <dl className="grid grid-cols-3 gap-2">
        <Fact label="Total" factId="due" compact>
          {formatMoney(t.totalDue)}
        </Fact>
        <Fact label="Pago" factId="paid" compact>
          {formatMoney(t.totalPaid)}
        </Fact>
        {/* "Deve R$ 90,00" / "Pagou a mais R$ 20,00" / "Saldo: Pago" — a mesma regra do card do dealer (dueStatus) */}
        <Fact
          label={due.tone === 'due' ? 'Deve' : due.tone === 'over' ? 'Pagou a mais' : 'Saldo'}
          factId="balance"
          tone={DUE_TONE_CLASS[due.tone]}
          compact
        >
          <span data-my-entry-due={due.tone}>{due.tone === 'paid' ? 'Pago' : formatMoney(Math.abs(t.balance ?? 0))}</span>
        </Fact>
      </dl>
      {t.pixKey && <PixShortcut pixKey={t.pixKey} balance={t.balance ?? 0} />}
      <p className="text-xs text-text-secondary">
        O pagamento é com o organizador. Quando ele registrar, o valor muda aqui sozinho.
      </p>
    </div>
  )
}

/** Atalho do PIX do torneio: a chave e o "copia e cola" (com o valor que falta, quando deve) */
function PixShortcut({ pixKey, balance }: { pixKey: string; balance: number }) {
  const normalized = normalizePixKey(pixKey)
  const owes = Math.round(balance * 100) / 100 > 0
  const payload = buildPixPayload(pixKey, undefined, undefined, owes ? balance : null)
  const display = normalized.ok && normalized.key ? normalized.display : pixKey
  const rawKey = normalized.ok && normalized.key ? normalized.key : pixKey
  const typeLabel = normalized.ok && normalized.type ? PIX_KEY_TYPE_LABELS[normalized.type] : null

  async function copy(text: string, done: string) {
    if (await copyToClipboard(text)) toast.success(done)
    else toast.error('Não consegui copiar. Copie a chave à mão.')
  }

  return (
    <div className="rounded-xl border border-accent-green/30 bg-accent-green-soft p-3" data-my-entry-pix>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-green-deep">
        PIX do torneio{typeLabel ? ` · ${typeLabel}` : ''}
      </p>
      <p className="mt-0.5 break-all font-mono text-sm font-semibold text-text-primary" data-my-entry-pix-key>
        {display}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => void copy(rawKey, 'Chave PIX copiada')}>
          <Copy className="h-4 w-4" aria-hidden />
          Copiar chave
        </Button>
        {payload && (
          <Button variant="success" size="sm" onClick={() => void copy(payload, 'PIX copia e cola copiado')} data-my-entry-pix-payload>
            <Copy className="h-4 w-4" aria-hidden />
            {owes ? `Copiar PIX de ${formatMoney(balance)}` : 'Copiar PIX copia e cola'}
          </Button>
        )}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ a minha mesa (D3)

function MyTableCard({ table }: { table: MyTournamentLive['table'] & object }) {
  const label = table.tableName?.trim() || `Mesa ${table.tableNumber}`
  const seated = table.seats.filter((s) => s.displayName != null).length
  const neighbor = (offset: number): number | null => {
    if (table.mySeat == null || table.maxSeats < 2) return null
    return ((table.mySeat - 1 + offset + table.maxSeats) % table.maxSeats) + 1
  }
  // Os lugares crescem no sentido horário: à sua esquerda está o lugar seguinte
  const leftSeat = neighbor(1)
  const rightSeat = neighbor(-1)

  return (
    <section className="space-y-3 rounded-2xl border border-border-default bg-bg-secondary p-4" data-my-table={table.tableId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <Users className="h-5 w-5 text-text-secondary" aria-hidden />
          {label}
        </h2>
        <span className="text-xs text-text-secondary" data-my-table-count>
          {seated} de {table.maxSeats} lugares
        </span>
      </div>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5" aria-label={`Lugares da ${label}`}>
        {table.seats.map((seat) => {
          const empty = seat.displayName == null
          const side = seat.isMe ? null : seat.seatNumber === leftSeat ? 'à sua esquerda' : seat.seatNumber === rightSeat ? 'à sua direita' : null
          return (
            <li
              key={seat.seatNumber}
              className={cn(
                'flex min-h-[96px] flex-col items-center gap-1 rounded-xl border px-2 py-2 text-center',
                seat.isMe ? 'border-accent-blue bg-accent-blue-soft' : empty ? 'border-dashed border-border-input bg-bg-card' : 'border-border-default bg-bg-card',
              )}
              data-my-table-seat={seat.seatNumber}
              data-my-table-seat-me={seat.isMe ? '1' : undefined}
              data-my-table-seat-empty={empty ? '1' : undefined}
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">Lugar {seat.seatNumber}</span>
              {empty ? (
                <>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-border-input text-xs text-text-muted">—</span>
                  <span className="text-xs text-text-secondary">Livre</span>
                </>
              ) : (
                <>
                  <Avatar src={resolveMediaUrl(seat.photoUrl)} name={seat.displayName ?? ''} size="md" />
                  <span className={cn('w-full truncate text-sm font-semibold', seat.isMe ? 'text-accent-blue' : 'text-text-primary')}>
                    {seat.isMe ? 'Você' : seat.displayName}
                  </span>
                  {side && <span className="text-[11px] text-text-secondary">{side}</span>}
                </>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// ------------------------------------------------------------------ bolha

function BubbleCard({ t }: { t: MyTournamentLive }) {
  const b = t.bubble
  if (!b) return null
  const headline = b.inTheMoney
    ? isStillPlaying(t)
      ? 'Você está na premiação!'
      : 'Você saiu na premiação.'
    : b.placesToMoney === 0
      ? 'Todo mundo que sobrou está na premiação.'
      : b.placesToMoney === 1
        ? 'Falta 1 eliminação para a premiação — é a bolha!'
        : `Faltam ${b.placesToMoney} eliminações para a premiação.`
  return (
    <section
      className={cn(
        'space-y-3 rounded-2xl border p-4',
        b.inTheMoney ? 'border-accent-green/40 bg-accent-green-soft' : 'border-border-default bg-bg-secondary',
      )}
      data-my-bubble
      data-my-bubble-places={b.placesToMoney}
      data-my-bubble-itm={b.inTheMoney ? '1' : '0'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <Trophy className={cn('h-5 w-5', b.inTheMoney ? 'text-accent-green-deep' : 'text-text-secondary')} aria-hidden />
          Premiação
        </h2>
        <span className="text-xs text-text-secondary">
          {b.prizeCount} {b.prizeCount === 1 ? 'premiado' : 'premiados'} · {b.playersRemaining} jogando
          {!b.confirmed && ' · previsão'}
        </span>
      </div>
      {/* Final da temporada (SPEC-20261210-1358, D8): de onde vem a premiação */}
      {isSeasonFinal(t) && compositionLine(t.rankingPrizeTaken, t.satellitePrizeMoney) && (
        <p className="text-xs tabular-nums text-text-secondary" data-my-bubble-composition>
          Premiação do final da temporada: {compositionLine(t.rankingPrizeTaken, t.satellitePrizeMoney)} + inscrições do final
          − despesas.
        </p>
      )}
      <p className="text-sm font-medium text-text-primary" data-my-bubble-text>
        {headline}
      </p>
      <ol className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" aria-label="Quanto paga cada posição">
        {b.prizes.map((p) => {
          const mine = t.finalPosition === p.position
          return (
            <li
              key={p.position}
              className={cn(
                'flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-sm tabular-nums',
                mine ? 'border-accent-gold/60 bg-accent-gold-soft font-semibold text-text-primary' : 'border-border-default bg-bg-card text-text-primary',
              )}
              data-my-bubble-prize={p.position}
            >
              <span className={cn('font-semibold', p.position === 1 ? 'text-accent-gold-deep' : 'text-text-secondary')}>{p.position}º</span>
              <span>{formatMoney(p.amount)}</span>
            </li>
          )
        })}
      </ol>
      {!b.confirmed && (
        <p className="text-xs text-text-secondary">Previsão sobre o prize pool de agora; o organizador confirma a premiação no fim.</p>
      )}
    </section>
  )
}

// ------------------------------------------------------------------ chamar o organizador

function CallOrganizer({ t }: { t: MyTournamentLive }) {
  const { user } = useAuth()
  const who = user?.name?.trim() || 'um jogador'
  const text = `Oi${t.organizerName ? `, ${t.organizerName}` : ''}! Aqui é ${who}, estou no torneio "${t.name}".`
  const href = `https://wa.me/${t.organizerWhatsapp}?text=${encodeURIComponent(text)}`
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-[48px] items-center gap-3 rounded-2xl border border-accent-green/40 bg-accent-green-soft px-4 py-3 text-sm font-semibold text-text-primary transition-colors hover:brightness-95"
      data-my-call-organizer
    >
      <MessageCircle className="h-5 w-5 shrink-0 text-accent-green-deep" aria-hidden />
      <span className="min-w-0 flex-1">
        Chamar o organizador
        {t.organizerName && <span className="block text-xs font-normal text-text-secondary">WhatsApp de {t.organizerName}</span>}
      </span>
    </a>
  )
}

// ------------------------------------------------------------------ lançamentos (hora de cada rebuy/add-on/pagamento)

const TIME = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const DAY = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' })

function HistorySection({ tournamentId, queryKey, enabled }: { tournamentId: string; queryKey: unknown[]; enabled: boolean }) {
  const [open, setOpen] = useState(false)
  const query = useQuery({
    queryKey,
    queryFn: () => mePlayerApi.getMyTournamentHistory(tournamentId),
    enabled: enabled && open,
    staleTime: 10_000,
  })
  if (!enabled) return null
  const items = query.data ?? []
  const today = DAY.format(new Date())
  return (
    <section className="rounded-2xl border border-border-default bg-bg-secondary" data-my-history>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-[52px] w-full items-center justify-between gap-2 px-4 py-3 text-left"
        data-my-history-toggle
      >
        <span className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <History className="h-5 w-5 text-text-secondary" aria-hidden />
          Meus lançamentos
        </span>
        <span className="text-xs text-text-secondary">{open ? 'Esconder' : 'Ver a hora de cada um'}</span>
      </button>
      {open && (
        <div className="border-t border-border-default px-4 py-3">
          {query.isLoading && <Loader2 className="mx-auto h-6 w-6 animate-spin text-text-muted" />}
          {query.isError && <p className="text-sm text-text-secondary">Não foi possível carregar os lançamentos.</p>}
          {query.data && items.length === 0 && <p className="text-sm text-text-secondary">Nenhum lançamento ainda.</p>}
          {items.length > 0 && (
            <ul className="divide-y divide-border-default">
              {items.map((item, i) => (
                <HistoryRow key={`${item.kind}-${item.at}-${i}`} item={item} today={today} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

function HistoryRow({ item, today }: { item: MyHistoryItem; today: string }) {
  const date = new Date(item.at)
  const day = DAY.format(date)
  const isMoney = item.kind === 'Payment' || item.kind === 'Settlement' || item.kind === 'PrizePayment'
  return (
    <li className={cn('flex items-start gap-3 py-2 text-sm', item.undone && 'opacity-70')} data-my-history-item={item.kind} data-my-history-undone={item.undone ? '1' : undefined}>
      <span className="w-14 shrink-0 text-xs tabular-nums text-text-secondary">
        <span className="block font-medium text-text-primary">{TIME.format(date)}</span>
        {day !== today && <span className="block">{day}</span>}
      </span>
      <span className={cn('min-w-0 flex-1 text-text-primary', item.undone && 'line-through decoration-text-secondary')}>
        {item.description}
        {item.undone && <span className="ml-1 text-xs text-text-secondary no-underline">(desfeito)</span>}
      </span>
      {item.amount != null && (item.kind === 'Rebuy' || item.kind === 'Addon' || item.kind === 'BuyIn' || isMoney) && (
        <span className={cn('shrink-0 font-semibold tabular-nums', isMoney ? 'text-accent-green-deep' : 'text-text-primary')}>
          {formatMoney(item.amount)}
        </span>
      )}
    </li>
  )
}
