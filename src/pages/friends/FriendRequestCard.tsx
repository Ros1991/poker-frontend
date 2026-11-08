import { Link } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { playerProfilePath } from '../../constants/routes'
import { useFriendshipActions } from '../../hooks/useFriendshipActions'
import { CARD_CONTROLS, CARD_LINK } from '../../utils/cardClick'
import type { FriendRequest } from '../../types/friends.types'

const DAY_FORMAT = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

function formatWhen(iso: string): string {
  try {
    return DAY_FORMAT.format(new Date(iso))
  } catch {
    return iso
  }
}

/**
 * Um pedido de amizade (SPEC-20261108-1637): recebido (Aceitar / Recusar — quem pediu não é avisado da recusa) ou
 * enviado (Cancelar). O cartão abre o perfil de quem pediu; os botões ficam acima do link (CARD_CONTROLS). O mesmo
 * cartão na aba Pedidos de /amigos e no bloco do Início (só recebidos).
 */
export function FriendRequestCard({ request, direction }: { request: FriendRequest; direction: 'received' | 'sent' }) {
  const actions = useFriendshipActions()
  const u = request.user
  const place = [u.city, u.state].filter(Boolean).join(' · ')
  const accepting = actions.accept.isPending && actions.accept.variables?.id === request.id
  const declining = actions.decline.isPending && actions.decline.variables?.id === request.id
  const cancelling = actions.cancel.isPending && actions.cancel.variables?.id === request.id

  return (
    <li
      className="relative flex min-w-0 flex-col gap-3 rounded-xl border border-border-default bg-bg-secondary px-4 py-3 sm:flex-row sm:items-center"
      data-friend-request={request.id}
      data-friend-request-direction={direction}
      data-friend-request-handle={u.handle}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar src={u.photoUrl} name={u.displayName} size="md" />
        <div className="min-w-0 flex-1">
          <Link to={playerProfilePath(u.handle)} className={`${CARD_LINK} block truncate font-semibold text-text-primary`}>
            {u.displayName}
          </Link>
          <p className="mt-0.5 truncate text-xs text-text-secondary">
            @{u.handle}
            {place ? ` · ${place}` : ''}
            {' · '}
            {direction === 'received' ? 'pediu em' : 'enviado em'} {formatWhen(request.requestedAt)}
          </p>
        </div>
      </div>
      <div className={`${CARD_CONTROLS} grid grid-cols-2 gap-2 sm:flex`}>
        {direction === 'received' ? (
          <>
            <Button
              variant="success"
              className="sm:min-w-[110px]"
              loading={accepting}
              disabled={actions.busy}
              onClick={() => actions.accept.mutate({ id: request.id, displayName: u.displayName })}
              data-friend-request-accept
            >
              <Check className="h-4 w-4" />
              Aceitar
            </Button>
            <Button
              variant="secondary"
              className="sm:min-w-[110px]"
              loading={declining}
              disabled={actions.busy}
              onClick={() => actions.decline.mutate({ id: request.id, displayName: u.displayName })}
              data-friend-request-decline
            >
              <X className="h-4 w-4" />
              Recusar
            </Button>
          </>
        ) : (
          <Button
            variant="secondary"
            className="col-span-2 sm:min-w-[110px]"
            loading={cancelling}
            disabled={actions.busy}
            onClick={() => actions.cancel.mutate({ id: request.id, displayName: u.displayName })}
            data-friend-request-cancel
          >
            <X className="h-4 w-4" />
            Cancelar pedido
          </Button>
        )}
      </div>
    </li>
  )
}
