import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Crown,
  LayoutDashboard,
  Lightbulb,
  Link2,
  Loader2,
  MapPin,
  Plus,
  Radio,
  Smartphone,
  Spade,
  Tablet,
  Ticket,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import * as inicioApi from '../../api/inicio.api'
import { INICIO_QUERY_KEY } from '../../api/inicio.api'
import { Badge } from '../../components/ui/Badge'
import { NewTournamentButton } from '../../components/tournament/NewTournamentButton'
import { LinkRequestCard } from '../../components/tournament/LinkRequestCard'
import { JoinRequestCard } from '../../components/tournament/JoinRequestCard'
import { useAuth } from '../../hooks/useAuth'
import { useHomeGame } from '../../hooks/useHomeGame'
import { usePlan, MY_PLAN_QUERY_KEY } from '../../hooks/usePlan'
import { useMePlayer } from '../../hooks/useMePlayer'
import { TOURNAMENT_STATUS_COLORS, TOURNAMENT_STATUS_LABELS } from '../../constants/statuses'
import {
  ROUTES,
  dealerMiniTvPath,
  dealerTerminalPath,
  homeGameSectionPath,
  myTournamentLivePath,
  tournamentDashboardPath,
} from '../../constants/routes'
import { cn } from '../../utils/cn'
import { CARD_CONTROLS, CARD_LINK } from '../../utils/cardClick'
import type { BadgeColor } from '../../components/ui/Badge'
import type { HomeGame } from '../../types/homeGame.types'
import type { Inicio, InicioHomeGame, InicioLiveTournament, InicioTournament } from '../../types/inicio.types'
import type { MePlayerSummary, MyTournament } from '../../types/mePlayer.types'
import { HomeGameFormModal } from '../home-games/HomeGameFormModal'
import { PlayedWithSection } from './PlayedWithSection'
import { FriendRequestsSection } from './FriendRequestsSection'
import { NearbyTournamentsSection } from './NearbyTournamentsSection'
import { MyTournamentRow } from '../me/MyTournamentRow'
import { UpcomingTournaments } from '../me/UpcomingTournaments'
import { PlayerEmailHint, PlayerNextTournament, PlayerRankingPositions, PlayerStats } from '../me/PlayerSummaryParts'
import { isStillPlaying, resultText } from '../me/myTournamentFormat'

// ------------------------------------------------------------------ apoio

const linkButton = (variant: 'primary' | 'secondary' | 'ghost' = 'secondary') =>
  cn(
    'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary',
    variant === 'primary' && 'bg-accent-blue text-white hover:bg-accent-blue-hover',
    variant === 'secondary' && 'border border-border-input bg-bg-card text-text-primary hover:bg-bg-tertiary',
    variant === 'ghost' && 'text-accent-blue hover:bg-accent-blue-soft',
  )

function formatDay(iso: string): string {
  try {
    const d = new Date(iso)
    const day = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).format(d)
    const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(d)
    return `${day} · ${time}`
  } catch {
    return iso
  }
}

function firstName(name: string | undefined): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? ''
}

function plural(n: number, one: string, many: string) {
  return n === 1 ? `1 ${one}` : `${n} ${many}`
}

/** Nome do home game para a tela: o nome do clube; no principal de dono Mesa, o nome da conta */
function labelOf(hg: InicioHomeGame, myName: string): string {
  if (hg.displayName) return hg.displayName
  return hg.isOwner ? myName : hg.ownerName ?? hg.name
}

function liveState(t: InicioLiveTournament): { label: string; color: BadgeColor } {
  if (t.status === 'BreakSettlement') return { label: TOURNAMENT_STATUS_LABELS.BreakSettlement, color: 'yellow' }
  if (!t.currentLevel) return { label: 'Aguardando o relógio', color: 'gray' }
  return t.isTimerRunning ? { label: 'Em andamento', color: 'green' } : { label: 'Pausado', color: 'yellow' }
}

/**
 * Aviso dispensável "Complete o endereço do clube" (SPEC-20261108-1634, decisão 6): dispensado por 7 dias, guardado por
 * conta e home game neste navegador
 */
