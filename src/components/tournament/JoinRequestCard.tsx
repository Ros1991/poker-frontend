import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Check, MessageCircle, Ticket } from 'lucide-react'
import { toast } from 'sonner'
import * as chatApi from '../../api/chat.api'
import { CONVERSATIONS_QUERY_KEY } from '../../api/chat.api'
import * as joinRequestsApi from '../../api/joinRequests.api'
import { conversationPath, playerProfilePath } from '../../constants/routes'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { apiErrorMessage, formatTime } from '../dealer/terminalFormat'
import type { JoinRequest } from '../../types/joinRequest.types'
import { invalidateJoinRequests } from './joinRequestQueries'

interface JoinRequestCardProps {
  request: JoinRequest
  /** Linha acima do pedido (Início: o torneio e o clube) */
  context?: string
  onDecided?: (action: 'approve' | 'decline', request: JoinRequest) => void
}

/**
 * Pedido de vaga aguardando (SPEC-20261108-1639) com Aprovar/Recusar e Conversar — o mesmo card no topo do painel do
 * torneio (junto dos pedidos de vínculo e de dealer) e no Início. Conta (foto, nome público) e o recado dela.
 * Aprovar = reservar: o jogador entra no clube já vinculado e vai para a fila "Reservas" (ou para a lista de espera, se
 * as vagas acabaram).
 */
export function JoinRequestCard({ request, context, onDecided }: JoinRequestCardProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const decide = useMutation({
    mutationFn: ({ action }: { action: 'approve' | 'decline' }) =>
      action === 'approve'
        ? joinRequestsApi.approve(request.tournamentId, request.id)
        : joinRequestsApi.decline(request.tournamentId, request.id),
    onSuccess: (result, { action }) => {
      if (action === 'approve') {
        toast.success(
          result.status === 'Waitlisted'
            ? `As vagas acabaram: ${request.userName} entrou na lista de espera (${result.waitlistPosition}º).`
            : `Vaga de ${request.userName} reservada. Inscreva pela fila Reservas no dia.`,
        )
      } else {
        toast.success(`Pedido de ${request.userName} recusado.`)
      }
      invalidateJoinRequests(queryClient, request.tournamentId)
      onDecided?.(action, request)
    },
    onError: (err, { action }) => {
      toast.error(apiErrorMessage(err, action === 'approve' ? 'Não foi possível reservar a vaga.' : 'Não foi possível recusar o pedido.'))
      invalidateJoinRequests(queryClient, request.tournamentId)
    },
  })

  const talk = useMutation({
    mutationFn: () => chatApi.openTournamentRequestConversation(request.id),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
      navigate(conversationPath(result.conversation.id))
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Não foi possível abrir a conversa.')),
  })

  const busy = decide.isPending
  const action = decide.variables?.action

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-accent-gold/40 bg-accent-gold-soft p-4 sm:flex-row sm:items-center"
      data-join-request={request.id}
      data-join-request-status={request.status}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <button
          type="button"
          onClick={() => navigate(playerProfilePath(request.userHandle))}
          className="shrink-0 rounded-full"
          aria-label={`Perfil de ${request.userName}`}
        >
          <Avatar src={request.userPhotoUrl} name={request.userName} size="md" />
        </button>
        <div className="min-w-0 flex-1">
          {context && <p className="truncate text-xs text-text-secondary">{context}</p>}
          <p className="text-sm text-text-primary">
            <span className="font-bold">{request.userName}</span> quer jogar
          </p>
          {request.message && (
            <p className="mt-0.5 break-words text-sm text-text-secondary" data-join-request-message>
              “{request.message}”
            </p>
          )}
          <p className="mt-0.5 text-xs tabular-nums text-text-secondary">Pediu às {formatTime(request.requestedAt)}</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:flex">
        <Button
          variant="success"
          className="min-h-[44px] sm:min-w-[120px]"
          loading={busy && action === 'approve'}
          disabled={busy}
          onClick={() => decide.mutate({ action: 'approve' })}
          data-join-request-approve
        >
          <Check className="h-4 w-4" />
          Aprovar
        </Button>
        <Button
          variant="secondary"
          className="min-h-[44px] sm:min-w-[100px]"
          loading={busy && action === 'decline'}
          disabled={busy}
          onClick={() => decide.mutate({ action: 'decline' })}
          data-join-request-decline
        >
          Recusar
        </Button>
        <Button
          variant="ghost"
          className="min-h-[44px]"
          loading={talk.isPending}
          disabled={busy}
          onClick={() => talk.mutate()}
          aria-label={`Conversar com ${request.userName}`}
          data-join-request-talk
        >
          <MessageCircle className="h-4 w-4" />
          <span className="sm:hidden">Conversar</span>
        </Button>
      </div>
      <Ticket className="hidden" aria-hidden />
    </div>
  )
}
