import { useQuery } from '@tanstack/react-query'
import { Ban, Loader2 } from 'lucide-react'
import * as friendsApi from '../../api/friends.api'
import { BLOCKS_QUERY_KEY } from '../../api/friends.api'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { useFriendshipActions } from '../../hooks/useFriendshipActions'
import { formatDay } from './profileFormat'

/**
 * "Bloqueados" na seção Privacidade do Meu perfil (SPEC-20261108-1637): as contas que eu bloqueei, com Desbloquear.
 * Quem bloqueou é o único que desbloqueia; desbloqueado, os dois voltam a ser desconhecidos (sem amizade, sem pedido).
 */
export function BlockedUsersList() {
  const { user } = useAuth()
  const actions = useFriendshipActions()
  const blocks = useQuery({
    queryKey: [...BLOCKS_QUERY_KEY, user?.id ?? 'anon'],
    queryFn: friendsApi.getBlocks,
    enabled: !!user?.id,
    staleTime: 30_000,
  })
  const list = blocks.data ?? []

  return (
    <div className="mt-4 border-t border-border-default pt-4" data-privacy-blocks>
      <p id="privacidade-bloqueados" className="flex items-center gap-2 text-sm font-medium text-text-primary">
        <Ban className="h-4 w-4 text-text-secondary" aria-hidden />
        Bloqueados
      </p>
      <p className="mt-0.5 text-sm text-text-secondary">
        Quem você bloqueou não vê o seu perfil, não aparece em “Jogou com você” e não pode pedir amizade (nem você a ele).
        Bloqueie pelo menu “⋯” do perfil da pessoa.
      </p>
      {blocks.isLoading && (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-text-secondary" aria-label="Carregando" />
        </div>
      )}
      {blocks.isError && !blocks.data && (
        <p className="mt-3 text-sm text-text-secondary">Não foi possível carregar a lista de bloqueados.</p>
      )}
      {blocks.data && list.length === 0 && (
        <p className="mt-3 text-sm text-text-secondary" data-privacy-blocks-empty>
          Você não bloqueou ninguém.
        </p>
      )}
      {list.length > 0 && (
        <ul role="list" aria-labelledby="privacidade-bloqueados" className="mt-3 divide-y divide-border-default">
          {list.map((b) => {
            const unblocking = actions.unblock.isPending && actions.unblock.variables?.handle === b.handle
            return (
              <li key={b.id} className="flex items-center gap-3 py-2" data-privacy-blocked={b.handle}>
                <Avatar src={b.photoUrl} name={b.displayName} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-text-primary">{b.displayName}</span>
                  <span className="block break-words text-xs text-text-secondary">
                    @{b.handle} · bloqueado em {formatDay(b.blockedAt)}
                  </span>
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={unblocking}
                  disabled={actions.busy}
                  onClick={() => actions.unblock.mutate({ handle: b.handle, displayName: b.displayName })}
                  data-privacy-unblock
                >
                  Desbloquear
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
