import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { Handshake, Loader2, MapPin, MessageCircle, Radio, UserMinus, UserPlus } from 'lucide-react'
import * as friendsApi from '../../api/friends.api'
import { FRIENDS_QUERY_KEY, FRIEND_REQUESTS_QUERY_KEY } from '../../api/friends.api'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { FRIENDS_REQUESTS_TAB, ROUTES, playerProfilePath } from '../../constants/routes'
import type { FriendsTab } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { useFriendshipActions } from '../../hooks/useFriendshipActions'
import { useOpenConversation } from '../../hooks/useOpenConversation'
import { cn } from '../../utils/cn'
import { CARD_CONTROLS, CARD_LINK } from '../../utils/cardClick'
import type { Friend, FriendRequests } from '../../types/friends.types'
import { FriendRequestCard } from './FriendRequestCard'

const TAB_PARAM = 'aba'

/**
 * /amigos (SPEC-20261108-1637): abas "Amigos" (foto, apelido, @handle, cidade/UF e "jogando agora" com o link que quem
 * vê pode abrir — a área do jogador se está inscrito, o painel se é dono/membro do clube) e "Pedidos" (recebidos com
 * Aceitar/Recusar; enviados com Cancelar). `?aba=pedidos` abre a segunda aba (é o link da notificação). Desfazer a
 * amizade pede confirmação. Só para conta logada: o dealer por QR não tem este layout.
 */
