import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Coins,
  Crosshair,
  Layers,
  Loader2,
  LocateFixed,
  LogIn,
  MapPin,
  MessageCircle,
  Share2,
  Ticket,
  Trophy,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import * as joinRequestsApi from '../../api/joinRequests.api'
import { MY_JOIN_STATE_KEY } from '../../api/joinRequests.api'
import { ME_PLAYER_QUERY_KEY } from '../../api/mePlayer.api'
import * as publicTournamentsApi from '../../api/publicTournaments.api'
import { publicTournamentQueryKey } from '../../api/publicTournaments.api'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Textarea } from '../../components/ui/Textarea'
import { MY_TOURNAMENTS_UPCOMING_HASH, ROUTES, publicTournamentPath } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { useGeolocation } from '../../hooks/useGeolocation'
import { useCanonical } from '../../hooks/usePageMeta'
import { KNOCKOUT_BADGES } from '../../utils/knockout'
import { cn } from '../../utils/cn'
import { errorMessage, errorStatus } from '../../utils/httpErrors'
import { rememberReturn } from '../../utils/welcomeReturn'
import type { MyJoinState } from '../../types/joinRequest.types'
import type { PublicTournament } from '../../types/publicTournament.types'
import { PublicClubLogo, PublicLoading, PublicMessage, PublicShell } from '../public-ranking/PublicLayout'
import { focusRingClass, formatCurrency, publicButtonClass, shareLink } from '../public-ranking/publicRanking.utils'

const MESSAGE_MAX = 500

function formatWhen(iso: string): string {
  const d = new Date(iso)
  const day = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(d)
  const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(d)
  return `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${time}`
}

/** A API manda km inteiros (mínimo 1) até o ponto aproximado do clube: "cerca de 3 km" */
function formatDistance(km: number): string {
  return `cerca de ${Math.max(1, Math.round(km)).toLocaleString('pt-BR')} km`
}

function stackText(n: number): string {
  return n.toLocaleString('pt-BR')
}

/**
 * Página pública do torneio, /t/:slug (SPEC-20261108-1639): lê sem login — nome do torneio e do clube, bairro/cidade (nunca
 * a rua), a distância se a pessoa permitir a localização (só nesta página), data/hora, buy-in, rebuy/add-on, formato,
 * estrutura resumida, premiação prevista, vagas, quem organiza e, se liberado pelas duas portas, o WhatsApp dele.
 * "Quero participar": logado pede a vaga com um recado; anônimo entra/cria a conta e volta para cá (como o convite do
 * torneio). Torneio não público/cancelado → "não disponível"; finalizado → "já aconteceu".
 */
