import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import * as chatApi from '../../api/chat.api'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { Textarea } from '../../components/ui/Textarea'
import { errorMessage } from '../../utils/httpErrors'
import type { ReportReason } from '../../types/chat.types'
import { REPORT_REASON_OPTIONS } from './chatFormat'

const DETAILS_MAX = 500

interface ReportDialogProps {
  isOpen: boolean
  onClose: () => void
  conversationId: string
  /** Denúncia de uma mensagem específica; sem ele, da conversa inteira */
  messageId?: string | null
  otherName: string
}

/**
 * Denunciar (SPEC-20261108-1638, D11): motivo da lista fixa + detalhes opcionais (até 500). A API guarda a cópia do
 * texto denunciado e a Administração revisa; a outra pessoa não é avisada.
 */
export function ReportDialog({ isOpen, onClose, conversationId, messageId, otherName }: ReportDialogProps) {
  const [reason, setReason] = useState<ReportReason>('Spam')
  const [details, setDetails] = useState('')

  const report = useMutation({
    mutationFn: () =>
      chatApi.createReport({
        conversationId,
        messageId: messageId ?? undefined,
        reason,
        details: details.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Denúncia enviada. Obrigado por avisar — a Administração vai analisar.')
      setDetails('')
      setReason('Spam')
      onClose()
    },
    onError: (error) => toast.error(errorMessage(error) ?? 'Não foi possível enviar a denúncia.'),
  })

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={messageId ? 'Denunciar mensagem' : 'Denunciar conversa'}
      size="md"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={report.isPending}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={() => report.mutate()} loading={report.isPending} data-report-submit>
            Enviar denúncia
          </Button>
        </div>
      }
    >
      <div className="space-y-4" data-report-dialog>
        <p className="text-sm text-text-secondary">
          {messageId
            ? `A mensagem de ${otherName} vai para a Administração do Poker da Galera, com uma cópia do texto. ${otherName} não é avisado.`
            : `As últimas mensagens de ${otherName} nesta conversa vão para a Administração do Poker da Galera. ${otherName} não é avisado.`}
        </p>
        <Select
          label="Motivo"
          id="denuncia-motivo"
          options={REPORT_REASON_OPTIONS}
          value={reason}
          onChange={(e) => setReason(e.target.value as ReportReason)}
          data-report-reason
        />
        <Textarea
          label="Detalhes (opcional)"
          id="denuncia-detalhes"
          value={details}
          maxLength={DETAILS_MAX}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Conte o que aconteceu, se quiser."
          rows={3}
          data-report-details
        />
        <p className="text-right text-xs text-text-secondary">
          {details.length}/{DETAILS_MAX}
        </p>
      </div>
    </Modal>
  )
}