const ADDRESS_TIP_DAYS = 7
const addressTipKey = (userId: string, homeGameId: string) => `poker_dica_endereco:${userId}:${homeGameId}`
function readAddressTipDismissed(userId: string | undefined, homeGameId: string | null | undefined): boolean {
  if (!userId || !homeGameId) return false
  try {
    const until = Number(localStorage.getItem(addressTipKey(userId, homeGameId)) ?? 0)
    return Number.isFinite(until) && until > Date.now()
  } catch {
    return false
  }
}
function dismissAddressTip(userId: string, homeGameId: string) {
  try {
    localStorage.setItem(addressTipKey(userId, homeGameId), String(Date.now() + ADDRESS_TIP_DAYS * 24 * 3600_000))
  } catch {
    // sem armazenamento: some só até recarregar
  }
}

/** Dica dispensável "Dê um nome ao seu clube" (guardada por conta neste navegador) */
const tipKey = (userId: string, homeGameId: string) => `poker_dica_nome_clube:${userId}:${homeGameId}`
function readTipDismissed(userId: string | undefined, homeGameId: string | null): boolean {
  if (!userId || !homeGameId) return false
  try {
    return localStorage.getItem(tipKey(userId, homeGameId)) === '1'
  } catch {
    return false
  }
}

function Section({
  title,
  icon: Icon,
  action,
  children,
  id,
}: {
  title: string
  icon: typeof Trophy
  action?: ReactNode
  children: ReactNode
  id: string
}) {
  return (
    <section aria-labelledby={`inicio-${id}`} data-inicio-section={id} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`inicio-${id}`} className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <Icon className="h-5 w-5 text-text-secondary" aria-hidden />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

// ------------------------------------------------------------------ página

interface InicioPageProps {
  /** `/home-games/new` (só a Liga): o Início com o modal "Novo home game" aberto */
  createHomeGame?: boolean
}

/**
 * Início da conta (SPEC-20261029-1724, D7): a porta de entrada de quem está logado (`/`, o login, o cadastro
 * confirmado e as boas-vindas caem aqui). Diz o que está acontecendo agora:
 * - saudação e o plano (selo + Meu plano);
 * - Agora: torneios iniciados dos home games que a conta acessa, com Painel, Telão no celular (SPEC-20261029-1721) e
 *   Terminal do dealer — o cartão inteiro abre o painel (SPEC-20261103-1928);
 * - Mesa e Clube: Meus torneios (os 5 últimos + Novo torneio); Liga: um cartão por home game, com Criar home game;
 * - Clubes em que você participa (membro do clube de outra pessoa);
 * - os cartões de clube (os home games da Liga e os clubes de que a conta participa) têm só o nome — e o dono, quando é
 *   de outra pessoa —, sem o último/próximo torneio, e abrem o clube (SPEC-20261103-1928);
 * - no Clube/Liga, enquanto o nome do clube é o padrão, a dica dispensável "Dê um nome ao seu clube em Configurações";
 * - Como jogador (SPEC-20261029-1726, `GET me/player`): os números de quem joga, os 5 últimos torneios e "Ver todos" →
 *   /meus-torneios; sem nenhuma inscrição vinculada, a dica de pedir ao organizador para cadastrar o e-mail da conta. O
 *   torneio acontecendo em que a conta está inscrita entra em Agora com "Acompanhar" (no cartão de quem organiza, se ele
 *   já está lá). Vem antes de "Meus torneios" quando a conta joga em algum lugar ou ainda não organizou nenhum torneio.
 * O resto vem de `GET me/inicio`.
 */
export function InicioPage({ createHomeGame = false }: InicioPageProps) {
  const { user } = useAuth()
  const { myPlan } = usePlan()
  const { refreshHomeGames } = useHomeGame()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const player = useMePlayer({ refetchOnMount: 'always' })
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [...INICIO_QUERY_KEY, user?.id ?? 'anon'],
    queryFn: inicioApi.getInicio,
    enabled: !!user?.id,
    refetchOnMount: 'always',
    // "Agora" acompanha o torneio que começou ou acabou sem precisar recarregar
    refetchInterval: 60_000,
  })

  const [tipDismissedFor, setTipDismissedFor] = useState<string | null>(null)
  const [addressTipDismissedFor, setAddressTipDismissedFor] = useState<string | null>(null)

  // Criar home game só existe na Liga: quem chega aqui por link sem ser Liga fica no Início
  const isLiga = data?.homeGamesVisible ?? myPlan?.limits.homeGamesVisible
  if (createHomeGame && isLiga === false) return <Navigate to={ROUTES.INICIO} replace />

  async function created(homeGame: HomeGame) {
    await refreshHomeGames()
    void queryClient.invalidateQueries({ queryKey: INICIO_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: MY_PLAN_QUERY_KEY })
    navigate(homeGameSectionPath(homeGame.id, 'torneios'), { replace: true })
  }

  const myName = user?.name ?? ''
  const plan = data?.plan ?? myPlan?.effectivePlan ?? user?.effectivePlan ?? user?.plan

  return (
    <div className="mx-auto max-w-5xl space-y-8" data-inicio>
      {/* Saudação + plano */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-text-primary">Olá, {firstName(myName) || 'bem-vindo'}!</h1>
          <p className="mt-1 text-sm text-text-secondary">O que está acontecendo nos seus torneios.</p>
        </div>
        <Link to={ROUTES.MY_PLAN} className={cn(linkButton('secondary'), 'shrink-0')} data-inicio-plan>
          <Crown className="h-4 w-4 text-accent-gold-deep" aria-hidden />
          Meu plano
          {plan && <Badge color={plan === 'Mesa' ? 'gray' : 'gold'}>{plan}</Badge>}
        </Link>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-text-muted" />
        </div>
      )}

      {isError && !isLoading && (
        <div className="rounded-xl border border-border-default bg-bg-secondary p-6 text-center">
          <p className="text-text-secondary">Não foi possível carregar o Início.</p>
          <button type="button" onClick={() => refetch()} className={cn(linkButton('secondary'), 'mt-3')}>
            Tentar de novo
          </button>
        </div>
      )}

      {data && (
        <InicioContent
          data={data}
          player={player.data}
          myName={myName}
          userId={user?.id}
          addressTipDismissed={(id) => addressTipDismissedFor === id || readAddressTipDismissed(user?.id, id)}
          onDismissAddressTip={(id) => {
            if (user?.id) dismissAddressTip(user.id, id)
            setAddressTipDismissedFor(id)
          }}
          tipDismissed={tipDismissedFor === data.primaryHomeGameId || readTipDismissed(user?.id, data.primaryHomeGameId)}
          onDismissTip={() => {
            if (!user?.id || !data.primaryHomeGameId) return
            try {
              localStorage.setItem(tipKey(user.id, data.primaryHomeGameId), '1')
            } catch {
              // sem armazenamento: some só até recarregar
            }
            setTipDismissedFor(data.primaryHomeGameId)
          }}
        />
      )}

      <HomeGameFormModal
        isOpen={createHomeGame && isLiga === true}
        onClose={() => navigate(ROUTES.INICIO, { replace: true })}
        onSuccess={(homeGame) => void created(homeGame)}
      />
    </div>
  )
}

