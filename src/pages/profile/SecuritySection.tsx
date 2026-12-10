import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Fingerprint, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import * as passkeysApi from '../../api/passkeys.api'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { usePasskeySupport } from '../../hooks/usePasskeySupport'
import type { Passkey } from '../../types/passkey.types'
import { REAUTH_REQUIRED_CODE } from '../../types/passkey.types'
import type { Profile } from '../../types/profile.types'
import { errorCode, errorMessage, errorStatus } from '../../utils/httpErrors'
import { describeWebAuthnError, registrationToJson, toCreationOptions } from '../../utils/webauthn'
import { ProfileSection } from './ProfileSection'
import { PASSKEYS_QUERY_KEY, SESSIONS_QUERY_KEY, formatDay, formatLastUse } from './profileFormat'

const DEVICE_NAME_MAX = 60

/**
 * Segurança (SPEC-20261210-1401): os aparelhos com biometria (passkeys) da conta — nome, cadastro e último uso —, "Ativar
 * biometria neste aparelho" (só quando o navegador tem autenticador de plataforma), renomear e remover. Cadastrar exige
 * login há menos de 10 min: fora disso a API responde 403 `reauth_required` e a senha é pedida aqui mesmo. A senha
 * continua valendo sempre; a biometria só entra (D9).
 */
