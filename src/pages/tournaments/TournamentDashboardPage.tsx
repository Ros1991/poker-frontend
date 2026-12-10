import { useRef, useState } from 'react'
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Tv,
  Tablet,
  ArrowLeft,
  Play,
  Pause,
  Lock,
  XCircle,
  Pencil,
  UserCheck,
  UserPlus,
  Crosshair,
  History,
  RotateCcw,
  Globe,
  Trophy,
  Satellite,
} from 'lucide-react'
import * as tournamentsApi from '../../api/tournaments.api'
import * as entriesApi from '../../api/entries.api'
import * as costExtrasApi from '../../api/costExtras.api'
import * as timerApi from '../../api/timer.api'
import * as dealerAccessApi from '../../api/dealerAccess.api'
import * as playerLinkApi from '../../api/playerLink.api'
import { LINK_REQUESTS_KEY } from '../../api/playerLink.api'
import * as joinRequestsApi from '../../api/joinRequests.api'
import { JOIN_REQUESTS_KEY, RESERVATIONS_KEY } from '../../api/joinRequests.api'
import { useTimerQuery } from '../../hooks/useTimerQuery'
import { hasFeature, MY_PLAN_QUERY_KEY } from '../../hooks/usePlan'
import { usePlanGate } from '../../hooks/usePlanGate'
import { useTabScrollReset } from '../../hooks/useTabScrollReset'
import { PlanLock } from '../../components/plan'
import { PlanTabLock } from '../../components/layout/PlanTabLock'
import { TOURNAMENT_TABS, isTabLocked, parseTournamentTab } from '../../components/layout/navTabs'
import { useHomeGame } from '../../hooks/useHomeGame'
import type { TournamentTabKey } from '../../components/layout/navTabs'
import { useWebSocket } from '../../hooks/useWebSocket'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { DealerQrModal } from '../../components/tournament/DealerQrModal'
import { InvitePlayersModal } from '../../components/tournament/InvitePlayersModal'
import { LinkRequestCard } from '../../components/tournament/LinkRequestCard'
import { JoinRequestCard } from '../../components/tournament/JoinRequestCard'
import { ShareTournamentModal } from '../../components/tournament/ShareTournamentModal'
import { PrizeCompositionCard } from '../../components/tournament/PrizeCompositionCard'
import { SatelliteContributionCard } from '../../components/tournament/SatelliteContributionCard'
import { isSatellite, isSeasonFinal, satelliteBadge, SEASON_FINAL_BADGE } from '../../utils/seasonFinal'
import { HistorySheet } from '../../components/dealer/HistorySheet'
import { useTerminalActions } from '../../components/dealer/useTerminalActions'
import { apiErrorMessage, formatTime } from '../../components/dealer/terminalFormat'
import {
  TOURNAMENT_STATUS_LABELS,
  TOURNAMENT_STATUS_COLORS,
} from '../../constants/statuses'
import {
  ROUTES,
  dealerMiniTvPath,
  homeGameSectionPath,
  dealerTerminalPath,
  tournamentEditPath,
} from '../../constants/routes'
import { EntriesTab } from './tabs/EntriesTab'
import { TablesTab } from './tabs/TablesTab'
import { BlindsTab } from './tabs/BlindsTab'
import { PrizesTab } from './tabs/PrizesTab'
import { PaymentsTab } from './tabs/PaymentsTab'
import { CostExtrasTab } from './tabs/CostExtrasTab'
import { FinancialTab } from './tabs/FinancialTab'
import type { TournamentStatus } from '../../types/tournament.types'
import { isKnockout, KNOCKOUT_BADGES, knockoutTypeOf } from '../../utils/knockout'
import type { DealerRequest } from '../../types/display.types'
import type { PlanFeature } from '../../types/plan.types'

// Abas: TOURNAMENT_TABS (components/layout/navTabs.ts), a mesma definição da barra de baixo do celular. `feature`:
// recurso do plano pago que a aba exige (SPEC-20261023-1205). Sem ele no plano do DONO (`tournament.planFeatures`), a
// aba ganha o cadeado e mostra o PlanLock no lugar do conteúdo — e a aba nem monta, então as consultas dela (que dariam
// 402) não saem.

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

/**
 * Status que o selo do cabeçalho não mostra (SPEC-20261105-1708): torneio andando já se vê pelo relógio e pelo Pausar —
 * o "Iniciado" ao lado dos botões só repetia. Rascunho, "Rebuys Finalizados", Finalizado e Cancelado continuam com o selo.
 */
const STATUS_WITHOUT_BADGE: TournamentStatus[] = ['OpenForRegistration', 'InProgress']

/** 401/403/404: a consulta periódica dos pedidos do dealer não insiste */
function isAccessError(err: unknown): boolean {
  const status = (err as { response?: { status?: number } } | null)?.response?.status
  return status === 401 || status === 403 || status === 404
}

