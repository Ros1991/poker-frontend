import { Fragment, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { Users, Trophy, Clock, Skull, Coins, Hourglass, LayoutGrid, ArrowLeft, Crosshair, Timer, Satellite } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { buildPixPayload, normalizePixKey, PIX_KEY_TYPE_LABELS } from '../../utils/pix'
import { bountyToReceive, isKnockout, isProgressive, KNOCKOUT_BADGES, knockoutTypeOf } from '../../utils/knockout'
import { compositionLine, isSatellite, isSeasonFinal, satelliteBadge, SEASON_FINAL_BADGE } from '../../utils/seasonFinal'
import * as publicDisplayApi from '../../api/publicDisplay.api'
import { useBlindTimer } from '../../hooks/useBlindTimer'
import { useLevelChangeSound } from '../../hooks/useLevelChangeSound'
import { toggleFullscreen, useFullscreen } from '../../hooks/useFullscreen'
import { FullscreenButton } from '../../components/tv/FullscreenButton'
import { SoundToggle } from '../../components/tv/SoundToggle'
import {
  averageStack,
  blindsSizeClass,
  blindsText,
  chipsInPlay,
  formatChips,
  isLastLevel,
  isStructureFinished,
  nextBreakText,
  secondsToBreak,
  timerUrgencyClass,
} from '../../utils/timerDisplay'
import type { BlindsSizes } from '../../utils/timerDisplay'
import { DUE_TONE_CLASS, dueStatus, entryStatusParts, ENTRY_STATUS_SEPARATOR } from '../../utils/entryStatusLine'
import type { EntryStatusPart } from '../../utils/entryStatusLine'
import { pairDisplayPath } from '../../constants/routes'
import { formatPairingCode } from '../../utils/pairingCode'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { BrandLogo } from '../../components/brand/BrandLogo'
import { PoweredByBadge } from '../../components/plan'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { TOURNAMENT_STATUS_COLORS, TOURNAMENT_STATUS_LABELS } from '../../constants/statuses'
import type { TimerState } from '../../types/blind.types'
import type { TvEntry } from '../../types/display.types'
import type { PlanFeature } from '../../types/plan.types'
import type { TournamentStatus } from '../../types/tournament.types'

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

// O backend envia TimerStateResponse (durationMinutes + nextLevel aninhado);
// o TimerState local espera totalSeconds e campos planos de próximo nível.
interface RawTimerResponse {
  currentLevel?: number | null
  smallBlind?: number
  bigBlind?: number
  ante?: number
  durationMinutes?: number
  remainingSeconds?: number
  isRunning?: boolean
  isBreak?: boolean
  isLastLevel?: boolean
  nextLevel?: {
    levelNumber?: number
    smallBlind?: number
    bigBlind?: number
    ante?: number
    isBreak?: boolean
  } | null
}

function toTimerState(raw: unknown): TimerState {
  const r = (raw ?? {}) as RawTimerResponse
  return {
    currentLevel: r.currentLevel ?? 1,
    smallBlind: r.smallBlind ?? 0,
    bigBlind: r.bigBlind ?? 0,
    ante: r.ante ?? 0,
    remainingSeconds: r.remainingSeconds ?? 0,
    totalSeconds: (r.durationMinutes ?? 0) * 60,
    isRunning: r.isRunning ?? false,
    isPaused: false,
    nextSmallBlind: r.nextLevel && !r.nextLevel.isBreak ? (r.nextLevel.smallBlind ?? null) : null,
    nextBigBlind: r.nextLevel && !r.nextLevel.isBreak ? (r.nextLevel.bigBlind ?? null) : null,
    nextAnte: r.nextLevel && !r.nextLevel.isBreak ? (r.nextLevel.ante ?? null) : null,
    isBreak: r.isBreak ?? false,
    isLastLevel: r.isLastLevel ?? false,
  }
}

// Tamanho dos blinds pelo comprimento do texto "SB / BB" (SPEC-20261029-1720): até 13 caracteres como sempre, 14–16 um
// degrau menor, 17+ ("100.000 / 200.000") dois — sempre numa linha. Em TV de até 800 px de altura, um degrau abaixo.
// O ante acompanha o degrau dos blinds (fica na mesma linha); o "Próximo" usa o comprimento do texto dele.
const BLINDS_SIZES: BlindsSizes = [
  'text-8xl [@media(max-height:800px)]:text-7xl',
  'text-7xl [@media(max-height:800px)]:text-6xl',
  'text-6xl [@media(max-height:800px)]:text-5xl',
]
const ANTE_SIZES: BlindsSizes = [
  'text-7xl [@media(max-height:800px)]:text-6xl',
  'text-6xl [@media(max-height:800px)]:text-5xl',
  'text-5xl [@media(max-height:800px)]:text-4xl',
]
const NEXT_SIZES: BlindsSizes = ['text-4xl', 'text-3xl', 'text-2xl']

// 2ª linha do jogador no telão: rebuys/add-ons no cinza da linha; a cabeça do PKO em roxo; o saldo nas cores do card
function statusPartClass(part: EntryStatusPart): string {
  if (part.kind === 'head') return 'font-semibold text-accent-purple-deep'
  // Bônus de fichas do final da temporada (SPEC-20261210-1400): "+5.000 fichas"
  if (part.kind === 'bonus') return 'font-semibold text-accent-gold-deep'
  if (part.kind === 'due' && part.tone) return DUE_TONE_CLASS[part.tone]
  return ''
}

const SCROLL_GAP = 16

// Lista que rola verticalmente em loop infinito QUANDO o conteúdo estoura o
// container; caso contrário fica estática (ancorada embaixo se anchorBottom).
function AutoScrollList({
  children,
  className = '',
  speed = 26,
  anchorBottom = false,
}: {
  children: ReactNode
  className?: string
  speed?: number
  anchorBottom?: boolean
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [scrollPx, setScrollPx] = useState(0)

  useEffect(() => {
    function measure() {
      const container = containerRef.current
      const content = contentRef.current
      if (!container || !content) return
      const overflows = content.scrollHeight > container.clientHeight + 2
      setScrollPx(overflows ? content.scrollHeight + SCROLL_GAP : 0)
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (containerRef.current) ro.observe(containerRef.current)
    if (contentRef.current) ro.observe(contentRef.current)
    return () => ro.disconnect()
  }, [children])

  const scrolling = scrollPx > 0
  return (
    <div
      ref={containerRef}
      className={`overflow-hidden ${scrolling ? '' : anchorBottom ? 'flex flex-col justify-end' : ''} ${className}`}
    >
      <div
        style={
          scrolling
            ? ({
                animation: `tv-scroll ${Math.max(8, scrollPx / speed)}s linear infinite`,
                '--tv-scroll-h': `${scrollPx}px`,
              } as React.CSSProperties)
            : undefined
        }
      >
        <div ref={contentRef}>{children}</div>
        {scrolling && (
          <div aria-hidden style={{ paddingTop: SCROLL_GAP }}>
            {children}
          </div>
        )}
      </div>
    </div>
  )
}

interface TvDisplayPageProps {
  deviceToken: string
  /** Código do QR pequeno "trocar torneio" (renovado sozinho pelo servidor) */
  pairingCode: string | null
  /** Botão Voltar: sai do torneio e volta para o QR grande */
  onLeave: () => void
  /** O torneio deixou de estar disponível (ex.: cancelado) */
  onUnpaired: () => void
}

export function TvDisplayPage({ deviceToken, pairingCode, onLeave, onUnpaired }: TvDisplayPageProps) {
  const queryClient = useQueryClient()

  // Alternância entre o telão normal (relógio) e a grade de mesas/assentos
  const [view, setView] = useState<'clock' | 'tables'>('clock')

  // Tudo que o telão mostra numa consulta só, sem login (token do aparelho)
  const { data: snapshot, error: snapshotError, isFetchedAfterMount } = useQuery({
    queryKey: ['tv-snapshot', deviceToken],
    queryFn: () => publicDisplayApi.getSnapshot(deviceToken),
    refetchInterval: 3000,
    retry: (count, error) =>
      !(axios.isAxiosError(error) && error.response?.status === 409) && count < 2,
  })

  const unpaired = axios.isAxiosError(snapshotError) && snapshotError.response?.status === 409
  useEffect(() => {
    if (unpaired) onUnpaired()
  }, [unpaired, onUnpaired])

  const tournament = snapshot?.tournament
  const entries = snapshot?.entries
  const tables = snapshot?.tables
  const blindLevels = snapshot?.blindLevels

  // Plano do dono (SPEC-20261023-1205, D4/D6/D13). Cada bloco segue os RECURSOS do torneio (planFeatures do
  // snapshot; com Plans__Enforce=false o backend manda todos): Payments → coluna "Deve" e card PIX; Prizes →
  // premiação; Tables → visão de mesas. No Mesa nenhum vem (o backend também manda esses dados vazios).
  // O nome do plano e o showBadge decidem só o selo: Mesa = selo + QR do site no canto inferior (no lugar da
  // premiação), Clube = selo discreto, Liga = logo do clube, sem selo.
  const isMesa = tournament?.plan === 'Mesa'
  // Snapshot sem a lista (backend anterior): o nome do plano decide, como antes
  const planFeatures = tournament?.planFeatures ?? (isMesa ? [] : null)
  const hasFeature = (feature: PlanFeature) => planFeatures === null || planFeatures.includes(feature)
  const showMoney = hasFeature('Payments')
  const showPrizes = hasFeature('Prizes')
  const tablesViewAllowed = hasFeature('Tables')
  const badgeVariant = tournament?.showBadge ? (isMesa ? 'qr' : 'discreta') : null
  // O QR do Mesa ocupa o lugar da premiação; se a premiação aparecer (chave de emergência), o selo vai discreto
  const qrBadgeInAside = badgeVariant === 'qr' && !showPrizes
  const footerBadge = badgeVariant === 'discreta' || (badgeVariant === 'qr' && showPrizes)
  const clubLogoSrc =
    tournament && !tournament.showBadge ? resolveMediaUrl(tournament.clubLogoUrl) : null
  const currentView = tablesViewAllowed ? view : 'clock'
  // Card PIX (SPEC-20261023-1218): só com chave que normaliza e gera BR Code; "PIX · Celular" + chave formatada
  const pixNormalized = normalizePixKey(tournament?.responsiblePixKey)
  const pixPayload = buildPixPayload(tournament?.responsiblePixKey)
  const pixCard =
    pixNormalized.ok && pixNormalized.key && pixNormalized.type && pixPayload
      ? { payload: pixPayload, display: pixNormalized.display, typeLabel: PIX_KEY_TYPE_LABELS[pixNormalized.type] }
      : null

  const { timerState, syncFromServer, formattedTime, progressPercentage } =
    useBlindTimer(() => {
      void queryClient.invalidateQueries({ queryKey: ['tv-snapshot', deviceToken] })
    })

  // Sincroniza o relógio só quando o servidor diz algo novo (nível, pausa ou
  // desvio de 2s+); ressincronizar a cada consulta faria o segundo "pular".
  const lastSyncRef = useRef<{ state: TimerState; at: number } | null>(null)
  useEffect(() => {
    if (!snapshot?.timer) return
    const next = toTimerState(snapshot.timer)
    const last = lastSyncRef.current
    if (last) {
      const expected = last.state.isRunning
        ? last.state.remainingSeconds - Math.floor((Date.now() - last.at) / 1000)
        : last.state.remainingSeconds
      const same =
        last.state.currentLevel === next.currentLevel &&
        last.state.isRunning === next.isRunning &&
        last.state.isBreak === next.isBreak &&
        last.state.isLastLevel === next.isLastLevel &&
        last.state.smallBlind === next.smallBlind &&
        last.state.bigBlind === next.bigBlind &&
        Math.abs(expected - next.remainingSeconds) < 2
      if (same) return
    }
    lastSyncRef.current = { state: next, at: Date.now() }
    syncFromServer(next)
  }, [snapshot, syncFromServer])

  // Som quando o nível sobe (SPEC-20261103-1749): pelo nível do snapshot, só a partir da 1ª consulta feita depois de o
  // telão abrir (o snapshot que ficou no cache pode ser de antes) e por torneio (o QR "Trocar torneio" troca sem remontar)
  const soundTimer = isFetchedAfterMount && snapshot?.timer ? toTimerState(snapshot.timer) : null
  useLevelChangeSound(`${deviceToken}:${tournament?.id ?? ''}`, soundTimer?.currentLevel ?? null, soundTimer?.isBreak ?? false)

  // Relógio de parede (coluna direita)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  // Tela cheia (F — o mesmo código do botão do canto, SPEC-20261029-1720) + alternar telão/mesas (M)
  const { active: fullscreenActive, supported: fullscreenSupported } = useFullscreen()
  const fullscreenButtonVisible = fullscreenSupported && !fullscreenActive
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'f' || e.key === 'F') toggleFullscreen()
      // Sem o recurso Tables (Mesa com enforcement) a tecla M não faz nada
      if (tablesViewAllowed && (e.key === 'm' || e.key === 'M')) {
        setView((v) => (v === 'clock' ? 'tables' : 'clock'))
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [tablesViewAllowed])

  const activeEntries =
    entries?.filter((e: TvEntry) => e.status === 'Active' || e.status === 'Registered') ?? []
  const eliminatedEntries =
    entries
      ?.filter((e: TvEntry) => e.status === 'Eliminated' || e.status === 'Awarded' || e.status === 'PaidOut')
      .sort(
        (a: TvEntry, b: TvEntry) =>
          (a.finalPosition ?? 999) - (b.finalPosition ?? 999),
      ) ?? []

  // Lista da coluna esquerda AGRUPADA POR MESA: "Mesa N" → jogadores por assento,
  // ativos sem assento em "Sem mesa", eliminados por último. Sem mesas → lista plana.
  const sortedTables = [...(tables ?? [])].sort((a, b) => a.tableNumber - b.tableNumber)
  const playerGroups: {
    key: string
    label: string | null
    players: TvEntry[]
  }[] = []
  if (sortedTables.length > 0) {
    for (const table of sortedTables) {
      const seated = activeEntries
        .filter((e) => e.tableId === table.id)
        .sort((a, b) => (a.seatNumber ?? 99) - (b.seatNumber ?? 99))
      if (seated.length > 0) {
        playerGroups.push({
          key: table.id,
          label: table.tableName ?? `Mesa ${table.tableNumber}`,
          players: seated,
        })
      }
    }
    const tableIds = new Set(sortedTables.map((t) => t.id))
    const unseated = activeEntries.filter(
      (e) => !e.tableId || !tableIds.has(e.tableId),
    )
    if (unseated.length > 0) {
      playerGroups.push({ key: 'sem-mesa', label: 'Sem mesa', players: unseated })
    }
    if (eliminatedEntries.length > 0) {
      playerGroups.push({
        key: 'eliminados',
        label: 'Eliminados',
        players: eliminatedEntries,
      })
    }
  } else {
    const flat = [...activeEntries, ...eliminatedEntries]
    if (flat.length > 0) playerGroups.push({ key: 'todos', label: null, players: flat })
  }
  const totalListedPlayers = playerGroups.reduce((s, g) => s + g.players.length, 0)

  // Premiação calculada no servidor: confirmada = soma dos prêmios salvos;
  // não confirmada = arrecadado - custos (estimativa ao vivo)
  const prizesList = snapshot?.prizes ?? []
  const premiacao = snapshot?.prizePool ?? 0

  // Fichas em jogo e média (utils/timerDisplay, a mesma conta do telão no celular — SPEC-20261029-1721)
  const totalChips = chipsInPlay(tournament, entries)
  const avgStack = averageStack(totalChips, activeEntries.length)

  // Apelido por personId (pra grade de mesas usar o mesmo nome do resto do telão)
  const nicknameByPersonId = new Map(
    (entries ?? []).map((e) => [e.personId, e.displayName]),
  )

  // Tempo até o próximo intervalo: restante do nível atual + níveis até o break
  const breakSeconds = secondsToBreak(timerState, blindLevels)

  // Status do torneio: rótulo e cor vêm da tabela única de statuses.ts (o snapshot manda string)
  const status = tournament?.status
  const knownStatus =
    status && status in TOURNAMENT_STATUS_LABELS ? (status as TournamentStatus) : null

  // Relógio: marinho; dourado-deep no último minuto; vermelho nos 30 s finais
  const timerColor = timerUrgencyClass(timerState.remainingSeconds)

  // Knockout (SPEC-20261026-1909, todos os planos): selo do formato no topo e, no PKO, a cabeça de quem ainda joga
  const knockout = isKnockout(tournament)
  const pko = isProgressive(tournament)
  // Timebank (SPEC-20261105-1707, substitui a D5 de 2026-10-29): relógio + quantos restam na linha de quem joga, só com
  // timebank no torneio (o snapshot manda null sem ele)
  const showTimebanks = tournament?.timebankCount != null
  // Lista de jogadores (SPEC-20261029-1720, D1 — desfaz as colunas Reb/Add/Deve da SPEC-20261028-1923): o nome a ~30 px
  // (24 px abaixo de 1600 px de largura) e, embaixo, a 2ª linha em texto corrido à esquerda, como no card do dealer. No
  // PKO a coluna de jogadores é um pouco mais larga (5fr de 16, revisão geral 2).
  const nameSize = 'text-3xl max-[1599px]:text-2xl'
  const mainCols = pko ? 'grid-cols-[5fr_7fr_4fr]' : 'grid-cols-[1fr_2fr_1fr]'
  // A coluna central do PKO (7/16) tem 7/8 da largura da do Normal (2/4): com zoom de 7/8 ela é o MESMO centro do Normal
  // em escala — relógio, blinds, ante, próximo e o PIX do dia quebram nos mesmos pontos e ocupam 7/8 da altura, então o
  // QR nunca desce mais que no Normal (antes, com blinds grandes, os blinds iam para 3 linhas e o QR saía da tela)
  const centerZoom = pko ? '[zoom:0.875]' : ''

  // Relógio no fim da estrutura (SPEC-20261029-1720, D2): último nível com o tempo zerado — 00:00, os blinds do último
  // nível, a barra cheia, o selo "Último nível" no lugar do "Nível N" e nenhuma linha "Próximo"
  const structureFinished = isStructureFinished(timerState)
  const currentBlinds = blindsText(timerState.smallBlind, timerState.bigBlind)
  const nextBlinds =
    !isLastLevel(timerState) && timerState.nextSmallBlind != null
      ? blindsText(timerState.nextSmallBlind, timerState.nextBigBlind ?? 0)
      : null

  return (
    <div className="h-screen bg-bg-primary text-text-primary overflow-hidden select-none">
      <style>{`@keyframes tv-scroll { from { transform: translateY(0); } to { transform: translateY(calc(-1 * var(--tv-scroll-h))); } }`}</style>
      {/* Marca d'água: a marca gráfica (/brand/marca-grafica.png, via BrandLogo) fixa no centro a 8 %,
          só aqui no telão pareado; os cards brancos das colunas passam por cima dela. A 8 % o pior pixel
          (contorno preto da arte) vira o cinza R225 G227 B230 atrás da coluna central: text-primary 10.6:1,
          accent-blue 5.3:1, text-secondary 4.2:1 — por isso todo texto solto ali é grande (≥ 24 px). */}
      <BrandLogo
        variant="mark"
        decorative
        className="pointer-events-none fixed left-1/2 top-1/2 z-0 h-[60vh] -translate-x-1/2 -translate-y-1/2 opacity-[0.08]"
      />

      <div className="relative z-10 flex h-screen flex-col">
        {/* Top Bar */}
        <header
          className={`flex items-center justify-between border-b border-border-default bg-bg-card px-6 py-3 ${knockout ? 'gap-4' : ''}`}
        >
          <div className="flex min-w-0 items-center gap-4">
            {clubLogoSrc && (
              <img
                src={clubLogoSrc}
                alt="Logo do clube"
                className="h-14 w-auto max-w-[12rem] shrink-0 object-contain"
              />
            )}
            <h1 className="min-w-0 truncate text-3xl font-bold tracking-tight">
              {tournament?.name ?? 'Torneio'}
            </h1>
            {status && (
              <Badge
                color={knownStatus ? TOURNAMENT_STATUS_COLORS[knownStatus] : 'gray'}
                className="shrink-0 whitespace-nowrap px-3 py-1 text-sm"
              >
                {knownStatus ? TOURNAMENT_STATUS_LABELS[knownStatus] : status}
              </Badge>
            )}
            {knockout && (
              <Badge color="purple" className="shrink-0 gap-1.5 whitespace-nowrap px-3 py-1 text-base tabular-nums">
                <Crosshair className="h-4 w-4" aria-hidden />
                <span data-tv-knockout={knockoutTypeOf(tournament)}>
                  {KNOCKOUT_BADGES[knockoutTypeOf(tournament)]} · bounty {formatCurrency(tournament?.bountyAmount ?? 0)}
                </span>
              </Badge>
            )}
            {/* Final da temporada (SPEC-20261210-1358): o selo; a composição fica embaixo da premiação (D8) */}
            {isSeasonFinal(tournament) && (
              <Badge color="gold" className="shrink-0 gap-1.5 whitespace-nowrap px-3 py-1 text-base">
                <Trophy className="h-4 w-4" aria-hidden />
                <span data-tv-season-final>{SEASON_FINAL_BADGE}</span>
              </Badge>
            )}
            {/* Satélite do final (SPEC-20261210-1359): "Satélite do final <nome>" */}
            {isSatellite(tournament) && (
              <Badge color="gold" className="min-w-0 gap-1.5 px-3 py-1 text-base">
                <Satellite className="h-4 w-4 shrink-0" aria-hidden />
                <span className="truncate" data-tv-satellite>
                  {satelliteBadge(tournament?.seasonFinalName)}
                </span>
              </Badge>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-5 whitespace-nowrap text-base text-text-secondary">
            {/* Abaixo de 1600 px some, para o cabeçalho caber numa linha e não empurrar nada por cima do Nível */}
            <span className="max-[1599px]:hidden" data-tv-fullscreen-hint>Pressione F para tela cheia</span>
            {/* Abaixo de 1440 px a data some (a hora continua na coluna direita): o botão de som (SPEC-20261103-1749) entrou
                no cabeçalho e, com o selo do knockout, o nome do torneio ficava numa letra só em 1280/1366 */}
            <span className="max-[1439px]:hidden" data-tv-date>
              {now.toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </span>
            {tablesViewAllowed && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => setView(view === 'clock' ? 'tables' : 'clock')}
                className="text-base font-semibold"
                title="Também alterna com a tecla M"
              >
                {view === 'clock' ? (
                  <>
                    <LayoutGrid className="h-5 w-5" />
                    Ver Mesas
                  </>
                ) : (
                  <>
                    <Clock className="h-5 w-5" />
                    Voltar ao Telão
                  </>
                )}
              </Button>
            )}
            {pairingCode && (
              <div
                className="flex items-center gap-3 rounded-lg border border-border-default bg-bg-card py-1.5 pl-1.5 pr-3"
                title="Leia com o celular logado para mostrar outro torneio"
              >
                <div className="rounded bg-white p-1">
                  <QRCodeSVG
                    value={`${window.location.origin}${pairDisplayPath(pairingCode)}`}
                    size={56}
                  />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-xs uppercase tracking-wider text-text-secondary">Trocar torneio</span>
                  <span className="font-mono text-lg font-bold tracking-widest text-text-primary tabular-nums">
                    {formatPairingCode(pairingCode)}
                  </span>
                </div>
              </div>
            )}
            {/* Som quando o nível muda (SPEC-20261103-1749): "Ativar som" até alguém tocar na página ou apertar uma tecla */}
            <SoundToggle size="lg" />
            <Button
              type="button"
              variant="secondary"
              onClick={onLeave}
              className="text-base font-semibold"
              title="Sai deste torneio e volta para o QR grande"
            >
              <ArrowLeft className="h-5 w-5" />
              Voltar
            </Button>
          </div>
        </header>

        {/* Main: visão de MESAS (onde sentar) ou o telão de 3 colunas.
            Assentos exibem o APELIDO (consistente com o resto do telão),
            resolvido via entries; fallback pro nome vindo da API de mesas. */}
        {currentView === 'tables' ? (
          <div className="min-h-0 flex-1 overflow-hidden px-6 py-4">
            {tables && tables.length > 0 ? (
              <AutoScrollList className="h-full min-h-0" speed={20}>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(22rem,1fr))] gap-4">
                  {[...tables]
                    .sort((a, b) => a.tableNumber - b.tableNumber)
                    .map((table) => (
                      <div
                        key={table.id}
                        className="rounded-xl border border-border-default bg-bg-card p-5"
                      >
                        <div className="mb-3 flex items-baseline justify-between gap-2">
                          <h3 className="text-3xl font-bold text-text-primary">
                            {table.tableName ?? `Mesa ${table.tableNumber}`}
                          </h3>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {Array.from({ length: table.maxSeats }, (_, i) => i + 1).map(
                            (seat) => {
                              const p = table.players?.find(
                                (pl) => pl.seatNumber === seat,
                              )
                              return (
                                <div
                                  key={seat}
                                  className={`flex items-center gap-3 rounded-lg px-3 py-1.5 text-xl ${
                                    p ? 'border border-transparent bg-bg-tertiary' : 'border border-dashed border-border-default'
                                  }`}
                                >
                                  {/* Assento vago: sem opacidade (deixava o texto abaixo de 2:1); o
                                      tracejado e o cinza text-secondary (5.4:1) já marcam que está livre */}
                                  <span
                                    className={`w-8 shrink-0 text-right font-mono font-bold tabular-nums ${
                                      p ? 'text-accent-blue' : 'text-text-secondary'
                                    }`}
                                  >
                                    {seat}
                                  </span>
                                  <span
                                    className={`truncate ${
                                      p ? 'font-semibold text-text-primary' : 'italic text-text-secondary'
                                    }`}
                                  >
                                    {p ? (nicknameByPersonId.get(p.personId) ?? p.name) : 'vago'}
                                  </span>
                                </div>
                              )
                            },
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </AutoScrollList>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-text-secondary">
                <LayoutGrid className="h-12 w-12" />
                <p className="text-2xl">Mesas ainda não sorteadas.</p>
              </div>
            )}
          </div>
        ) : (
        <div className={`grid flex-1 min-h-0 ${mainCols} gap-4 px-6 py-4`} data-tv-main>
          {/* ==== Coluna esquerda: jogadores ==== */}
          <aside className="flex min-h-0 flex-col rounded-xl border border-border-default bg-bg-card p-4">
            <div className="mb-1 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-6 w-6 text-accent-blue" />
                <h2 className="text-2xl font-semibold text-text-primary">Jogadores</h2>
              </div>
              <p className="text-2xl font-bold tabular-nums">
                <span className="text-accent-green-deep">{activeEntries.length}</span>
                <span className="text-text-secondary"> / {entries?.length ?? 0}</span>
              </p>
            </div>
            <p className="mb-2 text-base tabular-nums text-text-secondary">
              {tournament?.totalRebuys ?? 0} rebuys | {tournament?.totalAddons ?? 0} add-ons
            </p>
            <AutoScrollList className="min-h-0 flex-1">
              <div className="flex flex-col gap-1">
                {playerGroups.map((group) => (
                  <div key={group.key} className="flex flex-col gap-1">
                    {group.label && (
                      <div className="mt-2 flex items-center gap-2 px-2 first:mt-0">
                        <span className="text-lg font-bold uppercase tracking-wider text-accent-blue">
                          {group.label}
                        </span>
                        <span className="h-px flex-1 bg-border-default" />
                      </div>
                    )}
                    {group.players.map((e) => {
                  const finished = e.status !== 'Active' && e.status !== 'Registered'
                  const isChampion = finished && e.finalPosition === 1
                  if (finished) {
                    // Eliminados (e o campeão) continuam numa linha: posição + nome na fonte nova; o saldo à direita
                    const due = showMoney ? dueStatus(e.balance) : null
                    return (
                      <div
                        key={e.id}
                        data-tv-entry={e.displayName}
                        data-tv-finished
                        className={`flex min-w-0 items-center gap-2 rounded-lg px-3 py-2 ${
                          isChampion ? 'border border-accent-gold/40 bg-accent-gold-soft' : 'bg-bg-zebra'
                        }`}
                      >
                        <span className={`flex min-w-0 flex-1 items-center gap-1.5 leading-tight ${nameSize}`} data-tv-name>
                          {isChampion ? (
                            <span className="flex shrink-0 items-center gap-1 font-bold text-accent-gold-deep">
                              <Trophy className="h-6 w-6" />
                              1º
                            </span>
                          ) : (
                            <span className="flex shrink-0 items-center gap-1 font-bold tabular-nums text-accent-red-deep">
                              <Skull className="h-6 w-6" />
                              {e.finalPosition ? `${e.finalPosition}º` : ''}
                            </span>
                          )}
                          <span className={`truncate font-semibold ${isChampion ? 'text-text-primary' : 'text-text-secondary'}`}>
                            {e.displayName}
                          </span>
                        </span>
                        {due && (
                          <span className={`shrink-0 whitespace-nowrap text-lg ${DUE_TONE_CLASS[due.tone]}`} data-tv-due>
                            {due.text}
                          </span>
                        )}
                      </div>
                    )
                  }
                  // Quem ainda joga: nome na 1ª linha (cortado com reticências só se não couber) e, embaixo, a mesma
                  // frase do card do dealer — "2 rebuys · Add-on · Deve R$ 50,00" (no PKO com a "Cabeça 75")
                  const parts = entryStatusParts(e, { showMoney, pko })
                  return (
                    <div
                      key={e.id}
                      data-tv-entry={e.displayName}
                      className="flex min-w-0 flex-col gap-0.5 rounded-lg border border-border-default bg-bg-primary px-3 py-2"
                    >
                      {showTimebanks && e.timebanksRemaining != null ? (
                        // Nome e, à direita, o relógio com os timebanks (shrink-0: o nome é que se corta, nunca o número). O nome
                        // com largura 0 + flex-1 não conta no tamanho mínimo da coluna: o relógio nunca alarga a coluna de jogadores
                        // (ela fica na fração do grid e o nome comprido ganha as reticências)
                        <span className="flex min-w-0 items-center gap-3">
                          <span className={`w-0 min-w-0 flex-1 truncate font-semibold leading-tight text-text-primary ${nameSize}`} data-tv-name>
                            {e.displayName}
                          </span>
                          <span
                            className={`flex shrink-0 items-center gap-1 text-2xl font-bold leading-none tabular-nums max-[1599px]:text-xl ${
                              e.timebanksRemaining > 0 ? 'text-accent-blue' : 'text-text-secondary'
                            }`}
                            aria-label={`${e.timebanksRemaining} ${e.timebanksRemaining === 1 ? 'timebank' : 'timebanks'}`}
                            data-tv-timebanks={e.timebanksRemaining}
                          >
                            <Timer className="h-6 w-6 max-[1599px]:h-5 max-[1599px]:w-5" aria-hidden />
                            {e.timebanksRemaining}
                          </span>
                        </span>
                      ) : (
                        <span className={`truncate font-semibold leading-tight text-text-primary ${nameSize}`} data-tv-name>
                          {e.displayName}
                        </span>
                      )}
                      <span className="text-lg leading-snug tabular-nums text-text-secondary" data-tv-status>
                        {parts.map((part, i) => (
                          <Fragment key={part.kind}>
                            {/* Abaixo de 1600 px a coluna não comporta a frase inteira: o saldo desce para a linha de
                                baixo, sem o separador sobrando no fim da linha */}
                            {i > 0 && (
                              <span className={part.kind === 'due' ? 'max-[1599px]:hidden' : undefined}>
                                {ENTRY_STATUS_SEPARATOR}
                              </span>
                            )}
                            <span
                              className={`whitespace-nowrap ${part.kind === 'due' ? 'max-[1599px]:block' : ''} ${statusPartClass(part)}`}
                              {...(part.kind === 'head' ? { 'data-tv-head': e.bountyHead ?? 0 } : {})}
                            >
                              {part.text}
                            </span>
                          </Fragment>
                        ))}
                      </span>
                    </div>
                  )
                })}
                  </div>
                ))}
                {totalListedPlayers === 0 && (
                  <p className="py-6 text-center text-sm text-text-secondary">Nenhum jogador inscrito.</p>
                )}
              </div>
            </AutoScrollList>
          </aside>

          {/* ==== Coluna central: timer / blinds / campeão ====
              justify-center-safe (revisão geral 2): numa TV de 720/768 de altura, o que não cabe sobra para baixo e nunca
              sobe para baixo do cabeçalho, por cima do "Nível"; até 800 px de altura o relógio, os blinds e o QR do PIX
              ficam um pouco menores para tudo caber */}
          <div className={`flex min-h-0 flex-col items-center justify-center-safe gap-6 ${centerZoom}`} data-tv-center>
            {tournament?.status === 'Finished' ? (
              (() => {
                const champion = entries
                  ?.slice()
                  .sort((a, b) => (a.finalPosition ?? 999) - (b.finalPosition ?? 999))
                  .find((e) => e.finalPosition === 1)
                  ?? entries?.find((e) => e.status === 'Awarded')
                const name = champion?.displayName ?? '—'
                return (
                  <div className="flex max-w-full flex-col items-center gap-4 rounded-2xl border border-accent-gold/40 bg-accent-gold-soft px-12 py-8">
                    <span className="text-4xl font-semibold uppercase tracking-[0.3em] text-accent-gold-deep">
                      Campeão
                    </span>
                    <div className="max-w-full break-words text-center text-[6rem] font-bold leading-none text-text-primary">
                      {name}
                    </div>
                    {champion?.prizeAmount ? (
                      <div className="text-4xl font-semibold tabular-nums text-accent-green-deep">
                        {formatCurrency(champion.prizeAmount)}
                      </div>
                    ) : null}
                    {/* Knockout: os bounties do campeão (os que ganhou + a própria cabeça) */}
                    {knockout && champion && bountyToReceive(champion) > 0 ? (
                      <div className="text-3xl font-semibold tabular-nums text-accent-purple-deep" data-tv-champion-bounty>
                        + {formatCurrency(bountyToReceive(champion))} em bounties
                      </div>
                    ) : null}
                  </div>
                )
              })()
            ) : (
              <div className="flex flex-col items-center gap-2">
                {structureFinished ? (
                  <div
                    className="rounded-full bg-accent-red-soft px-8 py-2 text-2xl font-semibold uppercase tracking-wider text-accent-red-deep"
                    data-tv-last-level
                  >
                    Último nível
                  </div>
                ) : timerState.isBreak ? (
                  <div className="rounded-full bg-accent-gold-soft px-8 py-2 text-2xl font-semibold text-accent-gold-deep">
                    INTERVALO
                  </div>
                ) : (
                  <div className="flex items-center gap-3 text-accent-blue">
                    <Clock className="h-6 w-6" />
                    <span className="text-2xl font-medium">
                      Nível {timerState.currentLevel}
                    </span>
                  </div>
                )}

                {/* Timer */}
                <div
                  className={`font-mono tabular-nums text-[10rem] font-bold leading-none tracking-tighter transition-colors duration-500 [@media(max-height:800px)]:text-[7rem] ${timerColor}`}
                >
                  {formattedTime}
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full max-w-xl overflow-hidden rounded-full bg-border-default">
                  <div
                    className="h-full rounded-full bg-accent-blue transition-all duration-1000 ease-linear"
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>

                {/* Blinds Info — fonte grande */}
                <div className="mt-4 flex flex-col items-center gap-3">
                  {/* Blinds e ante numa linha só cada um (whitespace-nowrap), com a fonte pelo tamanho do texto; se a
                      coluna for estreita demais para os dois lado a lado, o ante desce em vez de cortar */}
                  <div className="flex flex-wrap items-end justify-center gap-x-10 gap-y-3">
                    <div className="flex flex-col items-center">
                      <span className="text-2xl font-semibold uppercase tracking-wider text-text-secondary">
                        Blinds
                      </span>
                      <span
                        className={`whitespace-nowrap font-bold tabular-nums text-accent-blue ${blindsSizeClass(currentBlinds, BLINDS_SIZES)}`}
                        data-tv-blinds
                      >
                        {currentBlinds}
                      </span>
                    </div>
                    {timerState.ante > 0 && (
                      <div className="flex flex-col items-center">
                        <span className="text-2xl font-semibold uppercase tracking-wider text-text-secondary">
                          Ante
                        </span>
                        <span
                          className={`whitespace-nowrap font-bold tabular-nums text-accent-orange-deep ${blindsSizeClass(currentBlinds, ANTE_SIZES)}`}
                          data-tv-ante
                        >
                          {formatChips(timerState.ante)}
                        </span>
                      </div>
                    )}
                  </div>
                  {nextBlinds && (
                    <div className="flex flex-col items-center">
                      <span className="text-2xl font-semibold uppercase tracking-wider text-text-secondary">
                        Próximo
                      </span>
                      <span
                        className={`whitespace-nowrap font-semibold tabular-nums text-text-secondary ${blindsSizeClass(nextBlinds, NEXT_SIZES)}`}
                        data-tv-next
                      >
                        {nextBlinds}
                      </span>
                    </div>
                  )}

                  {/* PIX do dia: QR (copia e cola estático) + chave formatada e o tipo (SPEC-20261023-1218). A chave
                      passa pelo normalizador (até uma chave antiga sem +55 sai certa no QR); chave inválida → sem
                      card (QR errado é pior que nenhum) */}
                  {showMoney && pixCard && (
                    <div className="mt-4 flex items-center gap-5 rounded-xl border border-border-default bg-bg-card px-6 py-4">
                      <div className="shrink-0 rounded-lg bg-white p-2">
                        <QRCodeSVG
                          value={pixCard.payload}
                          size={140}
                          className="[@media(max-height:800px)]:h-24 [@media(max-height:800px)]:w-24"
                        />
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="text-lg font-semibold uppercase tracking-[0.2em] text-accent-green-deep">
                          PIX · {pixCard.typeLabel}
                        </span>
                        <span className="max-w-md break-all text-3xl font-bold text-text-primary">
                          {pixCard.display}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ==== Coluna direita: hora / fichas / intervalo / premiação ==== */}
          <aside className="flex min-h-0 flex-col gap-3">
            {/* Hora atual */}
            <div className="rounded-xl border border-border-default bg-bg-card p-4">
              <div className="mb-1 flex items-center gap-2 text-text-secondary">
                <Clock className="h-5 w-5 text-text-muted" />
                <span className="text-base font-medium uppercase tracking-wider">Hora</span>
              </div>
              <p className="font-mono text-6xl font-bold tabular-nums text-text-primary">
                {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
            </div>

            {/* Fichas */}
            <div className="rounded-xl border border-border-default bg-bg-card p-4">
              <div className="mb-1 flex items-center gap-2 text-text-secondary">
                <Coins className="h-5 w-5 text-text-muted" />
                <span className="text-base font-medium uppercase tracking-wider">Fichas em jogo</span>
              </div>
              <p className="text-5xl font-bold tabular-nums text-text-primary" data-tv-chips={totalChips}>
                {totalChips.toLocaleString('pt-BR')}
              </p>
              <p className="mt-1 text-xl text-text-secondary">
                Média por jogador:{' '}
                <span className="font-semibold tabular-nums text-accent-green-deep" data-tv-average={avgStack}>
                  {avgStack.toLocaleString('pt-BR')}
                </span>
              </p>
            </div>

            {/* Próximo intervalo */}
            <div className="rounded-xl border border-border-default bg-bg-card p-4">
              <div className="mb-1 flex items-center gap-2 text-text-secondary">
                <Hourglass className="h-5 w-5 text-text-muted" />
                <span className="text-base font-medium uppercase tracking-wider">Próximo intervalo</span>
              </div>
              <p className="font-mono text-5xl font-bold tabular-nums text-accent-gold-deep">
                {nextBreakText(timerState.isBreak, breakSeconds)}
              </p>
            </div>

            {/* Mesa: selo "Feito com Poker da Galera" + QR do site no canto inferior (no lugar da premiação) */}
            {qrBadgeInAside && (
              // Com o botão de tela cheia no canto (fora da tela cheia), o selo sobe para não ficar embaixo dele
              <div className={`mt-auto flex justify-end ${fullscreenButtonVisible ? 'pb-10' : ''}`} data-tv-site-badge>
                <PoweredByBadge variant="qr" qrSize={104} />
              </div>
            )}

            {/* Premiação por posição — o mais abaixo possível */}
            {showPrizes && (
            <div className="mt-auto flex min-h-0 flex-col rounded-xl border border-border-default bg-bg-card p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-text-secondary">
                  <Trophy className="h-5 w-5 text-accent-gold-deep" />
                  <span className="text-base font-medium uppercase tracking-wider">Premiação</span>
                </div>
                <span className="text-xl font-bold tabular-nums text-accent-green-deep">{formatCurrency(premiacao)}</span>
              </div>
              {/* Final da temporada (D8): discreto, embaixo da premiação — "caixinha R$ X (+ satélites R$ Z)" */}
              {isSeasonFinal(tournament) && compositionLine(tournament?.rankingPrizeTaken, tournament?.satellitePrizeMoney) && (
                <p className="-mt-1 mb-2 text-right text-sm tabular-nums text-text-secondary" data-tv-composition>
                  {compositionLine(tournament?.rankingPrizeTaken, tournament?.satellitePrizeMoney)}
                </p>
              )}
              <AutoScrollList className="min-h-0" anchorBottom>
                <div className="flex flex-col gap-1">
                  {prizesList.map((p) => {
                    const winner = eliminatedEntries.find((e) => e.finalPosition === p.position)
                    return (
                      <div
                        key={p.position}
                        className="flex items-center gap-2 rounded-lg bg-bg-tertiary px-2 py-2 text-xl"
                      >
                        <span className="w-12 shrink-0 font-bold tabular-nums text-accent-gold-deep">{p.position}º</span>
                        <span className="shrink-0 font-semibold tabular-nums text-accent-green-deep">
                          {formatCurrency(p.amount)}
                        </span>
                        {winner && (
                          <span className="min-w-0 flex-1 truncate text-right text-text-secondary">
                            {winner.displayName}
                          </span>
                        )}
                      </div>
                    )
                  })}
                  {prizesList.length === 0 && (
                    <p className="py-3 text-center text-base text-text-secondary">Sem premiação calculada</p>
                  )}
                </div>
              </AutoScrollList>
            </div>
            )}
          </aside>
        </div>
        )}

        {/* Clube: selo discreto no rodapé (nas duas visões); com o botão de tela cheia no canto, o selo dá espaço a ele */}
        {footerBadge && (
          <footer className={`flex justify-end px-6 pb-2 ${fullscreenButtonVisible ? 'pr-16' : ''}`}>
            <PoweredByBadge variant="discreta" className="text-sm" />
          </footer>
        )}
      </div>

      {/* Tela cheia sem teclado (SPEC-20261029-1720, D16): some ao entrar em tela cheia */}
      <FullscreenButton />
    </div>
  )
}
