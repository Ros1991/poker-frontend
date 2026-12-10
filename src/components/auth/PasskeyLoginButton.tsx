import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Fingerprint } from 'lucide-react'
import { toast } from 'sonner'
import * as passkeysApi from '../../api/passkeys.api'
import { Button } from '../ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { usePasskeySupport } from '../../hooks/usePasskeySupport'
import { errorMessage, errorStatus } from '../../utils/httpErrors'
import {
  authenticationToJson,
  describeWebAuthnError,
  readPreferPasskey,
  toRequestOptions,
  writePreferPasskey,
} from '../../utils/webauthn'

interface PasskeyLoginButtonProps {
  /** Para onde ir depois de entrar (o mesmo do login por senha) */
  returnTo: string
  /** E-mail digitado no formulário: com ele a API lista só as passkeys daquela conta */
  email?: string
  /** Avisa a tela enquanto a leitura está em andamento (os outros botões esperam) */
  onBusyChange?: (busy: boolean) => void
}

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * "Entrar com biometria" (SPEC-20261210-1401): só aparece quando o navegador tem WebAuthn e o aparelho tem autenticador
 * de plataforma (digital, rosto ou PIN do sistema). Pede as opções à API, chama `navigator.credentials.get` e entra com a
 * assinatura — a mesma sessão do login por senha. Depois do primeiro login assim o app lembra (`poker_prefer_passkey`) e
 * destaca o botão. Erros do aparelho e da API saem em português e não travam o login por senha logo abaixo.
 */
export function PasskeyLoginButton({ returnTo, email, onBusyChange }: PasskeyLoginButtonProps) {
  const supported = usePasskeySupport()
  const { loginWithPasskey } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [preferred] = useState(readPreferPasskey)

  if (!supported) return null

  async function handleClick() {
    setBusy(true)
    onBusyChange?.(true)
    try {
      const typed = email?.trim() ?? ''
      const options = await passkeysApi.getLoginOptions(EMAIL_SHAPE.test(typed) ? { email: typed } : {})
      let credential: Credential | null
      try {
        credential = await navigator.credentials.get({ publicKey: toRequestOptions(options.options) })
      } catch (err) {
        toast.error(describeWebAuthnError(err, 'get'))
        return
      }
      if (!(credential instanceof PublicKeyCredential)) {
        toast.error(describeWebAuthnError(null, 'get'))
        return
      }
      await loginWithPasskey({ challengeId: options.challengeId, credential: authenticationToJson(credential) })
      writePreferPasskey(true)
      navigate(returnTo, { replace: true })
    } catch (err) {
      const status = errorStatus(err)
      if (status === 429) toast.error('Muitas tentativas seguidas. Espere um minuto e tente de novo.')
      else if (status === 401)
        toast.error(
          errorMessage(err) ??
            'Não foi possível entrar com a biometria. Use a senha ou cadastre a biometria de novo em Meu perfil.',
        )
      else toast.error('Não foi possível entrar com a biometria agora. Entre com a senha.')
    } finally {
      setBusy(false)
      onBusyChange?.(false)
    }
  }

  return (
    <div className="flex flex-col gap-2" data-passkey-login>
      <Button
        type="button"
        variant={preferred ? 'primary' : 'secondary'}
        className="w-full"
        loading={busy}
        onClick={() => void handleClick()}
        data-passkey-login-button
      >
        <Fingerprint className="h-5 w-5 shrink-0" aria-hidden="true" />
        Entrar com biometria
      </Button>
      {preferred && (
        <p className="text-center text-xs text-text-secondary">Use a digital ou o rosto, como da última vez.</p>
      )}
    </div>
  )
}
