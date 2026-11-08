import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Clock, Loader2, LogIn, QrCode, Search, UserPlus, UserX, Users, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import * as playerLinkApi from '../../api/playerLink.api'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { ROUTES, myTournamentLivePath } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { normalizeText } from '../../utils/text'
import { errorMessage, errorStatus } from '../../utils/httpErrors'
import { rememberReturn } from '../../utils/welcomeReturn'
import type { InvitePlayer, LinkRequest } from '../../types/playerLink.types'

const POLL_MS = 5000
const CHOICE_KEY = (code: string) => `poker_join_choice:${code}`

/** Maiúsculas, sem espaços nem hífens (o mesmo NormalizeCode do servidor, sem validar o alfabeto) */
function normalizeCode(raw: string | undefined): string {
  return (raw ?? '').replace(/[\s-]/g, '').toUpperCase().slice(0, 16)
}

function isOver(status: string): boolean {
  return status === 'Finished' || status === 'Cancelled'
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })
}

function readChoice(code: string): string | null {
  try {
    return sessionStorage.getItem(CHOICE_KEY(code))
  } catch {
    return null
  }
}

function writeChoice(code: string, personId: string | null) {
  try {
    if (personId) sessionStorage.setItem(CHOICE_KEY(code), personId)
    else sessionStorage.removeItem(CHOICE_KEY(code))
  } catch {
    // sem armazenamento: só não lembra a escolha
  }
}

/**
 * /entrar-no-torneio/:code (SPEC-20261108-1632): o jogador leu o QR do convite. Sem login vê o torneio, o clube e os
 * inscritos que ainda não têm conta (apelido e foto, nada de e-mail/WhatsApp); "Sou eu" e "Não estou na lista" pedem
 * login (a conta nova volta para cá depois do cadastro e das boas-vindas). Logado, o pedido vai para o organizador e a
 * página acompanha: aguardando → aprovado (os torneios aparecem em Meus torneios) ou recusado (pode escolher outro).
 */
