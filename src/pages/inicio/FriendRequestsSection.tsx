import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, UserPlus } from 'lucide-react'
import * as friendsApi from '../../api/friends.api'
import { FRIEND_REQUESTS_QUERY_KEY } from '../../api/friends.api'
import { friendsPath } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { FriendRequestCard } from '../friends/FriendRequestCard'

/** Quantos pedidos o Início mostra; o resto fica em /amigos?aba=pedidos */
const SHOWN = 4

/**
 * Bloco "Pedidos de amizade" do Início (SPEC-20261108-1637): os pedidos recebidos pendentes, com Aceitar/Recusar no
 * próprio cartão e o link para a aba Pedidos. Sem pedidos recebidos o bloco some (os enviados ficam só em /amigos).
 */
export function FriendRequestsSection() {
  const { user } = useAuth()
  const requests = useQuery({
    queryKey: [...FRIEND_REQUESTS_QUERY_KEY, user?.id ?? 'anon'],
    queryFn: friendsApi.getFriendRequests,
    enabled: !!user?.id,
    staleTime: 30_000,
  })
  const received = requests.data?.received ?? []
  if (received.length === 0) return null

  const title = received.length === 1 ? '1 pedido de amizade' : `${received.length} pedidos de amizade`
  return (
    <section aria-labelledby="inicio-pedidos-de-amizade" data-inicio-section="pedidos-de-amizade" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="inicio-pedidos-de-amizade" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <UserPlus className="h-5 w-5 text-text-secondary" aria-hidden />
          {title}
        </h2>
        <Link
          to={friendsPath('pedidos')}
          className="inline-flex min-h-[36px] items-center gap-1 text-sm font-medium text-accent-blue hover:underline"
          data-inicio-friend-requests-all
        >
          Ver todos
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <ul className="flex flex-col gap-2" data-inicio-friend-requests>
        {received.slice(0, SHOWN).map((r) => (
          <FriendRequestCard key={r.id} request={r} direction="received" />
        ))}
      </ul>
    </section>
  )
}