export function PublicTournamentPage() {
  const { slug: slugParam } = useParams<{ slug: string }>()
  const slug = (slugParam ?? '').trim().toLowerCase()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { isAuthenticated, isLoading: authLoading, user } = useAuth()
  const geo = useGeolocation()
  const here = `${location.pathname}${location.search}`

  const point = geo.point
  const tournament = useQuery({
    queryKey: publicTournamentQueryKey(slug, point?.lat, point?.lng),
    queryFn: () => publicTournamentsApi.getBySlug(slug, point?.lat, point?.lng),
    enabled: slug.length > 0,
    placeholderData: (previous) => previous,
    retry: (count, err) => errorStatus(err) !== 404 && errorStatus(err) !== 429 && count < 2,
    staleTime: 10_000,
  })
  const data = tournament.data
  const notFound = tournament.isError && errorStatus(tournament.error) === 404

  useEffect(() => {
    if (data) document.title = `${data.name} · ${data.clubName}`
  }, [data])
  useCanonical(data ? publicTournamentPath(data.slug) : null)
  useEffect(() => {
    if (!data) return
    const meta = document.head.querySelector<HTMLMetaElement>('meta[name="description"]')
    const previous = meta?.getAttribute('content') ?? null
    const text = data.description?.trim()
      ? data.description.trim().slice(0, 160)
      : `${data.name} em ${data.clubName}${data.locationSummary ? ` (${data.locationSummary})` : ''}: ${formatWhen(data.date)}, buy-in ${formatCurrency(data.buyInAmount)}. Peça sua vaga.`
    meta?.setAttribute('content', text)
    return () => {
      if (previous !== null) meta?.setAttribute('content', previous)
    }
  }, [data])

  const stateKey = MY_JOIN_STATE_KEY(data?.tournamentId ?? '', user?.id ?? 'anon')
  const myState = useQuery({
    queryKey: stateKey,
    queryFn: () => joinRequestsApi.getMyState(data!.tournamentId),
    enabled: isAuthenticated && !!data,
    retry: false,
  })

  const [dialogOpen, setDialogOpen] = useState(false)
  const [message, setMessage] = useState('')
  const ask = useMutation({
    mutationFn: () => joinRequestsApi.request(data!.tournamentId, message.trim() || null),
    onSuccess: (request) => {
      setDialogOpen(false)
      setMessage('')
      queryClient.setQueryData<MyJoinState>(stateKey, (old) =>
        old ? { ...old, request, canRequest: false } : { tournamentId: request.tournamentId, request, registered: false, manages: false, canRequest: false },
      )
      void queryClient.invalidateQueries({ queryKey: ME_PLAYER_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: publicTournamentQueryKey(slug, point?.lat, point?.lng) })
      toast.success('Pedido enviado! O organizador recebe um aviso e você acompanha em Meus torneios.')
    },
    onError: (err) => {
      toast.error(errorMessage(err) ?? 'Não foi possível enviar o pedido. Tente de novo.')
      void queryClient.invalidateQueries({ queryKey: stateKey })
    },
  })
  const cancel = useMutation({
    mutationFn: (requestId: string) => joinRequestsApi.cancel(requestId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: stateKey })
      void queryClient.invalidateQueries({ queryKey: ME_PLAYER_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: ['public-tournament', slug] })
      toast.success('Pedido cancelado.')
    },
    onError: (err) => toast.error(errorMessage(err) ?? 'Não foi possível cancelar.'),
  })

  /** Sem login: guarda o retorno (a conta nova volta pelas boas-vindas) e manda para o login com a origem */
  function requireLogin(target: 'login' | 'register') {
    rememberReturn(here)
    navigate(target === 'login' ? ROUTES.LOGIN : ROUTES.REGISTER, { state: { from: location } })
  }

  if (!slug || notFound) {
    return (
      <PublicMessage
        variant="not-found"
        title="Torneio não disponível"
        description="Este torneio não está mais aberto ao público, foi cancelado ou o endereço está errado. Peça o link ao organizador."
      />
    )
  }
  if (tournament.isError && !data) {
    return (
      <PublicMessage
        variant="error"
        title="Não foi possível carregar o torneio"
        description="Verifique sua conexão e tente de novo."
        action={
          <button type="button" onClick={() => void tournament.refetch()} className={publicButtonClass}>
            Tentar de novo
          </button>
        }
      />
    )
  }
  if (tournament.isLoading || !data || authLoading) return <PublicLoading />

  const t: PublicTournament = data
  const state = myState.data
  const openRequest = state?.request && ['Pending', 'Approved', 'Waitlisted'].includes(state.request.status) ? state.request : null
  const declined = state?.request?.status === 'Declined'
  const spotsText = t.maxPlayers == null ? null : t.spotsLeft === 0 ? 'Vagas esgotadas — pedidos entram na lista de espera' : `${t.spotsLeft} ${t.spotsLeft === 1 ? 'vaga' : 'vagas'} de ${t.maxPlayers}`

  const facts: { icon: typeof Coins; label: string; value: string }[] = [
    { icon: Coins, label: 'Buy-in', value: formatCurrency(t.buyInAmount) },
  ]
  if (t.rebuyAmount != null) facts.push({ icon: Coins, label: t.maxRebuys ? `Rebuy (até ${t.maxRebuys})` : 'Rebuy', value: formatCurrency(t.rebuyAmount) })
  if (t.addonAmount != null) facts.push({ icon: Coins, label: 'Add-on', value: formatCurrency(t.addonAmount) })
  facts.push({ icon: Layers, label: 'Fichas iniciais', value: stackText(t.startingStack) })
  facts.push({ icon: Crosshair, label: 'Formato', value: t.knockoutType === 'None' ? 'Normal' : `${KNOCKOUT_BADGES[t.knockoutType]}${t.bountyAmount ? ` · bounty ${formatCurrency(t.bountyAmount)}` : ''}` })
  if (t.levelCount > 0) {
    const first = t.firstLevel ? `${stackText(t.firstLevel.smallBlind)}/${stackText(t.firstLevel.bigBlind)}` : null
    facts.push({
      icon: Clock,
      label: t.structureName ? `Estrutura · ${t.structureName}` : 'Estrutura',
      value: [`${t.levelCount} níveis`, t.typicalLevelMinutes ? `${t.typicalLevelMinutes} min` : null, first ? `começa em ${first}` : null].filter(Boolean).join(' · '),
    })
  }
  if (t.timebankCount) facts.push({ icon: Clock, label: 'Timebank', value: `${t.timebankCount} × ${t.timebankSeconds ?? 30} s` })

  return (
    <PublicShell branding={t}>
      <div data-public-tournament={t.tournamentId} data-public-tournament-slug={t.slug}>
        <header className="mb-5 flex items-start gap-3">
          <PublicClubLogo branding={t} alt={t.clubName} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-blue" data-public-club>
              {t.clubName}
            </p>
            <h1 className="mt-1.5 text-balance text-[1.75rem] font-bold leading-tight tracking-tight text-text-primary" data-public-name>
              {t.name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-text-secondary" data-public-when>
              <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
              {formatWhen(t.date)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void shareLink(t.name, window.location.href)}
            className={cn(
              '-mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary',
              focusRingClass,
            )}
            aria-label="Compartilhar torneio"
            data-public-share
          >
            <Share2 className="h-5 w-5" aria-hidden />
          </button>
        </header>

        {t.isOver && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-border-default bg-bg-card px-4 py-3" data-public-over>
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-text-secondary" aria-hidden />
            <p className="text-sm text-text-secondary">Este torneio já aconteceu. Fique de olho nos próximos do clube.</p>
          </div>
        )}
        {!t.isOver && t.hasStarted && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-accent-blue/30 bg-accent-blue-soft px-4 py-3" data-public-started>
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" aria-hidden />
            <p className="text-sm text-text-primary">O torneio já começou. Ainda dá para pedir vaga se houver inscrição tardia.</p>
          </div>
        )}

        {/* Onde: bairro/cidade (a rua também, se o dono liberou o endereço) e a distância aproximada (só com a localização do
            visitante, pedida ao tocar e mandada no cabeçalho, nunca na URL) */}
        <section className="mb-5 rounded-2xl border border-border-default bg-bg-card p-4" data-public-where data-public-address-public={t.addressIsPublic ? 'true' : 'false'}>
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text-primary">{t.locationSummary ?? 'Endereço com o organizador'}</p>
              <p className="mt-0.5 text-xs text-text-secondary">
                {t.distanceKm != null ? (
                  <span data-public-distance>A {formatDistance(t.distanceKm)} de você{t.addressIsPublic ? '' : ' · '}</span>
                ) : null}
                {!t.addressIsPublic && 'O endereço completo é liberado para quem tem a vaga aprovada.'}
              </p>
              {t.distanceKm == null && geo.status !== 'granted' && !t.isOver && (
                <button
                  type="button"
                  onClick={geo.request}
                  disabled={geo.status === 'asking'}
                  className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-accent-blue hover:underline disabled:opacity-60"
                  data-public-locate
                >
                  {geo.status === 'asking' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LocateFixed className="h-4 w-4" aria-hidden />}
                  Ver a distância até aqui
                </button>
              )}
              {geo.error && <p className="mt-1 text-xs text-text-secondary">{geo.error.replace(' Usamos a cidade do seu perfil.', '')}</p>}
            </div>
          </div>
        </section>

        {t.description && (
          <section className="mb-5 rounded-2xl border border-border-default bg-bg-card p-4" data-public-description>
            <p className="whitespace-pre-line text-sm text-text-primary">{t.description}</p>
          </section>
        )}

        {/* Valores, formato e estrutura */}
        <section className="mb-5 rounded-2xl border border-border-default bg-bg-card p-1.5" data-public-facts>
          <dl className="divide-y divide-border-default">
            {facts.map((f) => (
              <div key={f.label} className="flex items-center gap-3 px-3 py-2.5">
                <f.icon className="h-4 w-4 shrink-0 text-text-secondary" aria-hidden />
                <dt className="min-w-0 flex-1 text-sm text-text-secondary">{f.label}</dt>
                <dd className="text-right text-sm font-semibold tabular-nums text-text-primary">{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Premiação prevista e vagas */}
        <section className="mb-5 grid grid-cols-2 gap-2" data-public-numbers>
          <div className="rounded-2xl border border-accent-green/30 bg-accent-green-soft px-4 py-3">
            <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-accent-green-deep">
              <Trophy className="h-3.5 w-3.5" aria-hidden />
              Premiação prevista
            </span>
            <span className="mt-1 block text-xl font-bold tabular-nums text-accent-green-deep" data-public-prize>
              {formatCurrency(t.estimatedPrizePool)}
            </span>
            <span className="block text-xs text-accent-green-deep">
              com {t.confirmedPlayers} {t.confirmedPlayers === 1 ? 'confirmado' : 'confirmados'}
              {t.fullHousePrizePool ? ` · até ${formatCurrency(t.fullHousePrizePool)} lotado` : ''}
            </span>
          </div>
          <div className="rounded-2xl border border-border-default bg-bg-card px-4 py-3">
            <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-text-secondary">
              <Users className="h-3.5 w-3.5" aria-hidden />
              Vagas
            </span>
            <span className="mt-1 block text-xl font-bold tabular-nums text-text-primary" data-public-spots>
              {t.maxPlayers == null ? 'Abertas' : t.spotsLeft}
            </span>
            <span className="block text-xs text-text-secondary">{spotsText ?? `${t.confirmedPlayers} ${t.confirmedPlayers === 1 ? 'confirmado' : 'confirmados'} até agora`}</span>
          </div>
        </section>

        {/* Quem organiza */}
        <section className="mb-5 flex items-center gap-3 rounded-2xl border border-border-default bg-bg-card p-4" data-public-organizer>
          <Avatar src={t.organizerPhotoUrl} name={t.organizerName} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-text-secondary">Organizado por</p>
            <p className="truncate text-sm font-semibold text-text-primary" data-public-organizer-name>
              {t.organizerName}
            </p>
          </div>
          {t.organizerWhatsapp && (
            <a
              href={`https://wa.me/${t.organizerWhatsapp}?text=${encodeURIComponent(`Olá! Vi o torneio ${t.name} no Poker da Galera.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(publicButtonClass, 'shrink-0')}
              data-public-whatsapp
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              WhatsApp
            </a>
          )}
        </section>

        {/* Quero participar */}
        {!t.isOver && (
          <section className="rounded-2xl border border-accent-blue/30 bg-accent-blue-soft p-4" data-public-join>
            {!isAuthenticated ? (
              <>
                <p className="text-sm text-text-primary">
                  Quer jogar? Entre na sua conta ou crie uma grátis para pedir a vaga — você volta para cá em seguida.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button onClick={() => requireLogin('login')} data-public-signin>
                    <LogIn className="h-4 w-4" />
                    Entrar
                  </Button>
                  <Button variant="secondary" onClick={() => requireLogin('register')} data-public-register>
                    <UserPlus className="h-4 w-4" />
                    Criar conta
                  </Button>
                </div>
              </>
            ) : myState.isLoading ? (
              <div className="flex justify-center py-2">
                <Loader2 className="h-5 w-5 animate-spin text-accent-blue" aria-hidden />
              </div>
            ) : state?.manages ? (
              <p className="text-sm text-text-primary" data-public-join-state="manages">
                Você organiza este torneio. Os pedidos de vaga chegam no painel e no Início.
              </p>
            ) : state?.registered ? (
              <div className="flex items-start gap-3" data-public-join-state="registered">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-green-deep" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-text-primary">Você já está inscrito neste torneio.</p>
                  <Link to={`${ROUTES.MY_TOURNAMENTS}#${MY_TOURNAMENTS_UPCOMING_HASH}`} className="mt-1 inline-block text-sm font-medium text-accent-blue hover:underline">
                    Ver em Meus torneios
                  </Link>
                </div>
              </div>
            ) : openRequest ? (
              <div className="flex items-start gap-3" data-public-join-state={openRequest.status.toLowerCase()}>
                {openRequest.status === 'Approved' ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-green-deep" aria-hidden />
                ) : (
                  <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" aria-hidden />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-text-primary">
                    {openRequest.status === 'Approved'
                      ? 'Sua vaga está reservada!'
                      : openRequest.status === 'Waitlisted'
                        ? `Você é o ${openRequest.waitlistPosition}º da lista de espera`
                        : 'Pedido enviado — aguardando o organizador'}
                  </p>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {openRequest.status === 'Approved'
                      ? 'O endereço completo e o Como chegar estão em Meus torneios › Próximos.'
                      : 'Você recebe um aviso no sino quando ele responder.'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                    <Link to={`${ROUTES.MY_TOURNAMENTS}#${MY_TOURNAMENTS_UPCOMING_HASH}`} className="text-sm font-medium text-accent-blue hover:underline" data-public-join-upcoming>
                      Ver em Meus torneios
                    </Link>
                    <button
                      type="button"
                      onClick={() => cancel.mutate(openRequest.id)}
                      disabled={cancel.isPending}
                      className="text-sm font-medium text-text-secondary hover:underline disabled:opacity-60"
                      data-public-join-cancel
                    >
                      {openRequest.status === 'Approved' ? 'Desistir da vaga' : 'Cancelar pedido'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <p className="text-sm text-text-primary">
                  {declined
                    ? 'O organizador não aprovou o seu pedido neste torneio.'
                    : 'Quer jogar? Peça a vaga: o organizador aprova e você recebe o endereço completo.'}
                </p>
                {state?.canRequest && (
                  <Button className="mt-3 w-full" onClick={() => setDialogOpen(true)} data-public-join-button>
                    <Ticket className="h-4 w-4" />
                    Quero participar
                  </Button>
                )}
              </>
            )}
          </section>
        )}
      </div>

      <Modal
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Pedir vaga"
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDialogOpen(false)} disabled={ask.isPending}>
              Cancelar
            </Button>
            <Button onClick={() => ask.mutate()} loading={ask.isPending} data-public-join-send>
              Enviar pedido
            </Button>
          </div>
        }
        submitAction={{ label: 'Enviar pedido', onClick: () => ask.mutate(), loading: ask.isPending }}
      >
        <p className="mb-3 text-sm text-text-secondary">
          Você está pedindo como <span className="font-medium text-text-primary">{user?.name}</span>. O organizador vê o seu
          nome, a foto e o recado; aprovando, ele reserva a sua vaga e libera o endereço.
        </p>
        <Textarea
          id="pedido-vaga-recado"
          label="Recado para o organizador (opcional)"
          value={message}
          maxLength={MESSAGE_MAX}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ex.: Jogo com o pessoal do Zé, posso levar um amigo?"
          data-public-join-message
        />
        <p className="mt-1 text-right text-xs tabular-nums text-text-secondary">{MESSAGE_MAX - message.length} caracteres restantes</p>
      </Modal>
    </PublicShell>
  )
}
