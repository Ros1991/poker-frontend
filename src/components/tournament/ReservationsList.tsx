import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { BookmarkCheck, MessageCircle, UserPlus, X } from 'lucide-react'
import { toast } from 'sonner'
import * as chatApi from '../../api/chat.api'
import { CONVERSATIONS_QUERY_KEY } from '../../api/chat.api'
import * as entriesApi from '../../api/entries.api'
import * as joinRequestsApi from '../../api/joinRequests.api'
import { RESERVATIONS_KEY } from '../../api/joinRequests.api'
import { conversationPath } from '../../constants/routes'
import { cn } from '../../utils/cn'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { apiErrorMessage } from '../dealer/terminalFormat'
import { OUTSIDE_TOP_N_TITLE, formatMoney, outsideTopNError, outsideTopNQuestion, type OutsideTopNError } from '../../utils/seasonFinal'
import { SeatingChangesDialog } from './SeatingChangesDialog'
import { seatCountsText } from './seatingText'
import { invalidateJoinRequests } from './joinRequestQueries'
import type { BulkCreateEntriesResult, SeatingResult } from '../../types/entry.types'
import type { Reservation } from '../../types/joinRequest.types'

interface ReservationsListProps {
  tournamentId: string
  /** `panel`: aba Jogadores do painel (grade); `terminal`: a tela Jogadores do terminal (lista) */
  variant: 'panel' | 'terminal'
  /** Quem gerencia: "Remover reserva" e "Conversar" (o dealer por QR só inscreve) */
  canManage: boolean
  /** Inscrever está liberado (rascunho, inscrições abertas ou em andamento; caixa aberto) */
  canRegister: boolean
  /** Depois de inscrever ou remover (quem chama relê as inscrições e as mesas) */
  onChanged?: () => void
  /** Intervalo de releitura enquanto o torneio está vivo (o painel usa 8 s, como as inscrições) */
  refetchIntervalMs?: number | false
}

/** "Fulano inscrito — Mesa 1, lugar 3" (sem mesas no plano, só o nome) — o mesmo texto do "Adicionar jogadores" */
function registeredToast(name: string, result: BulkCreateEntriesResult): string {
  const { seating } = result
  if (!seating.tablesEnabled) return `${name} inscrito.`
  const ids = new Set(result.entries.map((e) => e.id))
  const seated = seating.seated.filter((s) => ids.has(s.entryId))
  if (seated.length === 0) return `${name} inscrito.`
  if (seated.length === 1) return `${name} inscrito — ${seated[0].tableName}, lugar ${seated[0].seatNumber}`
  return `${name} inscrito — ${seatCountsText(seated)}`
}

/**
 * Fila "Reservas" (SPEC-20261108-1639, D7): as vagas aprovadas que ainda não viraram inscrição, acima dos jogadores na aba
 * Jogadores do painel e na tela Jogadores do terminal. "Inscrever" de um toque faz a inscrição normal (o mesmo lote do
 * "Adicionar jogadores", com o jogador já escolhido: nasce pendente, senta e avisa quem muda de lugar); "Remover reserva"
 * (só quem gerencia) tira da fila e a primeira da espera sobe. Sem reservas o bloco some. A fila vem reduzida (nome de
 * exibição, foto, jogador) — o recado do interessado fica só na lista de pedidos de quem gerencia.
 */