export function JoinTournamentPage() {
  const { code: codeParam } = useParams<{ code: string }>()
  const code = normalizeCode(codeParam)
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { isAuthenticated, isLoading: authLoading, user } = useAuth()
  const [search, setSearch] = useState('')
  const [remembered, setRemembered] = useState<string | null>(() => readChoice(code))
  const here = `${location.pathname}${location.search}`

  const invite = useQuery({
    queryKey: ['invite', code],
    queryFn: () => playerLinkApi.getInvite(code),
    enabled: code.length > 0,
    retry: (count, err) => errorStatus(err) !== 400 && errorStatus(err) !== 429 && count < 2,
    staleTime: 30_000,
  })

  const myKey = ['invite', code, 'my-request', user?.id ?? 'anon']
  const mine = useQuery({
    queryKey: myKey,
    queryFn: () => playerLinkApi.getMyRequest(code),
    enabled: isAuthenticated && !!invite.data,
    refetchInterval: (query) => (query.state.data?.request?.status === 'Pending' && document.visibilityState === 'visible' ? POLL_MS : false),
    retry: false,
  })

  const claim = useMutation({
    mutationFn: (body: { personId?: string; notInList?: boolean }) => playerLinkApi.claim(code, body),
    onSuccess: (request: LinkRequest) => {
      writeChoice(code, null)
      setRemembered(null)
      queryClient.setQueryData(myKey, (old: { tournamentId: string; linkedPlayerName: string | null } | undefined) => ({
        tournamentId: old?.tournamentId ?? request.tournamentId,
        linkedPlayerName: old?.linkedPlayerName ?? null,
        request,
      }))
      toast.success(request.notInList ? 'Aviso enviado ao organizador.' : 'Pedido enviado! Aguarde o organizador aprovar.')
    },
    onError: (err) => {
      toast.error(errorMessage(err) ?? 'Não foi possível enviar o pedido. Tente de novo.')
      void queryClient.invalidateQueries({ queryKey: myKey })
      void queryClient.invalidateQueries({ queryKey: ['invite', code] })
    },
  })

  // Aprovado ou recusado: a lista de inscritos sem conta muda (quem foi aprovado sai dela)
  const requestStatus = mine.data?.request?.status
  useEffect(() => {
    if (requestStatus === 'Approved' || requestStatus === 'Declined') void queryClient.invalidateQueries({ queryKey: ['invite', code] })
  }, [requestStatus, code, queryClient])

  const players = useMemo(() => invite.data?.players ?? [], [invite.data])
  const filtered = useMemo(() => {
    const term = normalizeText(search.trim())
    if (!term) return players
    return players.filter((p) => normalizeText(p.displayName).includes(term))
  }, [players, search])

  /** Sem login: guarda o retorno (a conta nova volta pelas boas-vindas) e manda para o login com a origem */
  function requireLogin(personId: string | null, target: 'login' | 'register' = 'login') {
    writeChoice(code, personId)
    rememberReturn(here)
    navigate(target === 'login' ? ROUTES.LOGIN : ROUTES.REGISTER, { state: { from: location } })
  }

  function sayItsMe(player: InvitePlayer) {
    if (!isAuthenticated) return requireLogin(player.personId)
    claim.mutate({ personId: player.personId })
  }

  function notInList() {
    if (!isAuthenticated) return requireLogin(null)
    claim.mutate({ notInList: true })
  }

  const shell = (children: ReactNode) => (
    <div className="min-h-screen bg-bg-primary px-4 py-6" data-join-page>
      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-blue-soft">
            <Users className="h-5 w-5 text-accent-blue" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-text-primary">Entrar no torneio</h1>
            {invite.data && (
              <p className="truncate text-sm text-text-secondary" data-join-tournament>
                {invite.data.tournamentName} · {invite.data.clubName}
              </p>
            )}
          </div>
        </div>
        {children}
      </div>
    </div>
  )

  if (!code || invite.isError) {
    const status = errorStatus(invite.error)
    return shell(
      <div className="flex flex-col items-center gap-3 rounded-xl border border-border-default bg-bg-secondary p-6 text-center" data-join-invalid>
        <QrCode className="h-12 w-12 text-accent-yellow" />
        <p className="text-lg font-semibold text-text-primary">
          {status === 429 ? 'Muitas tentativas seguidas' : 'Este convite não vale mais'}
        </p>
        <p className="text-text-secondary">
          {status === 429
            ? 'Espere um minuto e abra o link de novo.'
            : (errorMessage(invite.error) ?? 'Convite inválido ou vencido. Peça um novo ao organizador.')}
        </p>
        {isAuthenticated && (
          <Link to={ROUTES.INICIO} className="mt-2 text-sm font-medium text-accent-blue hover:underline">
            Ir para o Início
          </Link>
        )}
      </div>,
    )
  }

  if (invite.isLoading || !invite.data || authLoading) {
    return shell(
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" text="Abrindo o convite…" />
      </div>,
    )
  }

  const info = invite.data
  const over = isOver(info.status)
  const myRequest = mine.data?.request ?? null
  const linkedName = mine.data?.linkedPlayerName ?? null
  const pending = myRequest?.status === 'Pending'
  const busy = claim.isPending

  const header = (
    <div className="rounded-xl border border-border-default bg-bg-secondary p-4" data-join-header>
      <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{info.clubName}</p>
      <h2 className="mt-0.5 text-xl font-bold text-text-primary">{info.tournamentName}</h2>
      <p className="mt-0.5 text-sm tabular-nums text-text-secondary">{formatDate(info.date)}</p>
      {isAuthenticated && user && (
        <p className="mt-2 text-xs text-text-secondary" data-join-account>
          Você está entrando como <span className="font-medium text-text-primary">{user.name}</span> ({user.email})
        </p>
      )}
    </div>
  )

  // Já é um inscrito vinculado por outro caminho (e-mail, "vincular membro"): nada a pedir. Com o próprio pedido
  // aprovado, a tela "Aprovado!" abaixo é mais clara — por isso ela vem antes.
  if (linkedName && myRequest?.status !== 'Approved') {
    return shell(
      <>
        {header}
        <div className="flex flex-col items-center gap-3 rounded-xl border border-accent-green/40 bg-accent-green-soft p-6 text-center" data-join-state="linked">
          <CheckCircle2 className="h-12 w-12 text-accent-green-deep" />
          <p className="text-lg font-semibold text-text-primary">Você já está neste torneio como {linkedName}</p>
          <p className="text-sm text-text-secondary">Acompanhe o relógio e a sua ficha na área do jogador.</p>
          <Button className="mt-1 w-full" onClick={() => navigate(myTournamentLivePath(info.tournamentId))}>
            Abrir o torneio
          </Button>
        </div>
      </>,
    )
  }

  if (myRequest && (pending || myRequest.status === 'Approved')) {
    const approved = myRequest.status === 'Approved'
    return shell(
      <>
        {header}
        <div
          className={`flex flex-col items-center gap-3 rounded-xl border p-6 text-center ${
            approved ? 'border-accent-green/40 bg-accent-green-soft' : 'border-accent-blue/30 bg-accent-blue-soft'
          }`}
          data-join-state={approved ? 'approved' : 'pending'}
        >
          {approved ? (
            <CheckCircle2 className="h-12 w-12 text-accent-green-deep" />
          ) : (
            <Loader2 className="h-12 w-12 animate-spin text-accent-blue" />
          )}
          {myRequest.notInList ? (
            <>
              <p className="text-lg font-semibold text-text-primary">
                {approved ? 'O organizador cadastrou você' : 'Aviso enviado ao organizador'}
              </p>
              <p className="text-sm text-text-secondary">
                {approved
                  ? 'Seus torneios já aparecem em Meus torneios.'
                  : 'Ele vai cadastrar você no torneio. Quando o cadastro tiver o e-mail da sua conta, o vínculo é automático.'}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <Avatar src={myRequest.personPhotoUrl} name={myRequest.personName ?? 'Jogador'} size="lg" />
                <div className="text-left">
                  <p className="text-xs text-text-secondary">{approved ? 'Você é' : 'Você disse que é'}</p>
                  <p className="text-lg font-semibold text-text-primary">{myRequest.personName}</p>
                </div>
              </div>
              <p className="text-sm text-text-secondary">
                {approved
                  ? 'Aprovado! Os torneios deste clube já aparecem em Meus torneios, e a foto da sua conta vale no clube.'
                  : 'Aguardando o organizador aprovar. Pode fechar esta página: você recebe um aviso no sino quando ele responder. O pedido vale por 24 h.'}
              </p>
            </>
          )}
          {approved && (
            <Button className="mt-1 w-full" onClick={() => navigate(myTournamentLivePath(info.tournamentId))} data-join-open>
              Abrir o torneio
            </Button>
          )}
          {!approved && (
            <p className="inline-flex items-center gap-1 text-xs tabular-nums text-text-secondary">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              Pedido feito às{' '}
              {new Date(myRequest.requestedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>
      </>,
    )
  }

  const answered = myRequest && (myRequest.status === 'Declined' || myRequest.status === 'Expired')

  return shell(
    <>
      {header}

      {answered && (
        <div
          className="flex items-start gap-3 rounded-xl border border-accent-red/30 bg-accent-red-soft p-4"
          data-join-state={myRequest.status === 'Declined' ? 'declined' : 'expired'}
        >
          {myRequest.status === 'Declined' ? (
            <UserX className="mt-0.5 h-5 w-5 shrink-0 text-accent-red-deep" aria-hidden />
          ) : (
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-accent-red-deep" aria-hidden />
          )}
          <div className="min-w-0 text-sm">
            <p className="font-semibold text-text-primary">
              {myRequest.status === 'Declined'
                ? myRequest.notInList
                  ? 'O organizador viu seu aviso'
                  : `O organizador não confirmou que você é ${myRequest.personName}`
                : 'Seu pedido venceu'}
            </p>
            <p className="mt-0.5 text-text-secondary">
              {myRequest.status === 'Declined' && !myRequest.notInList
                ? 'Confira na lista quem você é e peça de novo, ou fale com o organizador.'
                : 'Se você estiver na lista, toque em Sou eu para pedir de novo.'}
            </p>
          </div>
        </div>
      )}

      {over && (
        <div className="flex items-start gap-3 rounded-xl border border-border-default bg-bg-secondary p-4" data-join-over>
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-text-secondary" aria-hidden />
          <p className="text-sm text-text-secondary">O torneio já terminou: não dá mais para pedir vínculo por este convite.</p>
        </div>
      )}

      {!isAuthenticated && !over && (
        <div className="flex flex-col gap-3 rounded-xl border border-accent-blue/30 bg-accent-blue-soft p-4" data-join-login>
          <p className="text-sm text-text-primary">
            Para dizer que é você, entre na sua conta ou crie uma grátis — você volta para cá em seguida.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => requireLogin(remembered, 'login')} data-join-signin>
              <LogIn className="h-4 w-4" />
              Entrar
            </Button>
            <Button variant="secondary" onClick={() => requireLogin(remembered, 'register')} data-join-register>
              <UserPlus className="h-4 w-4" />
              Criar conta
            </Button>
          </div>
        </div>
      )}

      <section className="rounded-xl border border-border-default bg-bg-secondary" data-join-list>
        <div className="flex flex-col gap-3 border-b border-border-default p-4">
          <h3 className="text-sm font-semibold text-text-primary">Quem é você?</h3>
          <p className="text-xs text-text-secondary">
            Inscritos que ainda não têm conta ({players.length}). Toque em <strong>Sou eu</strong> ao lado do seu nome.
          </p>
          {players.length > 6 && (
            <Input
              aria-label="Buscar pelo nome"
              placeholder="Buscar pelo nome…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              endAdornment={<Search className="pointer-events-none absolute inset-y-0 right-3 my-auto h-4 w-4 text-text-secondary" aria-hidden />}
              data-join-search
            />
          )}
        </div>
        {players.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-text-secondary">
            Todos os inscritos já têm conta. Se você vai jogar, toque em Não estou na lista.
          </p>
        ) : filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-text-secondary">Ninguém com esse nome na lista.</p>
        ) : (
          <ul className="divide-y divide-border-default" role="list">
            {filtered.map((player) => {
              const chosen = remembered === player.personId
              return (
                <li key={player.personId} className="flex items-center gap-3 px-4 py-2.5" data-join-player={player.personId}>
                  <Avatar src={player.photoUrl} name={player.displayName} size="md" />
                  <span className="min-w-0 flex-1 truncate font-medium text-text-primary">{player.displayName}</span>
                  <Button
                    size="sm"
                    variant={chosen ? 'primary' : 'secondary'}
                    className="min-h-[40px] shrink-0"
                    disabled={over || busy}
                    loading={busy && claim.variables?.personId === player.personId}
                    onClick={() => sayItsMe(player)}
                    aria-label={`Sou eu: ${player.displayName}`}
                    data-join-claim
                  >
                    Sou eu
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="border-t border-border-default p-3">
          <Button
            variant="ghost"
            className="w-full"
            disabled={over || busy}
            loading={busy && claim.variables?.notInList === true}
            onClick={notInList}
            data-join-not-in-list
          >
            Não estou na lista
          </Button>
        </div>
      </section>
    </>,
  )
}
