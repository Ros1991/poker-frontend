import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Link2 } from 'lucide-react'
import { toast } from 'sonner'
import * as playerLinkApi from '../../api/playerLink.api'
import { LINK_REQUESTS_KEY, TOURNAMENT_INVITE_KEY } from '../../api/playerLink.api'
import { INICIO_QUERY_KEY } from '../../api/inicio.api'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { apiErrorMessage, formatTime } from '../dealer/terminalFormat'
import { linkRequestUserLabel } from '../../types/playerLink.types'
import type { LinkRequest } from '../../types/playerLink.types'

interface LinkRequestCardProps {
  request: LinkRequest
  /** Linha acima do pedido (Início: o torneio e o clube) */
  context?: string
  /** Depois de aprovar/recusar (além das consultas invalidadas aqui) */
  onDecided?: (action: 'approve' | 'decline', request: LinkRequest) => void
}

/**
 * Pedido de vínculo "sou eu" (SPEC-20261108-1632) com Aprovar/Recusar — o mesmo card no topo do painel do torneio (junto
 * dos pedidos de dealer), na janela do convite e no Início. Conta (foto e nome) → jogador escolhido (foto e apelido);
 * em "não estou na lista", o e-mail da conta para o organizador cadastrar o jogador (o vínculo pelo e-mail é automático)
 * e só o Dispensar.
 */
export function LinkRequestCard({ request, context, onDecided }: LinkRequestCardProps) {
  const queryClient = useQueryClient()
  const who = linkRequestUserLabel(request)

  const decide = useMutation({
    mutationFn: ({ action }: { action: 'approve' | 'decline' }) =>
      action === 'approve'
        ? playerLinkApi.approve(request.tournamentId, request.id)
        : playerLinkApi.decline(request.tournamentId, request.id),
    onSuccess: (result, { action }) => {
      if (action === 'approve') {
        toast.success(
          result.emailCopied
            ? `${who} vinculado a ${request.personName}. O e-mail da conta foi para o cadastro.`
            : `${who} vinculado a ${request.personName}.`,
        )
      } else {
        toast.success(request.notInList ? `Aviso de ${who} dispensado.` : `Pedido de ${who} recusado.`)
      }
      refresh()
      onDecided?.(action, request)
    },
    onError: (err, { action }) => {
      toast.error(
        apiErrorMessage(err, action === 'approve' ? 'Não foi possível aprovar o vínculo.' : 'Não foi possível recusar o pedido.'),
      )
      // 400/409 (venceu, jogador já vinculado…): a lista do servidor já mudou
      refresh()
    },
  })

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: LINK_REQUESTS_KEY(request.tournamentId) })
    void queryClient.invalidateQueries({ queryKey: TOURNAMENT_INVITE_KEY(request.tournamentId) })
    void queryClient.invalidateQueries({ queryKey: INICIO_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: ['entries', request.tournamentId] })
  }

  const busy = decide.isPending
  const action = decide.variables?.action

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-accent-blue/30 bg-accent-blue-soft p-4 sm:flex-row sm:items-center"
      data-link-request={request.id}
      data-link-request-kind={request.notInList ? 'not-in-list' : 'claim'}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Avatar src={request.userPhotoUrl} name={who} size="md" />
        <div className="min-w-0 flex-1">
          {context && <p className="truncate text-xs text-text-secondary">{context}</p>}
          {request.notInList ? (
            <>
              <p className="text-sm text-text-primary">
                <span className="font-bold">{who}</span> quer entrar no torneio, não está na lista
              </p>
              {request.userEmail && (
                <p className="mt-0.5 text-xs text-text-secondary">
                  Cadastre o jogador com o e-mail{' '}
                  <span className="break-all font-medium text-text-primary" data-link-request-email>
                    {request.userEmail}
                  </span>{' '}
                  e o vínculo é automático.
                </p>
              )}
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text-primary">
              <span className="font-bold">{who}</span>
              <span className="text-text-secondary">diz que é</span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Avatar src={request.personPhotoUrl} name={request.personName ?? 'Jogador'} size="sm" />
                {request.personName}
              </span>
            </div>
          )}
          <p className="mt-0.5 text-xs tabular-nums text-text-secondary">
            Pediu às {formatTime(request.requestedAt)} · o pedido vale por 24 h
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        {!request.notInList && (
          <Button
            variant="success"
            className="min-h-[44px] sm:min-w-[120px]"
            loading={busy && action === 'approve'}
            disabled={busy}
            onClick={() => decide.mutate({ action: 'approve' })}
            data-link-request-approve
          >
            <Link2 className="h-4 w-4" />
            Aprovar
          </Button>
        )}
        <Button
          variant="secondary"
          className={request.notInList ? 'col-span-2 min-h-[44px] sm:min-w-[120px]' : 'min-h-[44px] sm:min-w-[120px]'}
          loading={busy && action === 'decline'}
          disabled={busy}
          onClick={() => decide.mutate({ action: 'decline' })}
          data-link-request-decline
        >
          {request.notInList ? (
            <>
              Dispensar
              <ArrowRight className="h-4 w-4" />
            </>
          ) : (
            'Recusar'
          )}
        </Button>
      </div>
    </div>
  )
}
