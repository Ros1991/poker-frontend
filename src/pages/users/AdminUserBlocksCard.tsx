import { useQuery } from '@tanstack/react-query'
import { Ban, Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import * as friendsApi from '../../api/friends.api'
import { adminUserBlocksQueryKey } from '../../api/friends.api'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import type { AdminBlockEntry } from '../../types/friends.types'
import { formatDayTime } from './adminUserFormat'

/**
 * Seção "Bloqueios" da ficha da conta na Administração (SPEC-20261108-1637): quem esta conta bloqueou e quem a bloqueou,
 * com data — só leitura, para suporte (desbloquear é da própria pessoa, em Meu perfil › Privacidade).
 */
export function AdminUserBlocksCard({ userId }: { userId: string }) {
  const blocks = useQuery({
    queryKey: adminUserBlocksQueryKey(userId),
    queryFn: () => friendsApi.getAdminUserBlocks(userId),
    staleTime: 30_000,
  })

  return (
    <section className="rounded-xl border border-border-default bg-bg-card p-4 shadow-sm sm:p-5" data-user-blocks>
      <div className="mb-4 flex items-center gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-blue-soft text-accent-blue"
          aria-hidden="true"
        >
          <Ban className="h-5 w-5" />
        </span>
        <h2 className="text-lg font-bold text-text-primary">Bloqueios</h2>
      </div>

      {blocks.isLoading && (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" aria-label="Carregando" />
        </div>
      )}
      {blocks.isError && (
        <p className="text-sm text-text-secondary">Não foi possível carregar os bloqueios desta conta.</p>
      )}
      {blocks.data && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <BlockList title="Bloqueou" empty="Esta conta não bloqueou ninguém." entries={blocks.data.made} kind="made" />
          <BlockList title="Foi bloqueada por" empty="Ninguém bloqueou esta conta." entries={blocks.data.received} kind="received" />
        </div>
      )}
    </section>
  )
}

function BlockList({ title, empty, entries, kind }: { title: string; empty: string; entries: AdminBlockEntry[]; kind: string }) {
  return (
    <div data-user-blocks-list={kind}>
      <h3 className="mb-2 text-sm font-semibold text-text-secondary">{title}</h3>
      {entries.length === 0 ? (
        <p className="text-sm text-text-secondary">{empty}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border-default">
          {entries.map((e) => (
            <Row key={e.userId} entry={e} />
          ))}
        </ul>
      )}
    </div>
  )
}

function Row({ entry: e }: { entry: AdminBlockEntry }): ReactNode {
  return (
    <li className="flex items-center gap-3 py-2 text-sm" data-user-block={e.userId}>
      <Avatar src={e.photoUrl} name={e.fullName} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-text-primary">
          {e.fullName} <span className="text-text-secondary">@{e.handle}</span>
        </span>
        <span className="block truncate text-xs text-text-secondary">em {formatDayTime(e.blockedAt)}</span>
      </span>
      {!e.isActive && <Badge color="gray">Inativa</Badge>}
    </li>
  )
}