export function SecuritySection({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient()
  const supported = usePasskeySupport()
  const passkeys = useQuery({ queryKey: PASSKEYS_QUERY_KEY, queryFn: passkeysApi.listPasskeys, staleTime: 15_000 })
  const [registering, setRegistering] = useState(false)
  const [askPassword, setAskPassword] = useState(false)
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<Passkey | null>(null)
  const [removing, setRemoving] = useState<Passkey | null>(null)

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: PASSKEYS_QUERY_KEY })
  }

  /** Opções → `navigator.credentials.create` → registro. Com `withPassword`, é a repetição depois do 403. */
  async function activate(withPassword?: string) {
    setRegistering(true)
    try {
      let options
      try {
        options = await passkeysApi.getRegisterOptions(withPassword ? { password: withPassword } : {})
      } catch (err) {
        if (errorStatus(err) === 403 && errorCode(err) === REAUTH_REQUIRED_CODE) {
          if (profile.hasPassword) {
            setPassword('')
            setPasswordError(null)
            setAskPassword(true)
          } else {
            toast.error(errorMessage(err) ?? 'Saia e entre de novo para ativar a biometria.')
          }
          return
        }
        if (withPassword && errorStatus(err) === 400) {
          setPasswordError(errorMessage(err) ?? 'Senha incorreta.')
          return
        }
        if (errorStatus(err) === 429) {
          setAskPassword(false)
          toast.error(errorMessage(err) ?? 'Muitas tentativas com senha errada. Espere alguns minutos.')
          return
        }
        toast.error(errorMessage(err) ?? 'Não foi possível preparar a biometria agora.')
        return
      }
      setAskPassword(false)

      let credential: Credential | null
      try {
        credential = await navigator.credentials.create({ publicKey: toCreationOptions(options.options) })
      } catch (err) {
        toast.error(describeWebAuthnError(err, 'create'))
        return
      }
      if (!(credential instanceof PublicKeyCredential)) {
        toast.error(describeWebAuthnError(null, 'create'))
        return
      }

      try {
        const created = await passkeysApi.registerPasskey({
          challengeId: options.challengeId,
          credential: registrationToJson(credential),
        })
        toast.success(`Biometria ativada neste aparelho (${created.deviceName}).`)
        await refresh()
        void queryClient.invalidateQueries({ queryKey: SESSIONS_QUERY_KEY })
      } catch (err) {
        toast.error(errorMessage(err) ?? 'Não foi possível cadastrar a biometria. Tente de novo.')
      }
    } finally {
      setRegistering(false)
    }
  }

  function submitPassword(e: FormEvent) {
    e.preventDefault()
    if (!password) {
      setPasswordError('Informe a sua senha.')
      return
    }
    void activate(password)
  }

  async function remove() {
    if (!removing) return
    const target = removing
    try {
      await passkeysApi.removePasskey(target.id)
      setRemoving(null)
      toast.success(`${target.deviceName} removido. A senha continua valendo.`)
      await refresh()
    } catch (err) {
      if (errorStatus(err) === 404) {
        setRemoving(null)
        await refresh()
        return
      }
      toast.error(errorMessage(err) ?? 'Não foi possível remover o aparelho.')
    }
  }

  const list = passkeys.data
  const canActivate = supported === true

  return (
    <ProfileSection
      id="seguranca"
      icon={ShieldCheck}
      title="Segurança"
      description="Entre com a digital ou o rosto do seu aparelho, sem digitar a senha."
      action={
        canActivate ? (
          <Button
            type="button"
            onClick={() => void activate()}
            loading={registering}
            className="w-full sm:w-auto"
            data-passkey-activate
          >
            <Fingerprint className="h-4 w-4 shrink-0" aria-hidden="true" />
            Ativar biometria neste aparelho
          </Button>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4" data-passkey-section>
        {supported === false && (
          <p className="text-sm text-text-secondary" data-passkey-unsupported>
            Este navegador não oferece biometria (digital ou rosto). Os aparelhos já cadastrados continuam listados aqui.
          </p>
        )}

        {passkeys.isLoading && (
          <div className="flex justify-center py-4">
            <Loader2 className="h-6 w-6 animate-spin text-text-muted" aria-label="Carregando" />
          </div>
        )}
        {passkeys.isError && !list && (
          <div className="flex flex-col items-start gap-2">
            <p className="text-sm text-text-secondary">Não foi possível carregar os aparelhos com biometria.</p>
            <Button variant="secondary" size="sm" onClick={() => void passkeys.refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}

        {list && (
          <ul className="flex flex-col divide-y divide-border-default" aria-label="Aparelhos com biometria">
            {/* Celular: nome e datas em cima, Renomear/Remover embaixo à direita; do sm em diante tudo numa linha */}
            {list.map((passkey) => (
              <li
                key={passkey.id}
                className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-3"
                data-passkey-item
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-bg-tertiary text-text-secondary"
                    aria-hidden="true"
                  >
                    <Fingerprint className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-text-primary" data-passkey-name>
                      {passkey.deviceName}
                    </p>
                    <p className="text-sm text-text-secondary">
                      Cadastrado em {formatDay(passkey.createdAt)}
                      {' · '}
                      {passkey.lastUsedAt ? `Último uso ${formatLastUse(passkey.lastUsedAt)}` : 'Ainda não usado'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-[44px]"
                    onClick={() => setRenaming(passkey)}
                    aria-label={`Renomear ${passkey.deviceName}`}
                    data-passkey-rename
                  >
                    Renomear
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-[44px] text-accent-red-deep"
                    onClick={() => setRemoving(passkey)}
                    aria-label={`Remover ${passkey.deviceName}`}
                    data-passkey-remove
                  >
                    Remover
                  </Button>
                </div>
              </li>
            ))}
            {list.length === 0 && (
              <li className="py-2 text-sm text-text-secondary" data-passkey-empty>
                Nenhum aparelho com biometria.
                {canActivate ? ' Ative neste aparelho para entrar sem digitar a senha.' : ''}
              </li>
            )}
          </ul>
        )}

        <p className="rounded-lg border border-border-default bg-bg-secondary p-3 text-sm text-text-secondary">
          A senha continua valendo. Se perder o aparelho, remova-o aqui ou use Esqueci a senha.
        </p>
      </div>

      {/* Sessão antiga: a senha confirma que é você antes de cadastrar a biometria */}
      <Modal
        isOpen={askPassword}
        onClose={() => setAskPassword(false)}
        title="Confirme sua senha"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAskPassword(false)} disabled={registering}>
              Cancelar
            </Button>
            <Button type="submit" form="perfil-biometria-senha" loading={registering} data-passkey-password-submit>
              Continuar
            </Button>
          </div>
        }
      >
        <form id="perfil-biometria-senha" className="flex flex-col gap-3" onSubmit={submitPassword} noValidate>
          <p className="text-sm text-text-secondary">
            Você entrou há mais de 10 minutos. Para ativar a biometria, confirme a senha da conta.
          </p>
          <input type="email" name="username" autoComplete="username" value={profile.email} readOnly hidden />
          <PasswordInput
            id="perfil-biometria-senha-campo"
            label="Senha"
            value={password}
            autoComplete="current-password"
            autoFocus
            disabled={registering}
            error={passwordError ?? undefined}
            onChange={(e) => {
              setPassword(e.target.value)
              setPasswordError(null)
            }}
          />
        </form>
      </Modal>

      {renaming && (
        <RenamePasskeyModal
          passkey={renaming}
          onClose={() => setRenaming(null)}
          onSaved={async () => {
            setRenaming(null)
            await refresh()
          }}
        />
      )}

      <ConfirmDialog
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => void remove()}
        title="Remover este aparelho?"
        message={
          removing
            ? `${removing.deviceName} deixa de entrar com a biometria. A senha continua valendo.`
            : ''
        }
        confirmLabel="Remover"
        variant="danger"
      />
    </ProfileSection>
  )
}

function RenamePasskeyModal({
  passkey,
  onClose,
  onSaved,
}: {
  passkey: Passkey
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const [name, setName] = useState(passkey.deviceName)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Dê um nome ao aparelho.')
      return
    }
    setSaving(true)
    try {
      await passkeysApi.renamePasskey(passkey.id, trimmed)
      toast.success('Aparelho renomeado.')
      await onSaved()
    } catch (err) {
      setError(errorMessage(err) ?? 'Não foi possível renomear o aparelho.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Renomear aparelho"
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="perfil-biometria-renomear" loading={saving} data-passkey-rename-submit>
            Salvar
          </Button>
        </div>
      }
    >
      <form id="perfil-biometria-renomear" className="flex flex-col gap-3" onSubmit={(e) => void submit(e)} noValidate>
        <Input
          id="perfil-biometria-nome"
          label="Nome do aparelho"
          value={name}
          maxLength={DEVICE_NAME_MAX}
          autoFocus
          disabled={saving}
          error={error ?? undefined}
          helperText="Ex.: Meu celular, Notebook do trabalho."
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
        />
      </form>
    </Modal>
  )
}
