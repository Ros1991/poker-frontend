import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Award,
  Ban,
  Check,
  ChevronLeft,
  Clock,
  Eye,
  Handshake,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  MoreVertical,
  Pencil,
  Trophy,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import * as playersApi from '../../api/players.api'
import { PLAYER_PROFILE_QUERY_KEY } from '../../api/players.api'
import * as chatApi from '../../api/chat.api'
import { canMessageQueryKey } from '../../api/chat.api'
import { useOpenConversation } from '../../hooks/useOpenConversation'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { PROFILE_PREVIEW_PARAM, ROUTES, friendsPath, playerProfilePath, publicRankingPath } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { useFriendshipActions } from '../../hooks/useFriendshipActions'
import { cn } from '../../utils/cn'
import { errorStatus } from '../../utils/httpErrors'
import type { FriendUser } from '../../types/friends.types'
import type { PlayerProfile, PlayerProfileHomeGame, PlayerSeasonStats } from '../../types/playerProfile.types'

const linkButton =
  'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-border-input bg-bg-card px-3 text-sm font-medium text-text-primary transition-colors hover:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue'

/**
 * Perfil público do jogador (SPEC-20261108-1636): `/jogador/:handle`, dentro do AppLayout (qualquer papel logado).
 * Foto, apelido (ou primeiro nome), @handle, cidade/UF, bio, clubes em comum com quem vê (os rankings públicos levam
 * a /r/slug), os números da temporada do ano e as conquistas (placeholder "em breve"). A visibilidade é decidida pela
 * API: `isPrivate` mostra só foto e apelido com "perfil privado". `?preview=visitante` (a dona, vindo do Meu perfil)
 * pede à API a regra de desconhecido e mostra a faixa de pré-visualização. Nome completo, e-mail, WhatsApp e dinheiro
 * de terceiros nunca chegam aqui — nem no DTO.
 *
 * Amizade (SPEC-20261108-1637): o botão segue a relação que a API devolve — Adicionar (quando a privacidade de quem
 * recebe deixa; senão só o motivo), Pedido enviado (cancelar), Responder (aceitar · recusar) ou Amigos ✓ — e o menu
 * "⋯" tem Desfazer amizade e Bloquear (com confirmação; depois de bloquear o perfil some, então a tela volta ao Início).
 * A contagem de amigos e os amigos em comum só vêm quando quem vê pode ver o perfil completo.
 *
 * Mensagens (SPEC-20261108-1638): "Enviar mensagem" aparece quando a API diz que quem vê pode abrir conversa com a conta
 * (`GET me/conversations/with/{id}`: amigos, ou organizador liberado pela privacidade dela) e leva à conversa.
 */
export function PlayerProfilePage() {
  const { handle = '' } = useParams<{ handle: string }>()
  const [params] = useSearchParams()
  const preview = params.get('preview') === PROFILE_PREVIEW_PARAM
  const { user } = useAuth()

  const profile = useQuery({
    queryKey: [...PLAYER_PROFILE_QUERY_KEY, handle.toLowerCase(), preview ? 'preview' : 'view', user?.id ?? 'anon'],
    queryFn: () => playersApi.getPlayerProfile(handle, { preview }),
    enabled: handle.length > 0,
    staleTime: 30_000,
    retry: (count, error) => errorStatus(error) !== 404 && count < 2,
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [handle])

  const notFound = profile.isError && errorStatus(profile.error) === 404

  return (
    <div className="mx-auto max-w-3xl space-y-6" data-player-profile={handle}>
      {profile.isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-text-muted" aria-label="Carregando" />
        </div>
      )}

      {notFound && (
        <div className="rounded-xl border border-border-default bg-bg-card p-8 text-center" data-player-profile-state="not-found">
          <h1 className="text-xl font-bold text-text-primary">Jogador não encontrado</h1>
          <p className="mt-2 text-sm text-text-secondary">
            Confira o endereço: o apelido pode ter mudado ou a conta não existe mais.
          </p>
          <Link to={ROUTES.INICIO} className={cn(linkButton, 'mt-4')}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
            Voltar ao Início
          </Link>
        </div>
      )}

      {profile.isError && !notFound && (
        <div className="rounded-xl border border-accent-red/30 bg-accent-red-soft p-6 text-center">
          <p className="text-text-primary">Não foi possível carregar o perfil.</p>
          <button type="button" className={cn(linkButton, 'mt-3')} onClick={() => void profile.refetch()}>
            Tentar de novo
          </button>
        </div>
      )}

      {profile.data && <ProfileContent profile={profile.data} />}
    </div>
  )
}