export function ReservationsList({ tournamentId, variant, canManage, canRegister, onChanged, refetchIntervalMs = false }: ReservationsListProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [removing, setRemoving] = useState<Reservation | null>(null)
  const [changes, setChanges] = useState<SeatingResult | null>(null)
  // Final da temporada só para o Top N (SPEC-20261210-1358, D3): o reservado está fora da lista — pergunta antes
  const [topNAsk, setTopNAsk] = useState<{ ask: OutsideTopNError; reservation: Reservation } | null>(null)

  const { data: reservations = [] } = useQuery({
    queryKey: RESERVATIONS_KEY(tournamentId),
    queryFn: () => joinRequestsApi.getReservations(tournamentId),
    refetchInterval: refetchIntervalMs,
  })

  function refresh() {
    invalidateJoinRequests(queryClient, tournamentId)
    void queryClient.invalidateQueries({ queryKey: ['tournament', tournamentId] })
    void queryClient.invalidateQueries({ queryKey: ['tables', tournamentId] })
    void queryClient.invalidateQueries({ queryKey: ['history', tournamentId] })
    onChanged?.()
  }

  const register = useMutation({
    mutationFn: ({ r, confirmOutsideTopN }: { r: Reservation; confirmOutsideTopN: boolean }) =>
      entriesApi.bulkCreate(tournamentId, [r.personId!], { confirmOutsideTopN }),
    onSuccess: (result, { r }) => {
      setTopNAsk(null)
      toast.success(registeredToast(r.displayName, result))
      refresh()
      if (result.seating.moves.length > 0) setChanges(result.seating)
    },
    onError: (err, { r }) => {
      const late = outsideTopNError(err)
      if (late) {
        setTopNAsk({ ask: late, reservation: r })
        return
      }
      toast.error(apiErrorMessage(err, 'Não foi possível inscrever.'))
      refresh()
    },
  })

  const remove = useMutation({
    mutationFn: (r: Reservation) => joinRequestsApi.removeReservation(tournamentId, r.id),
    onSuccess: (_r, r) => {
      toast.success(`Reserva de ${r.displayName} removida.`)
      setRemoving(null)
      refresh()
    },
    onError: (err) => {
      toast.error(apiErrorMessage(err, 'Não foi possível remover a reserva.'))
      setRemoving(null)
      refresh()
    },
  })

  const talk = useMutation({
    mutationFn: (r: Reservation) => chatApi.openTournamentRequestConversation(r.id),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
      navigate(conversationPath(result.conversation.id))
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Não foi possível abrir a conversa.')),
  })

  if (reservations.length === 0) return null

  const busyId = register.isPending ? register.variables?.r.id : remove.isPending ? remove.variables?.id : null
  const panel = variant === 'panel'

  return (
    <section data-section="reservations" className={panel ? undefined : 'mb-3'}>
      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
        <BookmarkCheck className="h-3.5 w-3.5 text-accent-gold-deep" aria-hidden />
        Reservas ({reservations.length})
      </h3>
      <ul
        className={cn(
          panel ? 'grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-2' : 'flex flex-col gap-1.5',
        )}
      >
        {reservations.map((r) => {
          const name = r.displayName
          return (
            <li
              key={r.id}
              // Nome e origem à esquerda; os botões descem para a linha de baixo quando não cabem ao lado (celular com a vaga
              // de satélite, cujo texto é mais longo — SPEC-20261210-1400)
              className="flex min-h-[56px] flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-lg border border-dashed border-accent-gold/60 bg-bg-card p-2"
              data-reservation={r.id}
              data-reservation-person={r.personId ?? ''}
            >
              <span className="flex min-w-0 flex-1 basis-44 items-center gap-2.5">
                <Avatar src={r.photoUrl} name={name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-text-primary">{name}</span>
                  {/* Vaga de satélite (SPEC-20261210-1400): a origem e o buy-in já pago; a reserva comum fica como antes */}
                  {r.seatFromTournamentId ? (
                    <span className="block text-xs leading-snug text-accent-gold-deep" data-reservation-seat={r.seatFromTournamentId}>
                      <span className="block truncate">Vaga pelo satélite {r.seatFromTournamentName ?? 'do final'}</span>
                      {r.seatValue != null && <span className="block truncate">buy-in de {formatMoney(r.seatValue)} pago</span>}
                    </span>
                  ) : (
                    <span className="block truncate text-xs text-text-secondary">Vaga reservada · ainda não inscrito</span>
                  )}
                </span>
              </span>
              <span className="ml-auto flex shrink-0 items-center gap-1">
                {canManage && r.hasAccount && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="min-h-[44px] shrink-0 px-2"
                    onClick={() => talk.mutate(r)}
                    loading={talk.isPending && talk.variables?.id === r.id}
                    disabled={!!busyId}
                    aria-label={`Conversar com ${name}`}
                    data-reservation-talk
                  >
                    <MessageCircle className="h-4 w-4" />
                  </Button>
                )}
                {canManage && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="min-h-[44px] shrink-0 px-2 text-accent-red-deep"
                    onClick={() => setRemoving(r)}
                    disabled={!!busyId}
                    aria-label={`Remover reserva de ${name}`}
                    data-reservation-remove
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
                {canRegister && r.personId && (
                  <Button
                    size="sm"
                    className="min-h-[44px] shrink-0"
                    onClick={() => register.mutate({ r, confirmOutsideTopN: false })}
                    loading={register.isPending && register.variables?.r.id === r.id}
                    disabled={!!busyId}
                    data-reservation-register
                  >
                    <UserPlus className="h-4 w-4" />
                    Inscrever
                  </Button>
                )}
              </span>
            </li>
          )
        })}
      </ul>

      <ConfirmDialog
        isOpen={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing)}
        title="Remover reserva"
        message={
          removing?.seatFromTournamentId
            ? `Remover a vaga de ${removing.displayName} pelo satélite ${removing.seatFromTournamentName ?? ''}? O valor da vaga${
                removing.seatValue != null ? ` (${formatMoney(removing.seatValue)})` : ''
              } vira prêmio deste final e a vaga não volta; se houver lista de espera, a primeira sobe.`
            : removing
              ? `Remover a reserva de ${removing.displayName}? A pessoa é avisada e pode pedir a vaga de novo; se houver lista de espera, a primeira sobe.`
              : ''
        }
        confirmLabel="Remover"
        variant="danger"
        loading={remove.isPending}
      />
      {/* Fora do Top N do final (SPEC-20261210-1358): "Sim, inscrever" repete com a confirmação */}
      <ConfirmDialog
        isOpen={!!topNAsk}
        onClose={() => setTopNAsk(null)}
        onConfirm={() => topNAsk && register.mutate({ r: topNAsk.reservation, confirmOutsideTopN: true })}
        title={OUTSIDE_TOP_N_TITLE}
        message={topNAsk ? outsideTopNQuestion(topNAsk.ask) : ''}
        confirmLabel="Sim, inscrever"
        cancelLabel="Não"
        variant="warning"
        loading={register.isPending}
      />
      <SeatingChangesDialog seating={changes} onClose={() => setChanges(null)} />
    </section>
  )
}
