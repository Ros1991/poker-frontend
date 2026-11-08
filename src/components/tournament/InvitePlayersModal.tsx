import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { QRCodeSVG } from 'qrcode.react'
import { Copy, RefreshCw, Share2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import * as playerLinkApi from '../../api/playerLink.api'
import { LINK_REQUESTS_KEY, TOURNAMENT_INVITE_KEY } from '../../api/playerLink.api'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { LoadingSpinner } from '../common/LoadingSpinner'
import { apiErrorMessage } from '../dealer/terminalFormat'
import { joinTournamentPath } from '../../constants/routes'
import { formatInviteCode } from '../../types/playerLink.types'
import { LinkRequestCard } from './LinkRequestCard'

interface InvitePlayersModalProps {
  isOpen: boolean
  onClose: () => void
  tournamentId: string
  tournamentName: string
  /** Quem gerencia vê e responde aos pedidos pendentes aqui; membro comum só mostra o QR */
  canManage?: boolean
}

/** 401/403/404: a consulta periódica dos pedidos não insiste */
function isAccessError(err: unknown): boolean {
  const status = (err as { response?: { status?: number } } | null)?.response?.status
  return status === 401 || status === 403 || status === 404
}

/**
 * "Convidar jogadores" (SPEC-20261108-1632): o QR/link do torneio para os jogadores lerem na mesa, entrarem na conta e
 * dizerem "sou eu" entre os inscritos sem conta — o organizador aprova aqui, no topo do painel ou no Início. Vale 24 h;
 * "Renovar" invalida o código anterior sem mexer nos pedidos já feitos. No painel (ao lado de Telão/Dealer) e no "Mais"
 * do terminal, só para conta logada: o dealer por QR não convida.
 */
export function InvitePlayersModal({ isOpen, onClose, tournamentId, tournamentName, canManage = true }: InvitePlayersModalProps) {
  const queryClient = useQueryClient()
  const [confirmRenew, setConfirmRenew] = useState(false)
  const inviteKey = TOURNAMENT_INVITE_KEY(tournamentId)
  const requestsKey = LINK_REQUESTS_KEY(tournamentId)

  const { data: invite, isLoading } = useQuery({
    queryKey: inviteKey,
    queryFn: () => playerLinkApi.getActiveInvite(tournamentId),
    enabled: isOpen,
  })

  // Mesma chave do painel: a lista é compartilhada e consultada a cada 5 s enquanto a aba está visível
  const { data: requests = [] } = useQuery({
    queryKey: requestsKey,
    queryFn: () => playerLinkApi.listRequests(tournamentId),
    enabled: isOpen && canManage,
    refetchInterval: (query) =>
      isAccessError(query.state.error) || document.visibilityState !== 'visible' ? false : 5000,
    retry: false,
  })

  const createMutation = useMutation({
    mutationFn: () => playerLinkApi.createInvite(tournamentId),
    onSuccess: (created) => {
      const renewed = !!invite
      queryClient.setQueryData(inviteKey, created)
      setConfirmRenew(false)
      if (renewed) toast.success('Convite renovado. O código anterior não vale mais.')
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Não foi possível gerar o convite.')),
  })

  const link = invite ? `${window.location.origin}${joinTournamentPath(invite.code)}` : ''
  const validUntil = invite
    ? new Date(invite.expiresAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
    : ''
  const shareText = `Entre no torneio ${tournamentName}: ${link}`

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Link copiado!')
    } catch {
      toast.error('Não foi possível copiar. Mostre o QR para o jogador ler.')
    }
  }

  async function share() {
    const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> }
    if (typeof nav.share === 'function') {
      try {
        await nav.share({ title: tournamentName, text: `Entre no torneio ${tournamentName}`, url: link })
        return
      } catch {
        // cancelou a folha de compartilhar: cai no WhatsApp
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener')
  }

  const pendingList = canManage && requests.length > 0 && (
    <section className="flex w-full flex-col gap-2 border-t border-border-default pt-4" data-invite-pending>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
        Pedidos de vínculo ({requests.length})
      </h3>
      <div className="flex flex-col gap-2">
        {requests.map((request) => (
          <LinkRequestCard key={request.id} request={request} />
        ))}
      </div>
    </section>
  )

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="Convidar jogadores" size="md">
        <div data-invite-modal>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <LoadingSpinner />
            </div>
          ) : invite ? (
            <div className="flex flex-col items-center gap-4">
              <div className="rounded-xl bg-white p-3">
                <QRCodeSVG value={link} size={220} />
              </div>
              <p
                className="font-mono text-2xl font-bold tracking-[0.3em] text-text-primary tabular-nums"
                aria-label={`Código do convite ${invite.code}`}
                data-invite-code
              >
                {formatInviteCode(invite.code)}
              </p>
              <p className="text-center text-sm text-text-secondary">
                O jogador lê o QR (ou abre o link), entra na conta dele e toca em <strong>Sou eu</strong> na lista dos
                inscritos. O pedido chega aqui, no topo do painel e no Início para você aprovar — e o e-mail da conta vai
                para o cadastro dele.
              </p>
              <p className="text-center text-xs tabular-nums text-text-secondary">Vale até {validUntil}.</p>
              <div className="grid w-full grid-cols-2 gap-2">
                <Button variant="secondary" size="sm" onClick={() => void copyLink()} data-invite-copy>
                  <Copy className="h-4 w-4" />
                  Copiar link
                </Button>
                <Button variant="secondary" size="sm" onClick={() => void share()} data-invite-share>
                  <Share2 className="h-4 w-4" />
                  Compartilhar
                </Button>
              </div>

              {pendingList ||
                (canManage && (
                  <p className="w-full border-t border-border-default pt-3 text-center text-xs text-text-secondary">
                    Ninguém pediu vínculo ainda.
                  </p>
                ))}

              <div className="flex w-full flex-col gap-1 border-t border-border-default pt-3">
                <Button variant="ghost" size="sm" onClick={() => setConfirmRenew(true)} data-invite-renew>
                  <RefreshCw className="h-4 w-4" />
                  Renovar convite
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 py-2 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-blue-soft">
                <UserPlus className="h-6 w-6 text-accent-blue" />
              </div>
              <p className="text-sm text-text-secondary">
                Gere um QR para os jogadores lerem na mesa: cada um entra na conta dele, escolhe <strong>Sou eu</strong>{' '}
                na lista dos inscritos e você aprova com um toque. Assim os torneios deles aparecem em Meus torneios, sem
                você digitar e-mail.
              </p>
              <Button onClick={() => createMutation.mutate()} loading={createMutation.isPending} data-invite-create>
                <UserPlus className="h-4 w-4" />
                Gerar convite
              </Button>
              {pendingList}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmRenew}
        onClose={() => setConfirmRenew(false)}
        onConfirm={() => createMutation.mutate()}
        title="Renovar o convite?"
        message="O QR e o link atuais deixam de valer. Quem já pediu vínculo continua na fila; quem ainda não leu precisa do convite novo."
        confirmLabel="Renovar"
        variant="warning"
        loading={createMutation.isPending}
      />
    </>
  )
}