function ProfileContent({ profile }: { profile: PlayerProfile }) {
  const place = [profile.city, profile.state].filter(Boolean).join(' · ')
  // Para terceiros, zero amigos não vira texto (a dona vê '0 amigos' como link para /amigos)
  const friendCountText =
    profile.friendCount === null || (profile.friendCount === 0 && !profile.isOwner)
      ? null
      : profile.friendCount === 1
        ? '1 amigo'
        : `${profile.friendCount} amigos`
  return (
    <>
      {profile.isPreview && (
        <div
          className="flex items-start gap-3 rounded-xl border border-accent-blue/40 bg-accent-blue-soft p-4"
          data-player-profile-preview
        >
          <Eye className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text-primary">É assim que os outros veem o seu perfil</p>
            <p className="mt-0.5 text-sm text-text-secondary">
              Pré-visualização como um desconhecido: quem não é seu amigo vê exatamente isto.
            </p>
          </div>
          <Link
            to={`${ROUTES.MY_PROFILE}#perfil-publico`}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-sm font-medium text-accent-blue hover:underline"
          >
            <Pencil className="h-4 w-4" aria-hidden />
            Editar
          </Link>
        </div>
      )}

      <header className="rounded-xl border border-border-default bg-bg-card p-5 sm:p-6" data-player-profile-header>
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
          <Avatar src={profile.photoUrl} name={profile.displayName} size="3xl" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold text-text-primary" data-player-profile-name>
              {profile.displayName}
            </h1>
            <p className="mt-0.5 truncate text-sm text-text-secondary" data-player-profile-handle>
              @{profile.handle}
            </p>
            {!profile.isPrivate && (place || friendCountText) && (
              <p className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-text-secondary sm:justify-start">
                {place && (
                  <span className="inline-flex items-center gap-1" data-player-profile-place>
                    <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                    {place}
                  </span>
                )}
                {friendCountText &&
                  (profile.isOwner ? (
                    <Link to={friendsPath()} className="inline-flex items-center gap-1 font-medium text-accent-blue hover:underline" data-player-profile-friend-count>
                      <Handshake className="h-4 w-4 shrink-0" aria-hidden />
                      {friendCountText}
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1" data-player-profile-friend-count>
                      <Handshake className="h-4 w-4 shrink-0" aria-hidden />
                      {friendCountText}
                    </span>
                  ))}
              </p>
            )}
            {!profile.isPrivate && profile.bio && (
              <p className="mt-3 whitespace-pre-line text-sm text-text-primary" data-player-profile-bio>
                {profile.bio}
              </p>
            )}
            {profile.isPrivate && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-bg-tertiary px-3 py-2 text-sm text-text-secondary" data-player-profile-state="private">
                <Lock className="h-4 w-4 shrink-0" aria-hidden />
                Perfil privado: este jogador mostra só a foto e o apelido.
              </p>
            )}
          </div>
          {profile.isOwner && (
            <div className="flex shrink-0 flex-col gap-2 sm:items-end">
              <Link to={`${ROUTES.MY_PROFILE}#perfil-publico`} className={linkButton} data-player-profile-edit>
                <Pencil className="h-4 w-4" aria-hidden />
                Editar perfil
              </Link>
              <Link to={playerProfilePath(profile.handle, { preview: true })} className={linkButton} data-player-profile-preview-link>
                <Eye className="h-4 w-4" aria-hidden />
                Ver como os outros veem
              </Link>
            </div>
          )}
          {profile.friendship && profile.friendship.status !== 'Self' && <FriendshipActions profile={profile} />}
        </div>
      </header>

      {!profile.isPrivate && (
        <>
          {profile.season && <SeasonSection season={profile.season} />}

          {!profile.isOwner && (
            <MutualFriendsSection friends={profile.mutualFriends} total={profile.mutualFriendCount} isPreview={profile.isPreview} />
          )}

          <section aria-labelledby="perfil-clubes" className="space-y-3" data-player-profile-clubs>
            <h2 id="perfil-clubes" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
              <Users className="h-5 w-5 text-text-secondary" aria-hidden />
              {profile.isOwner || profile.isPreview ? 'Clubes' : 'Clubes em comum'}
            </h2>
            {profile.commonHomeGames.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-5 text-center text-sm text-text-secondary">
                {profile.isOwner || profile.isPreview
                  ? 'Quem abre o seu perfil vê aqui os clubes que vocês têm em comum.'
                  : 'Vocês ainda não jogam no mesmo clube.'}
              </p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {profile.commonHomeGames.map((hg) => (
                  <ClubCard key={hg.id} homeGame={hg} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="perfil-conquistas" className="space-y-3" data-player-profile-achievements>
            <h2 id="perfil-conquistas" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
              <Award className="h-5 w-5 text-text-secondary" aria-hidden />
              Conquistas
            </h2>
            <p className="rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-5 text-center text-sm text-text-secondary">
              Em breve: as conquistas do jogador aparecem aqui.
            </p>
          </section>
        </>
      )}
    </>
  )
}

/**
 * O botão da amizade conforme a relação e o menu "⋯" (Desfazer amizade / Bloquear). Depois de bloquear o perfil deixa de
 * existir para quem bloqueou (404), então a tela volta ao Início.
 */
function FriendshipActions({ profile }: { profile: PlayerProfile }) {
  const navigate = useNavigate()
  const actions = useFriendshipActions()
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirm, setConfirm] = useState<'remove' | 'block' | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const relation = profile.friendship!
  const name = profile.displayName

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  function runConfirm() {
    if (confirm === 'remove') {
      actions.remove.mutate({ userId: profile.id, displayName: name }, { onSettled: () => setConfirm(null) })
    } else if (confirm === 'block') {
      actions.block.mutate(
        { handle: profile.handle, displayName: name },
        {
          onSuccess: () => navigate(ROUTES.INICIO, { replace: true }),
          onSettled: () => setConfirm(null),
        },
      )
    }
  }

  const main = (() => {
    switch (relation.status) {
      case 'Friends':
        return (
          <span
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-accent-green-soft px-3 text-sm font-semibold text-accent-green-deep"
            data-player-profile-friendship="Friends"
          >
            <Check className="h-4 w-4" aria-hidden />
            Amigos
          </span>
        )
      case 'RequestSent':
        return (
          <Button
            variant="secondary"
            size="sm"
            className="min-h-[40px]"
            loading={actions.cancel.isPending}
            disabled={actions.busy}
            onClick={() => actions.cancel.mutate({ id: relation.friendshipId!, displayName: name })}
            title="Cancelar o pedido"
            data-player-profile-friendship="RequestSent"
          >
            <Clock className="h-4 w-4" aria-hidden />
            Pedido enviado · cancelar
          </Button>
        )
      case 'RequestReceived':
        return (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end" data-player-profile-friendship="RequestReceived">
            <span className="w-full text-center text-xs text-text-secondary sm:text-right">{name} pediu a sua amizade</span>
            <Button
              variant="success"
              size="sm"
              className="min-h-[40px]"
              loading={actions.accept.isPending}
              disabled={actions.busy}
              onClick={() => actions.accept.mutate({ id: relation.friendshipId!, displayName: name })}
              data-player-profile-accept
            >
              <Check className="h-4 w-4" aria-hidden />
              Aceitar
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="min-h-[40px]"
              loading={actions.decline.isPending}
              disabled={actions.busy}
              onClick={() => actions.decline.mutate({ id: relation.friendshipId!, displayName: name })}
              data-player-profile-decline
            >
              <X className="h-4 w-4" aria-hidden />
              Recusar
            </Button>
          </div>
        )
      default:
        if (relation.canRequest) {
          return (
            <Button
              size="sm"
              className="min-h-[40px]"
              loading={actions.request.isPending}
              disabled={actions.busy}
              onClick={() => actions.request.mutate({ handle: profile.handle, displayName: name })}
              data-player-profile-friendship="None"
              data-player-profile-add
            >
              <UserPlus className="h-4 w-4" aria-hidden />
              Adicionar
            </Button>
          )
        }
        return (
          <p
            className="max-w-[220px] text-center text-xs text-text-secondary sm:text-right"
            data-player-profile-friendship="None"
            data-player-profile-cannot-request
          >
            {relation.cannotRequestReason ?? 'Este jogador não recebe pedidos de amizade.'}
          </p>
        )
    }
  })()

  return (
    <div className="flex shrink-0 flex-wrap items-start justify-center gap-2 sm:justify-end" data-player-profile-actions>
      {main}
      <MessageButton userId={profile.id} />
      <div ref={box} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Mais ações"
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-border-input bg-bg-card text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue"
          data-player-profile-menu
        >
          <MoreVertical className="h-5 w-5" aria-hidden />
        </button>
        {menuOpen && (
          <div
            role="menu"
            aria-label="Ações sobre o jogador"
            className="absolute right-0 top-full z-40 mt-1 w-56 rounded-xl border border-border-default bg-bg-secondary p-1 shadow-lg"
          >
            {relation.status === 'Friends' && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  setConfirm('remove')
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-text-primary transition-colors hover:bg-bg-tertiary"
                data-player-profile-remove
              >
                <UserMinus className="h-4 w-4 text-text-secondary" aria-hidden />
                Desfazer amizade
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                setConfirm('block')
              }}
              className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-accent-red-deep transition-colors hover:bg-accent-red-soft"
              data-player-profile-block
            >
              <Ban className="h-4 w-4" aria-hidden />
              Bloquear
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={confirm === 'remove'}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        title="Desfazer amizade"
        message={`Você e ${name} deixam de ser amigos. Ele não é avisado e vocês podem pedir amizade de novo quando quiserem.`}
        confirmLabel="Desfazer"
        variant="warning"
        loading={actions.remove.isPending}
      />
      <ConfirmDialog
        isOpen={confirm === 'block'}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        title={`Bloquear ${name}?`}
        message="Vocês deixam de ver o perfil um do outro, a amizade e os pedidos entre vocês somem e ele sai do seu “Jogou com você”. Ele não é avisado. Só você pode desbloquear, em Meu perfil › Privacidade."
        confirmLabel="Bloquear"
        variant="danger"
        loading={actions.block.isPending}
      />
    </div>
  )
}

/**
 * "Enviar mensagem" (SPEC-20261108-1638): só quando a API diz que dá para abrir (ou já existe) conversa com a conta —
 * amigos, ou organizador de um clube em que ela joga com a privacidade "Amigos e organizadores". Quem não pode não vê o botão.
 */
function MessageButton({ userId }: { userId: string }) {
  const can = useQuery({
    queryKey: canMessageQueryKey(userId),
    queryFn: () => chatApi.canMessage(userId),
    staleTime: 30_000,
  })
  const open = useOpenConversation()
  if (!can.data?.canOpen) return null
  return (
    <Button
      variant="secondary"
      size="sm"
      className="min-h-[40px]"
      loading={open.isPending}
      onClick={() => open.mutate({ userId })}
      data-player-profile-message
    >
      <MessageCircle className="h-4 w-4" aria-hidden />
      Enviar mensagem
    </Button>
  )
}

/** Amigos em comum entre quem vê e o perfil (até 6 com foto e apelido, "e mais N") */
function MutualFriendsSection({ friends, total, isPreview }: { friends: FriendUser[]; total: number; isPreview: boolean }) {
  const more = Math.max(0, total - friends.length)
  return (
    <section aria-labelledby="perfil-amigos-em-comum" className="space-y-3" data-player-profile-mutual={total}>
      <h2 id="perfil-amigos-em-comum" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
        <Handshake className="h-5 w-5 text-text-secondary" aria-hidden />
        Amigos em comum
        {total > 0 && <Badge color="blue">{total}</Badge>}
      </h2>
      {friends.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-5 text-center text-sm text-text-secondary">
          {isPreview ? 'Quem abre o seu perfil vê aqui os amigos que vocês têm em comum.' : 'Vocês ainda não têm amigos em comum.'}
        </p>
      ) : (
        <ul className="flex flex-wrap items-center gap-2">
          {friends.map((f) => (
            <li key={f.id}>
              <Link
                to={playerProfilePath(f.handle)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border-default bg-bg-card py-1 pl-1 pr-3 text-sm font-medium text-text-primary transition-colors hover:bg-bg-tertiary"
                data-player-profile-mutual-friend={f.handle}
              >
                <Avatar src={f.photoUrl} name={f.displayName} size="sm" />
                {f.displayName}
              </Link>
            </li>
          ))}
          {more > 0 && (
            <li className="text-sm text-text-secondary" data-player-profile-mutual-more>
              e mais {more}
            </li>
          )}
        </ul>
      )}
    </section>
  )
}

/** Os números da temporada do ano corrente (só inscrições vinculadas em torneios finalizados) */
function SeasonSection({ season }: { season: PlayerSeasonStats }) {
  const items = [
    { key: 'torneios', label: 'Torneios', value: String(season.tournaments) },
    { key: 'vitorias', label: 'Vitórias', value: String(season.wins) },
    { key: 'itm', label: 'Na premiação', value: String(season.inTheMoney) },
    { key: 'melhor', label: 'Melhor posição', value: season.bestPosition ? `${season.bestPosition}º` : '—' },
  ]
  return (
    <section aria-labelledby="perfil-temporada" className="space-y-3" data-player-profile-season>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="perfil-temporada" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <Trophy className="h-5 w-5 text-text-secondary" aria-hidden />
          Temporada {season.year}
        </h2>
        <Badge color="blue">Torneios finalizados</Badge>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {items.map((item) => (
          <div key={item.key} className="rounded-xl border border-border-default bg-bg-card px-3 py-2" data-player-profile-stat={item.key}>
            <dt className="truncate text-[11px] font-semibold uppercase tracking-wider text-text-secondary">{item.label}</dt>
            <dd className="mt-0.5 text-xl font-bold tabular-nums text-text-primary">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function ClubCard({ homeGame: hg }: { homeGame: PlayerProfileHomeGame }) {
  return (
    <li className="rounded-xl border border-border-default bg-bg-secondary px-4 py-3" data-player-profile-club={hg.id}>
      <h3 className="truncate font-semibold text-text-primary">{hg.label}</h3>
      {hg.publicRankings.length > 0 && (
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
          {hg.publicRankings.map((r) => (
            <li key={r.slug}>
              <Link
                to={publicRankingPath(r.slug)}
                className="inline-flex min-h-[32px] items-center gap-1 text-sm font-medium text-accent-blue hover:underline"
                data-player-profile-ranking={r.slug}
              >
                <Trophy className="h-3.5 w-3.5" aria-hidden />
                {r.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