export function TournamentDashboardPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const gate = usePlanGate()
  const { homeGames } = useHomeGame()
  // Aba na URL (?tab=, SPEC-20261027-2132): a barra de baixo do celular, o voltar do navegador e o recarregar respeitam a
  // aba. Trocar de aba substitui a entrada do histórico (como no detalhe do home game)
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab: TournamentTabKey = parseTournamentTab(searchParams.get('tab'))
  const setActiveTab = (tab: TournamentTabKey) => setSearchParams({ tab }, { replace: true })
  // Trocar de aba (barra de baixo ou abas do topo) com a página rolada abre a aba nova do começo dela (revisão da onda 15)
  const tabContentRef = useRef<HTMLDivElement>(null)
  useTabScrollReset(activeTab, id, tabContentRef)
  const [dealerQrOpen, setDealerQrOpen] = useState(false)
  // "Convidar jogadores" (SPEC-20261108-1632): o QR/link do torneio para o "sou eu"
  const [inviteOpen, setInviteOpen] = useState(false)
  // "Divulgar" (SPEC-20261108-1639): torneio público, descrição, vagas, WhatsApp e o link /t/:slug
  const [shareOpen, setShareOpen] = useState(false)
  // Histórico do torneio no topo do painel (SPEC-20261105-1708; antes era uma alternância dentro da aba Jogadores)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [statusConfirm, setStatusConfirm] = useState<{
    status: TournamentStatus
    label: string
    message: string
  } | null>(null)

  const { data: tournament, isLoading: tournamentLoading } = useQuery({
    queryKey: ['tournament', id],
    queryFn: () => tournamentsApi.getById(id!),
    enabled: !!id,
  })
  // Quem gerencia o home game (dono, membro administrador ou Admin): só ele divulga o torneio e decide os pedidos de vaga
  // (revisão da SPEC-20261108-1639) — o mesmo canManage que o GET HomeGames devolve para as demais ações de gestão
  const canManage = !!tournament && (homeGames.find((h) => h.id === tournament.homeGameId)?.canManage ?? false)

  const { data: entries = [] } = useQuery({
    queryKey: ['entries', id],
    queryFn: () => entriesApi.getAll(id!),
    enabled: !!id,
  })

  // Recursos do plano do DONO do home game (SPEC-20261023-1205). Só decide com o torneio carregado:
  // antes disso nenhuma consulta de recurso pago sai (sem a feature ela daria 402 e abriria o modal).
  const planFeatures = tournament?.planFeatures
  const can = (feature: PlanFeature) => !!tournament && hasFeature(planFeatures, feature)
  const canCostExtras = can('CostExtras')
  const canDealerQr = can('DealerQr')
  const canFinancial = can('Financial')

  const { data: costExtras = [] } = useQuery({
    queryKey: ['costExtras', id],
    queryFn: () => costExtrasApi.getAll(id!),
    enabled: !!id && canCostExtras,
  })

  // Pedidos de acesso do dealer (SPEC-20261023-1208): consulta a cada 5 s enquanto a aba está
  // visível e o torneio não terminou; o banner no topo e o modal do QR usam a mesma lista.
  // Só com o terminal do dealer por QR no plano (DealerQr).
  const tournamentOver = tournament?.status === 'Finished' || tournament?.status === 'Cancelled'
  const { data: dealerRequests = [] } = useQuery({
    queryKey: ['dealer-requests', id],
    queryFn: () => dealerAccessApi.listRequests(id!),
    enabled: !!id && !!tournament && !tournamentOver && canDealerQr,
    // Sem acesso ao torneio (401/403/404) não adianta insistir; queda de rede continua tentando
    refetchInterval: (query) =>
      isAccessError(query.state.error) || document.visibilityState !== 'visible' ? false : 5000,
    retry: false,
  })
  // Pedidos de vínculo "sou eu" (SPEC-20261108-1632): a cada 5 s com a aba visível e o torneio carregado; só quem
  // gerencia recebe a lista (membro comum leva 403 e a consulta para). Os cards no topo e a janela do convite compartilham
  const { data: linkRequests = [] } = useQuery({
    queryKey: LINK_REQUESTS_KEY(id ?? ''),
    queryFn: () => playerLinkApi.listRequests(id!),
    enabled: !!id && !!tournament,
    refetchInterval: (query) =>
      isAccessError(query.state.error) || document.visibilityState !== 'visible' ? false : 5000,
    retry: false,
  })
  // Pedidos de vaga (SPEC-20261108-1639): só com o torneio público e para quem gerencia; a cada 5 s com a aba visível;
  // 403 inesperado para a consulta. Os cards no topo compartilham a chave com a aba Jogadores (fila de espera)
  const { data: joinOverview } = useQuery({
    queryKey: JOIN_REQUESTS_KEY(id ?? ''),
    queryFn: () => joinRequestsApi.getOverview(id!),
    enabled: !!id && !!tournament && canManage && (tournament.isPublic || !!tournament.publicSlug),
    refetchInterval: (query) =>
      isAccessError(query.state.error) || document.visibilityState !== 'visible' ? false : 5000,
    retry: false,
  })
  const joinRequests = joinOverview?.pending ?? []
  // "Desfazer" do Histórico do topo: o mesmo do terminal e da aba Jogadores (desfaz o item exato, toast e relê o que mudou)
  const historyActions = useTerminalActions(id ?? '', tournament)

  const pendingDealerRequests = dealerRequests.filter((r) => r.status === 'Pending')
  const connectedDealers = dealerRequests.filter((r) => r.status === 'Approved')

  const decideDealerMutation = useMutation({
    mutationFn: ({ action, request }: { action: 'approve' | 'reject'; request: DealerRequest }) =>
      action === 'approve'
        ? dealerAccessApi.approve(id!, request.id)
        : dealerAccessApi.reject(id!, request.id),
    onSuccess: (_data, { action, request }) => {
      toast.success(
        action === 'approve'
          ? `${request.name} autorizado como dealer.`
          : `Pedido de ${request.name} recusado.`,
      )
      void queryClient.invalidateQueries({ queryKey: ['dealer-requests', id] })
      void queryClient.invalidateQueries({ queryKey: ['dealer-access', id] })
    },
    onError: (err, { action }) => {
      toast.error(
        apiErrorMessage(
          err,
          action === 'approve' ? 'Não foi possível autorizar o dealer.' : 'Não foi possível recusar o pedido.',
        ),
      )
      // 400 (pedido venceu, QR revogado…): a lista do servidor já mudou
      void queryClient.invalidateQueries({ queryKey: ['dealer-requests', id] })
    },
  })
  const decidingDealerId = decideDealerMutation.isPending
    ? decideDealerMutation.variables?.request.id
    : undefined

  // Relógio (SPEC-20261030-1018): busca ao abrir o painel (também voltando do telão ou do terminal, com o relógio no cache)
  // e a cada 10 s; até a 1ª sincronização o "Timer" mostra --:-- e o Pausar/Retomar espera. Ao zerar, pergunta de novo
  const { timerState, formattedTime, synced: timerSynced, sync: syncTimer } = useTimerQuery(id)

  useWebSocket({
    tournamentId: id ?? '',
    enabled: !!id,
    onTimerUpdate: syncTimer,
    onEntryUpdate: () => {
      queryClient.invalidateQueries({ queryKey: ['entries', id] })
      // Reserva aprovada/removida/inscrita em outro aparelho (SPEC-20261108-1639)
      queryClient.invalidateQueries({ queryKey: RESERVATIONS_KEY(id ?? '') })
      queryClient.invalidateQueries({ queryKey: JOIN_REQUESTS_KEY(id ?? '') })
    },
    onTournamentUpdate: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] })
    },
    onEliminationUpdate: () => {
      queryClient.invalidateQueries({ queryKey: ['entries', id] })
      queryClient.invalidateQueries({ queryKey: ['tournament', id] })
    },
  })

  const pauseMutation = useMutation({
    mutationFn: () => timerApi.pause(id!),
    onSuccess: (data) => {
      syncTimer(data)
      queryClient.invalidateQueries({ queryKey: ['tournament', id] })
      toast.success('Timer pausado.')
    },
    onError: () => toast.error('Erro ao pausar.'),
  })

  const resumeMutation = useMutation({
    mutationFn: () => timerApi.resume(id!),
    onSuccess: (data) => {
      syncTimer(data)
      queryClient.invalidateQueries({ queryKey: ['tournament', id] })
      toast.success('Timer retomado.')
    },
    onError: () => toast.error('Erro ao retomar.'),
  })

  // "Trazer para o final" (SPEC-20261210-1358, D7): acúmulo novo do ranking soma à caixinha do final
  const bringAccumulatedMutation = useMutation({
    mutationFn: () => tournamentsApi.bringAccumulatedToFinal(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] })
      queryClient.invalidateQueries({ queryKey: ['rankings'] })
      queryClient.invalidateQueries({ queryKey: ['ranking'] })
      queryClient.invalidateQueries({ queryKey: ['prizes', id] })
      toast.success('Acúmulo trazido para a premiação do final.')
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Não foi possível trazer o acúmulo.')),
  })

  const updateStatusMutation = useMutation({
    mutationFn: (vars: { homeGameId: string; id: string; status: string }) =>
      tournamentsApi.updateStatus(vars.homeGameId, vars.id, vars.status),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['tournament', id] })
      queryClient.invalidateQueries({ queryKey: ['tournaments'] })
      queryClient.invalidateQueries({ queryKey: ['tournaments', vars.homeGameId] })
      // RT-03: o leaderboard do ranking depende do status do torneio (Finished)
      queryClient.invalidateQueries({ queryKey: ['ranking-leaderboard'] })
      queryClient.invalidateQueries({ queryKey: ['rankings'] })
      // SPEC-20261026-1907: cancelado sai da contagem de torneios do home game e devolve a vaga da semana do plano
      queryClient.invalidateQueries({ queryKey: ['homeGame', vars.homeGameId] })
      queryClient.invalidateQueries({ queryKey: ['homeGames'] })
      void queryClient.invalidateQueries({ queryKey: MY_PLAN_QUERY_KEY })
      toast.success('Status atualizado!')
      setStatusConfirm(null)
      // Se cancelou, voltar para a lista de torneios do home game
      if (vars.status === 'Cancelled') {
        navigate(homeGameSectionPath(vars.homeGameId, 'torneios'))
      }
    },
    onError: (err: unknown) => {
      // Mensagem do servidor (ex.: "Torneio finalizado não pode ser cancelado.")
      toast.error(apiErrorMessage(err, 'Erro ao atualizar status.'))
      // O status pode ter mudado por fora (ex.: finalizado sozinho na última eliminação): relê para as ações certas
      queryClient.invalidateQueries({ queryKey: ['tournament', id] })
    },
  })

  if (tournamentLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <LoadingSpinner size="lg" text="Carregando torneio..." />
      </div>
    )
  }

  if (!tournament) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4">
        <p className="text-text-secondary">Torneio não encontrado.</p>
        <Link to={ROUTES.INICIO} className="text-accent-blue hover:underline">
          Voltar ao Início
        </Link>
      </div>
    )
  }

  const statusColor =
    TOURNAMENT_STATUS_COLORS[tournament.status as TournamentStatus]
  const statusLabel =
    TOURNAMENT_STATUS_LABELS[tournament.status as TournamentStatus] ??
    tournament.status

  const activeEntries = entries.filter((e) => e.status === 'Active' || e.status === 'Registered')
  const showStatusBadge = !STATUS_WITHOUT_BADGE.includes(tournament.status as TournamentStatus)

  const activeTabFeature = TOURNAMENT_TABS.find((t) => t.key === activeTab)?.feature
  const activeTabLocked = !!activeTabFeature && !hasFeature(planFeatures, activeTabFeature)

  /**
   * Botões de status (SPEC-20261105-1708): sem "Encerrar Rebuys" (levava ao intervalo de acerto, que trava rebuy e add-on —
   * e não havia volta pela tela) e sem "Finalizar" (o torneio finaliza sozinho quando sobra um jogador). Quem já está no
   * intervalo de acerto volta para Em andamento (o servidor aceita BreakSettlement → InProgress).
   */
  function getStatusActions() {
    const actions: {
      label: string
      status: TournamentStatus
      icon: typeof Play
      variant: 'primary' | 'success' | 'danger' | 'secondary'
      message: string
    }[] = []

    switch (tournament!.status) {
      case 'Draft':
        actions.push({
          label: 'Iniciar Torneio',
          status: 'InProgress',
          icon: Play,
          variant: 'success',
          message: 'Deseja iniciar o torneio? O timer de blinds será iniciado. Inscrições continuam abertas.',
        })
        break
      case 'OpenForRegistration':
        actions.push({
          label: 'Iniciar Torneio',
          status: 'InProgress',
          icon: Play,
          variant: 'success',
          message: 'Deseja iniciar o torneio? O timer de blinds será iniciado.',
        })
        break
      case 'BreakSettlement':
        actions.push({
          label: 'Voltar para em andamento',
          status: 'InProgress',
          icon: RotateCcw,
          variant: 'primary',
          message:
            'Voltar o torneio para Em andamento? Rebuy e add-on voltam a valer dentro dos períodos da estrutura. Se o relógio estiver pausado, ele volta a andar.',
        })
        break
    }

    // Cancelar: em qualquer status antes de finalizar, inclusive no acerto (BreakSettlement). Finalizado não cancela
    // (SPEC-20261026-1907: o servidor recusa com 400 — cancelado não conta no limite semanal do plano).
    if (
      tournament!.status !== 'Cancelled' &&
      tournament!.status !== 'Finished'
    ) {
      actions.push({
        label: 'Cancelar torneio',
        status: 'Cancelled',
        icon: XCircle,
        variant: 'danger',
        message:
          'Deseja cancelar o torneio? Esta ação não pode ser desfeita.',
      })
    }

    return actions
  }

  const statusActions = getStatusActions()

  return (
    <div className="flex flex-col gap-4">
      {/* Pedidos de vaga aguardando (SPEC-20261108-1639): um card por pedido, com Aprovar (= reservar), Recusar e Conversar */}
      {joinRequests.length > 0 && (
        <div className="flex flex-col gap-2" data-join-requests>
          {joinRequests.map((request) => (
            <JoinRequestCard key={request.id} request={request} />
          ))}
        </div>
      )}

      {/* Pedidos de vínculo "sou eu" aguardando (SPEC-20261108-1632): um card por pedido, junto dos pedidos de dealer */}
      {linkRequests.length > 0 && (
        <div className="flex flex-col gap-2" data-link-requests>
          {linkRequests.map((request) => (
            <LinkRequestCard key={request.id} request={request} />
          ))}
        </div>
      )}

      {/* Pedidos de acesso do dealer aguardando autorização (um aviso por pedido; no máximo 5) */}
      {pendingDealerRequests.length > 0 && (
        <div className="flex flex-col gap-2">
          {pendingDealerRequests.map((request) => (
            <div
              key={request.id}
              className="flex flex-col gap-3 rounded-xl border border-accent-blue/30 bg-accent-blue-soft p-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg-card">
                  <UserCheck className="h-5 w-5 text-accent-blue" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-text-primary">
                    <span className="font-bold">{request.name}</span> quer entrar como dealer
                  </p>
                  <p className="text-xs tabular-nums text-text-secondary">
                    Pediu às {formatTime(request.requestedAt)} · o pedido vale por 15 min
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Button
                  variant="success"
                  className="min-h-[44px] sm:min-w-[120px]"
                  loading={
                    decidingDealerId === request.id && decideDealerMutation.variables?.action === 'approve'
                  }
                  disabled={decidingDealerId === request.id}
                  onClick={() => decideDealerMutation.mutate({ action: 'approve', request })}
                >
                  Autorizar
                </Button>
                <Button
                  variant="secondary"
                  className="min-h-[44px] sm:min-w-[120px]"
                  loading={
                    decidingDealerId === request.id && decideDealerMutation.variables?.action === 'reject'
                  }
                  disabled={decidingDealerId === request.id}
                  onClick={() => decideDealerMutation.mutate({ action: 'reject', request })}
                >
                  Recusar
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-border-default bg-bg-secondary p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Voltar: a seção Torneios do home game do torneio (SPEC-20261029-1724) */}
            <Link
              to={homeGameSectionPath(tournament.homeGameId, 'torneios')}
              aria-label="Voltar para Torneios"
              title="Voltar para Torneios"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-text-primary">
                {tournament.name}
              </h1>
              {/* Nome do clube; no Mesa não existe (o principal sem nome: displayName null — SPEC-20261029-1724) */}
              {homeGames.find((h) => h.id === tournament.homeGameId)?.displayName !== null && (
                <p className="text-sm text-text-secondary">
                  {tournament.homeGameName}
                </p>
              )}
              {/* Selos junto do nome, não ao lado dos botões (SPEC-20261105-1708): o status só quando diz algo que o
                  painel não mostra (sem o "Iniciado"), e o formato knockout (SPEC-20261026-1909) */}
              {(showStatusBadge || isKnockout(tournament) || isSeasonFinal(tournament) || isSatellite(tournament)) && (
                <div className="mt-1 flex flex-wrap items-center gap-2" data-dashboard-badges>
                  {showStatusBadge && (
                    <span data-tournament-status-badge={tournament.status}>
                      <Badge color={statusColor}>{statusLabel}</Badge>
                    </span>
                  )}
                  {/* Final da temporada (SPEC-20261210-1358): o selo com o ranking da temporada */}
                  {isSeasonFinal(tournament) && (
                    <Badge color="gold" className="gap-1">
                      <Trophy className="h-3.5 w-3.5" aria-hidden />
                      <span data-season-final-badge>
                        {SEASON_FINAL_BADGE}
                        {tournament.rankingName ? ` · ${tournament.rankingName}` : ''}
                      </span>
                    </Badge>
                  )}
                  {/* Satélite do final (SPEC-20261210-1359): o selo com o nome do final que recebe o aporte */}
                  {isSatellite(tournament) && (
                    <Badge color="gold" className="gap-1">
                      <Satellite className="h-3.5 w-3.5" aria-hidden />
                      <span data-satellite-badge>{satelliteBadge(tournament.seasonFinal?.name)}</span>
                    </Badge>
                  )}
                  {isKnockout(tournament) && (
                    <Badge color="purple" className="gap-1 tabular-nums">
                      <Crosshair className="h-3.5 w-3.5" aria-hidden />
                      <span data-knockout-badge={knockoutTypeOf(tournament)}>
                        {KNOCKOUT_BADGES[knockoutTypeOf(tournament)]} · bounty {formatCurrency(tournament.bountyAmount ?? 0)}
                      </span>
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap" data-dashboard-actions>
            {/* Editar até o intervalo de acerto (SPEC-20261103-1927): com o torneio andando, mudar valores recalcula o devido
                dos jogadores; finalizado e cancelado não se editam */}
            {!tournamentOver && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(tournamentEditPath(tournament.id))}
                data-tournament-edit
              >
                <Pencil className="h-4 w-4" />
                Editar
              </Button>
            )}
            {(tournament.status === 'InProgress' ||
              tournament.status === 'BreakSettlement' ||
              tournament.status === 'OpenForRegistration') && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  timerState.isRunning
                    ? pauseMutation.mutate()
                    : resumeMutation.mutate()
                }
                loading={pauseMutation.isPending || resumeMutation.isPending}
                // Sem a 1ª sincronização o estado é o padrão (parado): esperar evita "Retomar" com o relógio andando
                disabled={!timerSynced || pauseMutation.isPending || resumeMutation.isPending}
              >
                {timerState.isRunning ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Pausar
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Retomar
                  </>
                )}
              </Button>
            )}
            {/* Tudo o que foi feito no torneio, com desfazer — o mesmo Histórico do terminal (SPEC-20261105-1708) */}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setHistoryOpen(true)}
              data-dashboard-history
            >
              <History className="h-4 w-4" />
              Histórico
            </Button>
            {statusActions.map((action) => (
              <Button
                key={action.status}
                variant={action.variant}
                size="sm"
                data-status-action={action.status}
                onClick={() =>
                  setStatusConfirm({
                    status: action.status,
                    label: action.label,
                    message: action.message,
                  })
                }
              >
                <action.icon className="h-4 w-4" />
                {action.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Stats Row */}
        <div
          className={`grid grid-cols-2 gap-3 sm:grid-cols-4 ${canFinancial ? 'lg:grid-cols-6' : ''}`}
        >
          <div className="rounded-lg bg-bg-primary p-3">
            <p className="text-xs text-text-secondary">Timer</p>
            <p className="text-xl font-mono font-bold text-text-primary tabular-nums" data-dashboard-timer>
              {formattedTime}
            </p>
          </div>
          <div className="rounded-lg bg-bg-primary p-3">
            <p className="text-xs text-text-secondary">Jogadores</p>
            <p className="text-xl font-bold text-text-primary tabular-nums">
              {activeEntries.length}/{tournament.totalEntries}
            </p>
          </div>
          <div className="rounded-lg bg-bg-primary p-3">
            <p className="text-xs text-text-secondary">Rebuys</p>
            <p className="text-xl font-bold text-text-primary tabular-nums">
              {tournament.totalRebuys}
            </p>
          </div>
          <div className="rounded-lg bg-bg-primary p-3">
            <p className="text-xs text-text-secondary">Add-ons</p>
            <p className="text-xl font-bold text-text-primary tabular-nums">
              {tournament.totalAddons}
            </p>
          </div>
          {canFinancial && (() => {
            // Total = soma de tudo que todos tem a pagar e receber (totalDue de todas as entries)
            const totalGeral = entries.reduce((sum, e) => sum + (e.totalDue ?? 0), 0)
            // Custos = soma do amount de todos os custos extras
            const totalCustos = costExtras.reduce((sum, c) => sum + (c.amount ?? 0), 0)
            // Premiação = total geral + dinheiro de fora − custos − bounties (SPEC-20261026-1909: bounty fica à parte do
            // prize pool; SPEC-20261210-1358: a caixinha do ranking e os aportes de satélites entram no final)
            const bounties = isKnockout(tournament) ? (tournament.totalBounties ?? 0) : 0
            const premiacao = totalGeral + (tournament.extraPrizeMoney ?? 0) - totalCustos - bounties
            return (
              <>
                <div className="rounded-lg bg-bg-primary p-3">
                  <p className="text-xs text-text-secondary">Premiação</p>
                  {/* Com custo fixo (custos padrão da estrutura, SPEC-20261023-1215) o líquido começa negativo:
                      em vermelho, nunca em verde (o telão mostra 0; aqui fica o valor real) */}
                  <p
                    className={`text-xl font-bold tabular-nums ${premiacao < 0 ? 'text-accent-red-deep' : 'text-accent-green-deep'}`}
                    data-dashboard-prize
                  >
                    {formatCurrency(premiacao)}
                  </p>
                  {isKnockout(tournament) && (
                    <p className="text-xs tabular-nums text-accent-purple-deep" data-header-bounties>
                      + {formatCurrency(bounties)} em bounties
                    </p>
                  )}
                </div>
                <div className="rounded-lg bg-bg-primary p-3">
                  <p className="text-xs text-text-secondary">Total</p>
                  <p className="text-xl font-bold text-accent-blue tabular-nums">
                    {formatCurrency(totalGeral)}
                  </p>
                </div>
              </>
            )
          })()}
        </div>

        {/* Composição da premiação do final (SPEC-20261210-1358): caixinha + inscrições − despesas = total, com o "Trazer
            para o final" quando o ranking acumulou de novo depois da transferência. Só com Rankings no plano do dono */}
        {isSeasonFinal(tournament) && can('Rankings') && (
          <PrizeCompositionCard
            tournament={tournament}
            variant="panel"
            canBring={canManage && !tournamentOver}
            onBring={() => bringAccumulatedMutation.mutate()}
            bringing={bringAccumulatedMutation.isPending}
          />
        )}

        {/* Satélite do final (SPEC-20261210-1359): o final que recebe e o aporte previsto (ou enviado, depois de finalizado) */}
        {isSatellite(tournament) && can('Rankings') && <SatelliteContributionCard tournament={tournament} variant="panel" />}

        {/* Botões "Telão" e "Dealer" (SPEC-20261027-2132; antes "TV Display" e "Terminal do dealer"): 44 px (toque à mesa)
            e, no celular, lado a lado em duas colunas iguais (mesma linha a 320 px); do sm para cima, como antes. O do dealer é a
            única porta para o terminal e para o QR que o dealer escaneia (DL4), então é secondary — com borda, cara de ação.
            O aria-label diz o que cada um faz. O "Telão" (antes "TV", SPEC-20261029-1721, D6) abre o telão no celular nesta
            mesma aba; a TV da casa entra só pelo QR em /tv (a rota /tv/:id continua existindo, sem link aqui). */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <Link to={dealerMiniTvPath(tournament.id)}>
            <Button
              variant="gold"
              aria-label="Abrir o telão no celular"
              title="No celular ou numa tela ao lado; a TV da casa entra pelo QR em /tv"
              className="flex w-full px-2 sm:inline-flex sm:w-auto sm:px-4"
            >
              <Tv className="h-4 w-4" />
              Telão
            </Button>
          </Link>
          {/* Um botão só para o dealer (SPEC-20261023-1216, DL4): abre o QR para o dealer escanear
              (com "Abrir o terminal aqui" dentro); torneio encerrado abre o terminal direto; plano
              sem DealerQr fica com o cadeado. */}
          {!canDealerQr ? (
            <Button
              variant="secondary"
              onClick={() =>
                gate.openFeature('DealerQr', {
                  currentPlan: tournament.ownerPlan ?? null,
                  homeGameName: tournament.homeGameName,
                })
              }
              title="Recurso de plano pago"
              aria-label="Terminal do dealer (recurso de plano pago)"
              className="flex w-full px-2 sm:inline-flex sm:w-auto sm:px-4"
            >
              <Lock className="h-4 w-4 text-accent-gold-deep" />
              Dealer
            </Button>
          ) : tournamentOver ? (
            <Link to={dealerTerminalPath(tournament.id)} target="_blank">
              <Button variant="secondary" aria-label="Terminal do dealer" className="flex w-full px-2 sm:inline-flex sm:w-auto sm:px-4">
                <Tablet className="h-4 w-4" />
                Dealer
              </Button>
            </Link>
          ) : (
            <Button
              variant="secondary"
              onClick={() => setDealerQrOpen(true)}
              aria-label={`Terminal do dealer${connectedDealers.length > 0 ? ` (${connectedDealers.length} ${connectedDealers.length === 1 ? 'conectado' : 'conectados'})` : ''}`}
              className="flex w-full px-2 sm:inline-flex sm:w-auto sm:px-4"
            >
              <Tablet className="h-4 w-4" />
              Dealer
              {/* No celular só o número (cabe na meia linha); do sm para cima, "N conectado(s)" como antes */}
              {connectedDealers.length > 0 && (
                <Badge color="green">
                  <span className="sm:hidden">{connectedDealers.length}</span>
                  <span className="hidden sm:inline">
                    {connectedDealers.length} {connectedDealers.length === 1 ? 'conectado' : 'conectados'}
                  </span>
                </Badge>
              )}
            </Button>
          )}
          {/* Convidar jogadores (SPEC-20261108-1632): o QR/link do "sou eu"; no celular ocupa a linha de baixo inteira.
              Torneio encerrado não convida (o servidor recusa) — o botão some. */}
          {!tournamentOver && (
            <Button
              variant="secondary"
              onClick={() => setInviteOpen(true)}
              aria-label={`Convidar jogadores${linkRequests.length > 0 ? ` (${linkRequests.length} ${linkRequests.length === 1 ? 'pedido' : 'pedidos'})` : ''}`}
              title="QR para os jogadores entrarem na conta e dizerem quem são na lista"
              className="col-span-2 flex w-full px-2 sm:col-span-1 sm:inline-flex sm:w-auto sm:px-4"
              data-invite-button
            >
              <UserPlus className="h-4 w-4" />
              Convidar jogadores
              {linkRequests.length > 0 && <Badge color="blue">{linkRequests.length}</Badge>}
            </Button>
          )}
          {/* Divulgar (SPEC-20261108-1639): torneio público, link /t/:slug, vagas e os pedidos de vaga. Cancelado não divulga;
              só quem gerencia o home game vê o botão (o servidor também recusa o membro comum) */}
          {canManage && tournament.status !== 'Cancelled' && (
            <Button
              variant={tournament.isPublic ? 'secondary' : 'gold'}
              onClick={() => setShareOpen(true)}
              aria-label={`Divulgar torneio${tournament.isPublic ? ' (público)' : ''}${joinRequests.length > 0 ? ` (${joinRequests.length} ${joinRequests.length === 1 ? 'pedido de vaga' : 'pedidos de vaga'})` : ''}`}
              title={tournament.isPublic ? 'Torneio público: link, vagas e pedidos' : 'Tornar o torneio público e divulgar o link'}
              className="col-span-2 flex w-full px-2 sm:col-span-1 sm:inline-flex sm:w-auto sm:px-4"
              data-share-button
              data-share-public={tournament.isPublic ? 'true' : 'false'}
            >
              <Globe className="h-4 w-4" />
              Divulgar
              {tournament.isPublic && <Badge color="green">Público</Badge>}
              {joinRequests.length > 0 && <Badge color="gold">{joinRequests.length}</Badge>}
            </Button>
          )}
        </div>
        {canManage && tournament.status !== 'Cancelled' && <ShareTournamentModal isOpen={shareOpen} onClose={() => setShareOpen(false)} tournament={tournament} />}
        {canDealerQr && !tournamentOver && (
          <DealerQrModal
            isOpen={dealerQrOpen}
            onClose={() => setDealerQrOpen(false)}
            tournamentId={tournament.id}
            tournamentName={tournament.name}
          />
        )}
        {!tournamentOver && (
          <InvitePlayersModal
            isOpen={inviteOpen}
            onClose={() => setInviteOpen(false)}
            tournamentId={tournament.id}
            tournamentName={tournament.name}
          />
        )}
      </div>

      {/* Abas do topo só no computador (lg+): no celular a navegação é a barra de baixo (SPEC-20261027-2132) */}
      <div className="hidden overflow-x-auto border-b border-border-default -mx-4 px-4 lg:mx-0 lg:flex lg:px-0">
        {TOURNAMENT_TABS.map((tab) => {
          const locked = isTabLocked(tab, planFeatures)
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors min-h-[44px] ${
                activeTab === tab.key
                  ? 'border-accent-blue text-accent-blue'
                  : 'border-transparent text-text-secondary hover:text-text-primary'
              }`}
              title={locked ? 'Recurso de plano pago' : undefined}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {locked && <PlanTabLock />}
            </button>
          )
        })}
      </div>

      {/* Tab Content (data-tab-content: começo da aba aberta — os prints do manual rolam até aqui no celular, e a troca de
          aba com a página rolada volta para cá: useTabScrollReset) */}
      <div ref={tabContentRef} className="rounded-xl border border-border-default bg-bg-secondary p-4 lg:p-6" data-tab-content={activeTab}>
        {activeTabLocked && activeTabFeature ? (
          <PlanLock
            feature={activeTabFeature}
            currentPlan={tournament.ownerPlan ?? null}
            homeGameName={tournament.homeGameName}
            className="my-4"
          />
        ) : (
        <>
        {activeTab === 'jogadores' && (
          <EntriesTab tournament={tournament} entries={entries} />
        )}
        {activeTab === 'mesas' && <TablesTab tournament={tournament} />}
        {activeTab === 'blinds' && (
          <BlindsTab
            tournament={tournament}
            timerState={timerState}
            syncFromServer={syncTimer}
            timerSynced={timerSynced}
          />
        )}
        {activeTab === 'premiacao' && (
          <PrizesTab tournament={tournament} entries={entries} />
        )}
        {activeTab === 'pagamentos' && (
          <PaymentsTab tournament={tournament} entries={entries} />
        )}
        {activeTab === 'custos' && (
          <CostExtrasTab tournament={tournament} />
        )}
        {activeTab === 'financeiro' && (
          <FinancialTab tournament={tournament} entries={entries} />
        )}
        </>
        )}
      </div>

      {/* Histórico do topo: tela cheia com busca e desfazer, como no terminal; no computador a lista fica centralizada */}
      <HistorySheet
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        tournamentId={tournament.id}
        onUndo={historyActions.undoItem}
        paymentsLocked={!can('Payments')}
        entries={entries}
        centered
      />

      {/* Status change confirm dialog */}
      <ConfirmDialog
        isOpen={!!statusConfirm}
        onClose={() => setStatusConfirm(null)}
        onConfirm={() => {
          if (statusConfirm && id && tournament) {
            updateStatusMutation.mutate({
              homeGameId: tournament.homeGameId,
              id,
              status: statusConfirm.status,
            })
          }
        }}
        title={statusConfirm?.label ?? ''}
        message={statusConfirm?.message ?? ''}
        confirmLabel={statusConfirm?.label ?? 'Confirmar'}
        // Cancelar o torneio: o botão que só fecha vira 'Voltar' (dois 'Cancelar' no mesmo diálogo confundiam)
        cancelLabel={statusConfirm?.status === 'Cancelled' ? 'Voltar' : 'Cancelar'}
        variant={
          statusConfirm?.status === 'Cancelled' ? 'danger' : 'warning'
        }
        loading={updateStatusMutation.isPending}
      />
    </div>
  )
}