export function FriendsPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab: FriendsTab = params.get(TAB_PARAM) === FRIENDS_REQUESTS_TAB ? 'pedidos' : 'amigos'

  const friends = useQuery({
    queryKey: [...FRIENDS_QUERY_KEY, user?.id ?? 'anon'],
    queryFn: friendsApi.getFriends,
    enabled: !!user?.id,
    refetchOnMount: 'always',
    // "Jogando agora" acompanha o torneio que começou ou acabou
    refetchInterval: 60_000,
  })
  const requests = useQuery({
    queryKey: [...FRIEND_REQUESTS_QUERY_KEY, user?.id ?? 'anon'],
    queryFn: friendsApi.getFriendRequests,
    enabled: !!user?.id,
    refetchOnMount: 'always',
  })

  const receivedCount = requests.data?.received.length ?? 0
  const friendCount = friends.data?.length ?? 0

  function select(next: FriendsTab) {
    const nextParams = new URLSearchParams(params)
    if (next === 'amigos') nextParams.delete(TAB_PARAM)
    else nextParams.set(TAB_PARAM, next)
    setParams(nextParams, { replace: true })
  }

  const tabs: { key: FriendsTab; label: string; count: number | null; badge: boolean }[] = [
    { key: 'amigos', label: 'Amigos', count: friends.data ? friendCount : null, badge: false },
    { key: 'pedidos', label: 'Pedidos', count: requests.data ? receivedCount : null, badge: receivedCount > 0 },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-6" data-friends-page>
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Amigos</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Quem você adicionou, quem está jogando agora e os pedidos de amizade. Para adicionar alguém, abra o perfil dele ou
          use o bloco “Jogou com você” no Início.
        </p>
      </div>

      <div role="tablist" aria-label="Amigos e pedidos" className="flex gap-1 border-b border-border-default" data-friends-tabs>
        {tabs.map((t) => {
          const selected = tab === t.key
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              id={`amigos-aba-${t.key}`}
              aria-selected={selected}
              aria-controls={`amigos-painel-${t.key}`}
              onClick={() => select(t.key)}
              className={cn(
                '-mb-px inline-flex min-h-[44px] items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue',
                selected
                  ? 'border-accent-blue text-accent-blue'
                  : 'border-transparent text-text-secondary hover:border-border-input hover:text-text-primary',
              )}
              data-friends-tab={t.key}
            >
              {t.label}
              {t.count !== null && (
                <span
                  className={cn(
                    'inline-flex min-w-[1.5rem] items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums',
                    t.badge ? 'bg-accent-red-deep text-white' : 'bg-bg-tertiary text-text-secondary',
                  )}
                  data-friends-tab-count={t.key}
                >
                  {t.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {tab === 'amigos' ? (
        <div role="tabpanel" id="amigos-painel-amigos" aria-labelledby="amigos-aba-amigos">
          <FriendsList query={friends} />
        </div>
      ) : (
        <div role="tabpanel" id="amigos-painel-pedidos" aria-labelledby="amigos-aba-pedidos">
          <RequestsPanel query={requests} />
        </div>
      )}
    </div>
  )
}

function Loading() {
  return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="h-8 w-8 animate-spin text-text-muted" aria-label="Carregando" />
    </div>
  )
}

function Failed({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <div className="rounded-xl border border-border-default bg-bg-secondary p-6 text-center">
      <p className="text-text-secondary">{text}</p>
      <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
        Tentar de novo
      </Button>
    </div>
  )
}

function FriendsList({ query }: { query: UseQueryResult<Friend[]> }) {
  const actions = useFriendshipActions()
  const [removing, setRemoving] = useState<Friend | null>(null)

  if (query.isLoading) return <Loading />
  if (query.isError && !query.data) return <Failed text="Não foi possível carregar os seus amigos." onRetry={() => void query.refetch()} />
  const friends = query.data ?? []

  if (friends.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-border-input bg-bg-secondary px-6 py-10 text-center" data-friends-empty>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bg-tertiary text-text-secondary" aria-hidden>
          <Handshake className="h-6 w-6" />
        </span>
        <p className="mt-3 text-sm font-medium text-text-primary">Você ainda não tem amigos por aqui</p>
        <p className="mt-1 max-w-md text-sm text-text-secondary">
          Abra o perfil de quem jogou com você (no Início, em “Jogou com você”) e toque em Adicionar. Quando a pessoa
          aceitar, ela aparece aqui.
        </p>
        <Link
          to={ROUTES.INICIO}
          className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-border-input bg-bg-card px-3 text-sm font-medium text-text-primary hover:bg-bg-tertiary"
        >
          <UserPlus className="h-4 w-4" aria-hidden />
          Ver quem jogou com você
        </Link>
      </div>
    )
  }

  return (
    <>
      <ul className="grid gap-2 sm:grid-cols-2" data-friends-list>
        {friends.map((f) => (
          <FriendCard key={f.id} friend={f} onRemove={() => setRemoving(f)} />
        ))}
      </ul>
      <ConfirmDialog
        isOpen={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (!removing) return
          actions.remove.mutate(
            { userId: removing.id, displayName: removing.displayName },
            { onSettled: () => setRemoving(null) },
          )
        }}
        title="Desfazer amizade"
        message={`Você e ${removing?.displayName ?? 'este jogador'} deixam de ser amigos. Ele não é avisado e vocês podem pedir amizade de novo quando quiserem.`}
        confirmLabel="Desfazer"
        variant="warning"
        loading={actions.remove.isPending}
      />
    </>
  )
}

function FriendCard({ friend: f, onRemove }: { friend: Friend; onRemove: () => void }) {
  const place = [f.city, f.state].filter(Boolean).join(' · ')
  // Mensagens (SPEC-20261108-1638): amigo sempre pode receber mensagem — abre (ou reaproveita) a conversa
  const open = useOpenConversation()
  const opening = open.isPending && open.variables?.userId === f.id
  return (
    <li
      className="relative flex min-w-0 items-start gap-3 rounded-xl border border-border-default bg-bg-secondary px-4 py-3 transition-colors hover:border-accent-blue/50 hover:bg-bg-tertiary"
      data-friend={f.handle}
      data-friend-playing={f.playingNow ? 'true' : 'false'}
    >
      <Avatar src={f.photoUrl} name={f.displayName} size="md" />
      <div className="min-w-0 flex-1">
        <Link to={playerProfilePath(f.handle)} className={`${CARD_LINK} block truncate font-semibold text-text-primary`}>
          {f.displayName}
        </Link>
        <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 text-xs text-text-secondary">
          <span className="truncate">@{f.handle}</span>
          {place && (
            <span className="inline-flex items-center gap-0.5">
              <MapPin className="h-3 w-3" aria-hidden />
              {place}
            </span>
          )}
        </p>
        {f.playingNow && (
          <Link
            to={f.playingNow.link}
            className={`${CARD_CONTROLS} mt-2 inline-flex min-h-[36px] max-w-full items-start gap-2 rounded-lg bg-accent-green-soft px-2.5 py-1.5 text-sm font-medium leading-snug text-accent-green-deep hover:bg-accent-green/20`}
            data-friend-playing-link
          >
            <Radio className="mt-0.5 h-4 w-4 shrink-0 animate-pulse" aria-hidden />
            <span className="line-clamp-2 break-words">
              Jogando agora: {f.playingNow.tournamentName} · {f.playingNow.homeGameLabel}
            </span>
          </Link>
        )}
      </div>
      <button
        type="button"
        onClick={() => open.mutate({ userId: f.id, displayName: f.displayName })}
        disabled={open.isPending}
        aria-label={`Enviar mensagem para ${f.displayName}`}
        title="Enviar mensagem"
        className={`${CARD_CONTROLS} flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-card hover:text-accent-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue disabled:opacity-60`}
        data-friend-message
      >
        {opening ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <MessageCircle className="h-4 w-4" aria-hidden />}
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Desfazer amizade com ${f.displayName}`}
        title="Desfazer amizade"
        className={`${CARD_CONTROLS} flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-card hover:text-accent-red-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue`}
        data-friend-remove
      >
        <UserMinus className="h-4 w-4" aria-hidden />
      </button>
    </li>
  )
}

function RequestsPanel({ query }: { query: UseQueryResult<FriendRequests> }) {
  if (query.isLoading) return <Loading />
  if (query.isError && !query.data) return <Failed text="Não foi possível carregar os pedidos." onRetry={() => void query.refetch()} />
  const received = query.data?.received ?? []
  const sent = query.data?.sent ?? []

  return (
    <div className="space-y-6">
      <section aria-labelledby="amigos-recebidos" className="space-y-3" data-friend-requests="received">
        <h2 id="amigos-recebidos" className="text-lg font-semibold text-text-primary">
          Recebidos{received.length > 0 && <span className="ml-2 text-sm font-medium text-text-secondary">({received.length})</span>}
        </h2>
        {received.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-5 text-center text-sm text-text-secondary">
            Nenhum pedido aguardando a sua resposta.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {received.map((r) => (
              <FriendRequestCard key={r.id} request={r} direction="received" />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="amigos-enviados" className="space-y-3" data-friend-requests="sent">
        <h2 id="amigos-enviados" className="text-lg font-semibold text-text-primary">
          Enviados{sent.length > 0 && <span className="ml-2 text-sm font-medium text-text-secondary">({sent.length})</span>}
        </h2>
        {sent.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-5 text-center text-sm text-text-secondary">
            Nenhum pedido seu aguardando resposta.
          </p>
        ) : (
          <>
            <ul className="flex flex-col gap-2">
              {sent.map((r) => (
                <FriendRequestCard key={r.id} request={r} direction="sent" />
              ))}
            </ul>
            <p className="text-xs text-text-secondary">
              Um pedido some daqui quando a pessoa responde. Você pode ter até 20 pedidos aguardando.
            </p>
          </>
        )}
      </section>
    </div>
  )
}
