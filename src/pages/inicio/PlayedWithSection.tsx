import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Check, Clock, Handshake, UserPlus } from 'lucide-react'
import * as playersApi from '../../api/players.api'
import { PLAYED_WITH_QUERY_KEY } from '../../api/players.api'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ROUTES, friendsPath, playerProfilePath } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { useFriendshipActions } from '../../hooks/useFriendshipActions'
import { CARD_CONTROLS, CARD_LINK } from '../../utils/cardClick'
import type { PlayedWithPlayer } from '../../types/playerProfile.types'

/** Quantos aparecem no Início */
export const PLAYED_WITH_LIMIT = 8

function formatLast(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(iso))
  } catch {
    return iso
  }
}

/**
 * Bloco "Jogou com você" do Início (SPEC-20261108-1636): as contas que jogaram os mesmos torneios que a conta (dos dois
 * lados com a opção ligada), com foto, apelido, quantas vezes e a última data; o cartão abre o perfil público. Desde a
 * SPEC-20261108-1637 cada cartão traz a amizade: "Adicionar" (quando a privacidade de quem recebe deixa), "Pedido
 * enviado", "Responder" (leva aos pedidos) ou o selo "Amigos". Lista vazia (ninguém, ou a própria opção desligada) = o
 * bloco some. Bloqueados nunca aparecem (a API já tira).
 */
export function PlayedWithSection() {
  const { user } = useAuth()
  const played = useQuery({
    queryKey: [...PLAYED_WITH_QUERY_KEY, user?.id ?? 'anon'],
    queryFn: () => playersApi.getPlayedWith(PLAYED_WITH_LIMIT),
    enabled: !!user?.id,
    staleTime: 60_000,
  })
  const players = played.data ?? []
  if (players.length === 0) return null

  return (
    <section aria-labelledby="inicio-jogou-com-voce" data-inicio-section="jogou-com-voce" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="inicio-jogou-com-voce" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <Handshake className="h-5 w-5 text-text-secondary" aria-hidden />
          Jogou com você
        </h2>
        <Link
          to={`${ROUTES.MY_PROFILE}#privacidade`}
          className="inline-flex min-h-[36px] items-center text-sm font-medium text-accent-blue hover:underline"
          data-inicio-played-with-privacy
        >
          Privacidade
        </Link>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2" data-inicio-played-with>
        {players.map((p) => (
          <PlayedWithCard key={p.id} player={p} />
        ))}
      </ul>
    </section>
  )
}

function PlayedWithCard({ player: p }: { player: PlayedWithPlayer }) {
  const actions = useFriendshipActions()
  const place = [p.city, p.state].filter(Boolean).join(' · ')
  const times = p.timesPlayed === 1 ? '1 torneio juntos' : `${p.timesPlayed} torneios juntos`
  const requesting = actions.request.isPending && actions.request.variables?.handle === p.handle
  return (
    // min-w-0: item de grid não encolhe sozinho e o texto longo empurraria o cartão para fora da tela do celular.
    // relative + CARD_LINK no nome: o cartão inteiro abre o perfil e o botão da amizade fica acima do link
    <li
      className="relative flex min-h-[64px] min-w-0 items-center gap-3 overflow-hidden rounded-xl border border-border-default bg-bg-secondary px-4 py-3 transition-colors hover:border-accent-blue/50 hover:bg-bg-tertiary"
      data-inicio-played-with-player={p.handle}
      data-inicio-played-with-friendship={p.friendshipStatus}
    >
      <Avatar src={p.photoUrl} name={p.displayName} size="md" />
      <div className="min-w-0 flex-1">
        <Link to={playerProfilePath(p.handle)} className={`${CARD_LINK} block truncate font-semibold text-text-primary`}>
          {p.displayName}
        </Link>
        <p className="mt-0.5 truncate text-xs text-text-secondary">
          {times} · último em {formatLast(p.lastPlayedAt)}
          {place ? ` · ${place}` : ''}
        </p>
      </div>
      <div className={`${CARD_CONTROLS} shrink-0`}>
        {p.friendshipStatus === 'Friends' && (
          <Badge color="green">
            <Check className="mr-1 inline h-3 w-3" aria-hidden />
            Amigos
          </Badge>
        )}
        {p.friendshipStatus === 'RequestSent' && (
          <Badge color="gray">
            <Clock className="mr-1 inline h-3 w-3" aria-hidden />
            Pedido enviado
          </Badge>
        )}
        {p.friendshipStatus === 'RequestReceived' && (
          <Link
            to={friendsPath('pedidos')}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-border-input bg-bg-card px-3 text-sm font-medium text-text-primary hover:bg-bg-tertiary"
            data-inicio-played-with-respond
          >
            Responder
          </Link>
        )}
        {p.friendshipStatus === 'None' && p.canRequestFriendship && (
          <Button
            size="sm"
            loading={requesting}
            disabled={actions.busy}
            onClick={() => actions.request.mutate({ handle: p.handle, displayName: p.displayName })}
            aria-label={`Adicionar ${p.displayName} como amigo`}
            data-inicio-played-with-add
          >
            <UserPlus className="h-4 w-4" />
            Adicionar
          </Button>
        )}
      </div>
    </li>
  )
}