function InicioContent({
  data,
  player,
  myName,
  userId,
  tipDismissed,
  onDismissTip,
  addressTipDismissed,
  onDismissAddressTip,
}: {
  data: Inicio
  /** Resumo de quem joga (`GET me/player`); undefined enquanto carrega */
  player: MePlayerSummary | undefined
  myName: string
  userId: string | undefined
  tipDismissed: boolean
  onDismissTip: () => void
  /** O aviso "Complete o endereço" deste home game foi dispensado (7 dias) */
  addressTipDismissed: (homeGameId: string) => boolean
  onDismissAddressTip: (homeGameId: string) => void
}) {
  const owned = data.homeGames.filter((h) => h.isOwner)
  const others = data.homeGames.filter((h) => !h.isOwner)
  const primary = owned.find((h) => h.isPrimary) ?? null
  // Vários home games da conta (Liga, ou ex-Liga rebaixada que ficou com os extras): um cartão por home game
  const perHomeGame = data.homeGamesVisible || owned.length > 1
  const showsHomeGames = data.homeGamesVisible || data.homeGames.length > 1
  const showTip = !tipDismissed && data.plan !== 'Mesa' && !!primary?.isNameDefault
  // Endereço (SPEC-20261108-1634): o primeiro home game que a conta gerencia e ainda não tem CEP/cidade — o principal
  // dela à frente. No Mesa o endereço fica no Meu perfil ("Onde você joga"); no Clube/Liga, em Configurações.
  const addressMissing =
    data.homeGames.find((h) => h.canManage && !h.hasAddress && h.isOwner && h.isPrimary) ??
    data.homeGames.find((h) => h.canManage && !h.hasAddress) ??
    null
  const showAddressTip = !!addressMissing && !addressTipDismissed(addressMissing.id)
  const addressTipInProfile = !!addressMissing && addressMissing.isOwner && addressMissing.isPrimary && addressMissing.ownerPlan === 'Mesa'

  // Como jogador: torneios acontecendo em que a conta está inscrita — no cartão de quem organiza (se já está em Agora)
  // ou num cartão só de jogador
  const playerLive = player?.live ?? []
  const followIds = new Set(playerLive.map((t) => t.tournamentId))
  const managedIds = new Set(data.live.map((t) => t.id))
  const playerOnlyLive = playerLive.filter((t) => !managedIds.has(t.tournamentId))
  const playsSomewhere = (player?.tournamentCount ?? 0) > 0
  const organizesNothing = owned.every((h) => h.tournamentCount === 0)
  const playerFirst = playsSomewhere || organizesNothing
  const asPlayer = player && <AsPlayerSection player={player} />

  return (
    <>
      {showTip && primary && (
        <div
          className="flex items-start gap-3 rounded-xl border border-accent-gold/40 bg-accent-gold-soft p-4"
          data-inicio-tip="nome-do-clube"
        >
          <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-accent-gold-deep" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text-primary">Dê um nome ao seu clube em Configurações</p>
            <p className="mt-0.5 text-sm text-text-secondary">
              Hoje ele se chama “{primary.name}”. O nome aparece no ranking público e na lista de torneios do telão.
            </p>
            <Link
              to={homeGameSectionPath(primary.id, 'configuracoes')}
              className="mt-2 inline-flex min-h-[36px] items-center gap-1 text-sm font-medium text-accent-blue hover:underline"
            >
              Abrir Configurações
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <button
            type="button"
            onClick={onDismissTip}
            aria-label="Dispensar a dica"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {showAddressTip && addressMissing && (
        <div
          className="flex items-start gap-3 rounded-xl border border-accent-blue/40 bg-accent-blue-soft p-4"
          data-inicio-tip="endereco"
        >
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text-primary">Complete o endereço do clube</p>
            <p className="mt-0.5 text-sm text-text-secondary">
              Com o CEP e o número{showsHomeGames && !addressTipInProfile ? ` de “${labelOf(addressMissing, myName)}”` : ''}, o clube entra no mapa e
              os seus torneios podem aparecer para quem joga por perto.
            </p>
            <Link
              to={addressTipInProfile ? `${ROUTES.MY_PROFILE}#onde-voce-joga` : homeGameSectionPath(addressMissing.id, 'configuracoes')}
              className="mt-2 inline-flex min-h-[36px] items-center gap-1 text-sm font-medium text-accent-blue hover:underline"
              data-inicio-address-link
            >
              {addressTipInProfile ? 'Abrir Meu perfil' : 'Abrir Configurações'}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <button
            type="button"
            onClick={() => onDismissAddressTip(addressMissing.id)}
            aria-label="Dispensar o aviso do endereço"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pedidos de amizade recebidos (SPEC-20261108-1637): aceita/recusa daqui mesmo; some sem pedidos */}
      <FriendRequestsSection />

      {/* Pedidos de vaga (SPEC-20261108-1639) nos torneios públicos dos home games que a conta gerencia: aprova/recusa aqui */}
      {(data.joinRequests?.length ?? 0) > 0 && (
        <Section
          id="pedidos-de-vaga"
          title={`${data.joinRequests.length} ${data.joinRequests.length === 1 ? 'pedido de vaga' : 'pedidos de vaga'}`}
          icon={Ticket}
        >
          <div className="flex flex-col gap-2" data-inicio-join-requests>
            {data.joinRequests.map((request) => (
              <JoinRequestCard
                key={request.id}
                request={request}
                context={request.homeGameName ? `${request.tournamentName} · ${request.homeGameName}` : request.tournamentName}
              />
            ))}
          </div>
        </Section>
      )}

      {/* Pedidos de vínculo "sou eu" (SPEC-20261108-1632) nos home games que a conta gerencia: aprova/recusa daqui mesmo */}
      {data.linkRequests.length > 0 && (
        <Section
          id="pedidos-de-vinculo"
          title={`${data.linkRequests.length} ${data.linkRequests.length === 1 ? 'pedido de vínculo' : 'pedidos de vínculo'}`}
          icon={Link2}
        >
          <div className="flex flex-col gap-2" data-inicio-link-requests>
            {data.linkRequests.map((request) => (
              <LinkRequestCard
                key={request.id}
                request={request}
                context={request.homeGameName ? `${request.tournamentName} · ${request.homeGameName}` : request.tournamentName}
              />
            ))}
          </div>
        </Section>
      )}

      {/* Agora */}
      <Section id="agora" title="Agora" icon={Radio}>
        {data.live.length === 0 && playerOnlyLive.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-6 text-center text-sm text-text-secondary">
            Nenhum torneio em andamento agora.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {data.live.map((t) => (
              <LiveCard
                key={t.id}
                tournament={t}
                showHomeGame={showsHomeGames}
                myName={myName}
                follow={followIds.has(t.id)}
              />
            ))}
            {playerOnlyLive.map((t) => (
              <PlayerLiveCard key={t.tournamentId} tournament={t} />
            ))}
          </div>
        )}
      </Section>

      {playerFirst && asPlayer}

      {/* Torneios públicos perto da cidade do perfil (SPEC-20261108-1639): os 3 próximos; o Início não pede a localização */}
      <NearbyTournamentsSection />

      {/* Mesa e Clube: Meus torneios; Liga: um cartão por home game */}
      {perHomeGame ? (
        <Section
          id="home-games"
          title="Seus home games"
          icon={LayoutDashboard}
          action={
            data.homeGamesVisible &&
            (owned.length < data.maxOwnedHomeGames ? (
              <Link to={ROUTES.HOME_GAME_NEW} className={linkButton('primary')} data-inicio-create-home-game>
                <Plus className="h-4 w-4" aria-hidden />
                Criar home game
              </Link>
            ) : (
              <span className="text-sm text-text-secondary">
                Seu plano permite até {data.maxOwnedHomeGames} home games.
              </span>
            ))
          }
        >
          <div className="grid gap-2 md:grid-cols-2">
            {owned.map((hg) => (
              <ClubCard key={hg.id} homeGame={hg} label={labelOf(hg, myName)} />
            ))}
          </div>
        </Section>
      ) : (
        primary && (
          <Section
            id="meus-torneios"
            title="Meus torneios"
            icon={Trophy}
            action={<NewTournamentButton homeGameId={primary.id} ownerId={userId} homeGameName={labelOf(primary, myName)} size="sm" />}
          >
            <div className="rounded-xl border border-border-default bg-bg-secondary">
              <TournamentRows tournaments={primary.recent} empty="Nenhum torneio ainda. Crie o primeiro!" />
              {primary.tournamentCount > 0 && (
                <div className="border-t border-border-default px-4 py-2">
                  <Link to={homeGameSectionPath(primary.id, 'torneios')} className={linkButton('ghost')}>
                    Ver todos os torneios ({primary.tournamentCount})
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              )}
            </div>
          </Section>
        )
      )}

      {/* Clubes de outras pessoas em que a conta é membro */}
      {others.length > 0 && (
        <Section id="clubes" title="Clubes em que você participa" icon={Users}>
          <div className="grid gap-2 md:grid-cols-2">
            {others.map((hg) => (
              <ClubCard key={hg.id} homeGame={hg} label={labelOf(hg, myName)} owner={hg.ownerName} />
            ))}
          </div>
        </Section>
      )}

      {!playerFirst && asPlayer}

      {/* Jogou com você (SPEC-20261108-1636): quem jogou os mesmos torneios, com link para o perfil público e o
          "Adicionar" da amizade (SPEC-20261108-1637) */}
      <PlayedWithSection />
    </>
  )
}

/**
 * Como jogador (SPEC-20261029-1726): números, os 5 últimos e "Ver todos"; sem inscrição, a dica do e-mail. SPEC-20261108-1633:
 * a posição em cada ranking de que participa e o próximo torneio dos clubes onde joga.
 */
function AsPlayerSection({ player }: { player: MePlayerSummary }) {
  const plays = player.tournamentCount > 0
  // "Próximos" (SPEC-20261108-1639): pedidos de vaga abertos e inscrições futuras — aparece mesmo para quem ainda não jogou
  const upcoming = player.upcoming ?? []
  if (!plays && upcoming.length > 0) {
    return (
      <Section id="como-jogador" title="Como jogador" icon={Spade}>
        <div className="space-y-3">
          <UpcomingTournaments items={upcoming} limit={3} />
          <PlayerEmailHint email={player.email} />
        </div>
      </Section>
    )
  }
  return (
    <Section
      id="como-jogador"
      title="Como jogador"
      icon={Spade}
      action={
        plays && (
          <Link to={ROUTES.MY_TOURNAMENTS} className={linkButton('ghost')} data-inicio-player-all>
            Ver todos ({player.tournamentCount})
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        )
      }
    >
      {plays ? (
        <div className="space-y-3">
          <PlayerStats summary={player} />
          {/* SPEC-20261108-1633: posição em cada ranking e o próximo torneio dos clubes onde joga */}
          <PlayerRankingPositions rankings={player.rankings ?? []} />
          <UpcomingTournaments items={upcoming} limit={3} />
          {player.nextTournament && !upcoming.some((u) => u.tournamentId === player.nextTournament!.tournamentId) && (
            <PlayerNextTournament next={player.nextTournament} />
          )}
          <div className="rounded-xl border border-border-default bg-bg-secondary">
            <ul className="divide-y divide-border-default">
              {player.recent.map((t) => (
                <MyTournamentRow key={t.tournamentId} tournament={t} />
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <PlayerEmailHint email={player.email} />
      )}
    </Section>
  )
}

/** Acompanhar (área do jogador): o torneio que está acontecendo, com o relógio e a minha ficha */
function FollowLink({ tournamentId, primary = false }: { tournamentId: string; primary?: boolean }) {
  return (
    <Link
      to={myTournamentLivePath(tournamentId)}
      className={linkButton(primary ? 'primary' : 'secondary')}
      data-inicio-action="acompanhar"
    >
      <Spade className="h-4 w-4" aria-hidden />
      Acompanhar
    </Link>
  )
}

/** Torneio acontecendo em que a conta só joga (o clube é de outra pessoa): o cartão todo abre o torneio ao vivo dela */
function PlayerLiveCard({ tournament: t }: { tournament: MyTournament }) {
  const state = playerLiveState(t)
  const result = resultText(t)
  const mine = result && result !== 'Jogando' ? ` · ${result}` : isStillPlaying(t) ? ' · jogando' : ''
  return (
    <article
      className="relative flex flex-col gap-3 rounded-xl border border-accent-blue/30 bg-bg-secondary p-4 transition-colors hover:border-accent-blue/60 hover:bg-bg-tertiary"
      data-inicio-live={t.tournamentId}
      data-inicio-live-player
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-text-primary">
            {/* O cartão inteiro é este link (SPEC-20261103-1928) */}
            <Link to={myTournamentLivePath(t.tournamentId)} className={CARD_LINK} data-inicio-card-link>
              {t.name}
            </Link>
          </h3>
          <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">
            {t.homeGameLabel} · {t.currentLevel ? `Nível ${t.currentLevel} · ` : ''}
            {t.playersRemaining} de {t.totalEntries} jogando
          </p>
        </div>
        <Badge color={state.color} className="shrink-0">
          {state.label}
        </Badge>
      </div>
      <p className="text-xs text-text-secondary">Você está inscrito{mine}</p>
      <div className={cn(CARD_CONTROLS, 'flex flex-wrap gap-2')}>
        <FollowLink tournamentId={t.tournamentId} primary />
      </div>
    </article>
  )
}

function playerLiveState(t: MyTournament): { label: string; color: BadgeColor } {
  if (t.status === 'BreakSettlement') return { label: TOURNAMENT_STATUS_LABELS.BreakSettlement, color: 'yellow' }
  if (!t.currentLevel) return { label: 'Aguardando o relógio', color: 'gray' }
  return t.isTimerRunning ? { label: 'Em andamento', color: 'green' } : { label: 'Pausado', color: 'yellow' }
}

/**
 * Torneio acontecendo num clube que a conta acessa: o cartão todo abre o painel do torneio (SPEC-20261103-1928); os botões
 * de dentro (Acompanhar, Painel, Telão no celular, Terminal do dealer) continuam fazendo só o que fazem
 */
function LiveCard({
  tournament: t,
  showHomeGame,
  myName,
  follow = false,
}: {
  tournament: InicioLiveTournament
  showHomeGame: boolean
  myName: string
  /** A conta também está inscrita neste torneio: "Acompanhar" (área do jogador) */
  follow?: boolean
}) {
  const state = liveState(t)
  return (
    <article
      className="relative flex flex-col gap-3 rounded-xl border border-accent-blue/30 bg-bg-secondary p-4 transition-colors hover:border-accent-blue/60 hover:bg-bg-tertiary"
      data-inicio-live={t.id}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-text-primary">
            <Link to={tournamentDashboardPath(t.id)} className={CARD_LINK} data-inicio-card-link>
              {t.name}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-xs text-text-secondary">
            {showHomeGame && (t.homeGameName ?? myName) ? `${t.homeGameName ?? myName} · ` : ''}
            {t.currentLevel ? `Nível ${t.currentLevel} · ` : ''}
            {t.playersRemaining} de {t.totalEntries} jogando
          </p>
        </div>
        <Badge color={state.color} className="shrink-0">
          {state.label}
        </Badge>
      </div>
      <div className={cn(CARD_CONTROLS, 'flex flex-wrap gap-2')}>
        {follow && <FollowLink tournamentId={t.id} />}
        <Link to={tournamentDashboardPath(t.id)} className={linkButton('primary')} data-inicio-action="painel">
          <LayoutDashboard className="h-4 w-4" aria-hidden />
          Painel
        </Link>
        <Link to={dealerMiniTvPath(t.id)} className={linkButton('secondary')} data-inicio-action="telao">
          <Smartphone className="h-4 w-4" aria-hidden />
          Telão no celular
        </Link>
        {t.canManage && (
          <Link to={dealerTerminalPath(t.id)} className={linkButton('secondary')} data-inicio-action="terminal">
            <Tablet className="h-4 w-4" aria-hidden />
            Terminal do dealer
          </Link>
        )}
      </div>
    </article>
  )
}

function TournamentRows({ tournaments, empty }: { tournaments: InicioTournament[]; empty: string }) {
  if (tournaments.length === 0) {
    return <p className="px-4 py-6 text-center text-sm text-text-secondary">{empty}</p>
  }
  return (
    <ul className="divide-y divide-border-default">
      {tournaments.map((t) => (
        <li key={t.id}>
          <Link
            to={tournamentDashboardPath(t.id)}
            className="flex min-h-[56px] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-bg-tertiary"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-text-primary">{t.name}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-text-secondary">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                {formatDay(t.date)} · {plural(t.totalEntries, 'entrada', 'entradas')}
              </p>
            </div>
            <Badge color={TOURNAMENT_STATUS_COLORS[t.status] ?? 'gray'} className="shrink-0">
              {TOURNAMENT_STATUS_LABELS[t.status] ?? t.status}
            </Badge>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/**
 * Cartão de um clube no Início (SPEC-20261103-1928): só o nome — e "de Fulano" quando o clube é de outra pessoa —, sem o
 * último/próximo torneio; o cartão inteiro abre o clube (a seção Torneios dele). "Principal"/"Inativo" ficam como selo.
 */
function ClubCard({
  homeGame: hg,
  label,
  owner,
}: {
  homeGame: InicioHomeGame
  label: string
  /** Dono, quando o clube é de outra pessoa */
  owner?: string | null
}) {
  return (
    <Link
      to={homeGameSectionPath(hg.id, 'torneios')}
      className={cn(
        'flex min-h-[64px] items-center gap-3 rounded-xl border border-border-default bg-bg-secondary px-4 py-3 transition-colors hover:border-accent-blue/50 hover:bg-bg-tertiary',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue',
      )}
      data-inicio-home-game={hg.isOwner ? hg.id : undefined}
      data-inicio-club={hg.isOwner ? undefined : hg.id}
    >
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold text-text-primary">{label}</h3>
        {owner && <p className="mt-0.5 truncate text-xs text-text-secondary">de {owner}</p>}
      </div>
      {(hg.isPrimary && hg.isOwner) || !hg.isActive ? (
        <div className="flex shrink-0 gap-1">
          {hg.isPrimary && hg.isOwner && <Badge color="blue">Principal</Badge>}
          {!hg.isActive && <Badge color="gray">Inativo</Badge>}
        </div>
      ) : null}
      <ChevronRight className="h-5 w-5 shrink-0 text-text-muted" aria-hidden />
    </Link>
  )
}
