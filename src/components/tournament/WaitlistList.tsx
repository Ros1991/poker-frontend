import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Hourglass, X } from 'lucide-react'
import { toast } from 'sonner'
import * as joinRequestsApi from '../../api/joinRequests.api'
import { JOIN_REQUESTS_KEY } from '../../api/joinRequests.api'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { apiErrorMessage } from '../dealer/terminalFormat'
import { invalidateJoinRequests } from './joinRequestQueries'
import type { JoinRequest } from '../../types/joinRequest.types'

interface WaitlistListProps {
  tournamentId: string
  /** Intervalo de releitura enquanto o torneio está vivo (o painel usa 8 s, como as inscrições) */
  refetchIntervalMs?: number | false
}

/**
 * Lista de espera do torneio público (revisão da SPEC-20261108-1639), logo abaixo da fila "Reservas" na aba Jogadores do
 * painel — só para quem gerencia (a lista vem do mesmo GET join-requests dos cards do topo). Cada pessoa com a posição,
 * o nome público e a foto; "Aprovar agora" sobe fora da ordem se houver vaga (o servidor recusa sem vaga: remova uma
 * reserva ou aumente as vagas) e "Remover" tira da espera (a conta pode pedir de novo). Quem está na espera também sobe
 * sozinho quando uma reserva sai ou o organizador aumenta/tira o limite de vagas. Sem ninguém na espera o bloco some.
 */
export function WaitlistList({ tournamentId, refetchIntervalMs = false }: WaitlistListProps) {
  const queryClient = useQueryClient()
  const [removing, setRemoving] = useState<JoinRequest | null>(null)

  const { data } = useQuery({
    queryKey: JOIN_REQUESTS_KEY(tournamentId),
    queryFn: () => joinRequestsApi.getOverview(tournamentId),
    refetchInterval: refetchIntervalMs,
    retry: false,
  })
  const waitlist = data?.waitlist ?? []

  const approve = useMutation({
    mutationFn: (r: JoinRequest) => joinRequestsApi.approve(tournamentId, r.id),
    onSuccess: (_result, r) => {
      toast.success(`Vaga de ${r.userName} reservada. Inscreva pela fila Reservas no dia.`)
      invalidateJoinRequests(queryClient, tournamentId)
    },
    onError: (err) => {
      toast.error(apiErrorMessage(err, 'Não foi possível aprovar agora.'))
      invalidateJoinRequests(queryClient, tournamentId)
    },
  })

  const remove = useMutation({
    mutationFn: (r: JoinRequest) => joinRequestsApi.removeReservation(tournamentId, r.id),
    onSuccess: (_result, r) => {
      toast.success(`${r.userName} saiu da lista de espera.`)
      setRemoving(null)
      invalidateJoinRequests(queryClient, tournamentId)
    },
    onError: (err) => {
      toast.error(apiErrorMessage(err, 'Não foi possível remover da lista de espera.'))
      setRemoving(null)
      invalidateJoinRequests(queryClient, tournamentId)
    },
  })

  if (waitlist.length === 0) return null

  const busyId = approve.isPending ? approve.variables?.id : remove.isPending ? remove.variables?.id : null
  const noSpot = data?.spotsLeft === 0

  return (
    <section data-section="waitlist" data-waitlist-count={waitlist.length}>
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
        <Hourglass className="h-3.5 w-3.5 text-accent-blue" aria-hidden />
        Lista de espera ({waitlist.length})
      </h3>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-2">
        {waitlist.map((r) => (
          <li
            key={r.id}
            className="flex min-h-[56px] items-center gap-2.5 rounded-lg border border-dashed border-border-default bg-bg-card p-2"
            data-waitlist-item={r.id}
            data-waitlist-position={r.waitlistPosition ?? ''}
          >
            <span className="w-7 shrink-0 text-center text-sm font-bold tabular-nums text-text-secondary" aria-label={`Posição ${r.waitlistPosition ?? ''}`}>
              {r.waitlistPosition != null ? `${r.waitlistPosition}º` : '–'}
            </span>
            <Avatar src={r.userPhotoUrl} name={r.userName} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-text-primary">{r.userName}</span>
              <span className="block truncate text-xs text-text-secondary">
                Na lista de espera{noSpot ? ' · sem vaga agora' : ''}
              </span>
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="min-h-[44px] shrink-0 px-2 text-accent-red-deep"
              onClick={() => setRemoving(r)}
              disabled={!!busyId}
              aria-label={`Remover ${r.userName} da lista de espera`}
              data-waitlist-remove
            >
              <X className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="min-h-[44px] shrink-0"
              onClick={() => approve.mutate(r)}
              loading={approve.isPending && approve.variables?.id === r.id}
              disabled={!!busyId}
              title={noSpot ? 'Sem vaga agora: remova uma reserva ou aumente as vagas' : 'Reservar a vaga agora'}
              data-waitlist-approve
            >
              <Check className="h-4 w-4" />
              Aprovar agora
            </Button>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        isOpen={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing)}
        title="Remover da lista de espera"
        message={removing ? `Tirar ${removing.userName} da lista de espera? A pessoa é avisada e pode pedir a vaga de novo.` : ''}
        confirmLabel="Remover"
        variant="danger"
        loading={remove.isPending}
      />
    </section>
  )
}
