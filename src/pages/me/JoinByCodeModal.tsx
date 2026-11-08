import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { QrCode } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { joinTournamentPath } from '../../constants/routes'

const CODE_LENGTH = 8
const CODE_ALPHABET = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/

/** Código colado como link (`…/entrar-no-torneio/ABCD-EFGH`) ou digitado ("abcd efgh"): só o código, em maiúsculas */
function extractInviteCode(raw: string): string {
  const fromLink = raw.match(/entrar-no-torneio\/([A-Za-z0-9-]+)/)
  const value = fromLink ? fromLink[1] : raw
  return value.replace(/[\s-]/g, '').toUpperCase()
}

interface JoinByCodeModalProps {
  isOpen: boolean
  onClose: () => void
}

/**
 * "Vincular-me a um clube" (SPEC-20261108-1632): a conta que joga pede o código do convite do torneio ao organizador
 * (o mesmo QR/link que ele mostra na mesa) e cai na página do convite para dizer "sou eu". Sem busca por nome de clube
 * — a lista de clubes não é pública.
 */
export function JoinByCodeModal({ isOpen, onClose }: JoinByCodeModalProps) {
  const navigate = useNavigate()
  const [raw, setRaw] = useState('')
  const [error, setError] = useState<string | null>(null)

  function submit(e: FormEvent) {
    e.preventDefault()
    const code = extractInviteCode(raw)
    if (code.length !== CODE_LENGTH || !CODE_ALPHABET.test(code)) {
      setError('O código tem 8 letras e números (sem 0, O, 1 e I). Confira com o organizador.')
      return
    }
    setError(null)
    onClose()
    navigate(joinTournamentPath(code))
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Vincular-me a um clube" size="sm">
      <form onSubmit={submit} className="flex flex-col gap-4" data-join-code-form>
        <div className="flex items-start gap-3 rounded-xl border border-border-default bg-bg-primary p-3">
          <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" aria-hidden />
          <p className="text-sm text-text-secondary">
            Peça ao organizador o <strong>convite do torneio</strong> (ele abre em Convidar jogadores, no painel ou no
            terminal): leia o QR com a câmera ou digite o código aqui. Depois é só tocar em Sou eu ao lado do seu nome.
          </p>
        </div>
        <Input
          label="Código do convite"
          placeholder="ABCD EFGH"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={raw}
          onChange={(e) => {
            setRaw(e.target.value)
            if (error) setError(null)
          }}
          error={error ?? undefined}
          helperText="Também vale colar o link do convite."
          data-join-code-input
        />
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" data-join-code-submit>
            Abrir convite
          </Button>
        </div>
      </form>
    </Modal>
  )
}
