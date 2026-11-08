import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Eye, Globe } from 'lucide-react'
import { toast } from 'sonner'
import * as meApi from '../../api/me.api'
import { BR_STATES } from '../../components/address/addressForm'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Textarea } from '../../components/ui/Textarea'
import { PUBLIC_SITE_HOST } from '../../constants/contact'
import { playerProfilePath } from '../../constants/routes'
import type { Profile } from '../../types/profile.types'
import { errorMessage } from '../../utils/httpErrors'
import { ProfileSection } from './ProfileSection'
import { PROFILE_QUERY_KEY } from './profileFormat'
import {
  BIO_MAX,
  CITY_MAX,
  HANDLE_MAX,
  handleInput,
  publicProfileFormValue as initialValue,
  validatePublicProfile,
  type PublicProfileFormErrors as FormErrors,
  type PublicProfileFormValue as FormValue,
} from './publicProfileForm'

/**
 * Seção "Perfil público" do Meu perfil (SPEC-20261108-1636): o apelido do perfil (handle da URL `/jogador/<handle>`),
 * cidade/UF (a mesma lista de UFs do endereço do clube; nada de geocodificar aqui) e a bio, com o link "Ver como os
 * outros veem" (a página do perfil com `?preview=visitante`, que a API calcula como para um desconhecido). "Já em uso"
 * e os outros erros do servidor aparecem no campo.
 */
export function PublicProfileSection({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient()
  const [value, setValue] = useState<FormValue>(() => initialValue(profile))
  const [errors, setErrors] = useState<FormErrors>({})
  const [saving, setSaving] = useState(false)

  const saved = initialValue(profile)
  const dirty =
    value.handle.trim() !== saved.handle ||
    value.city.trim() !== saved.city ||
    value.state !== saved.state ||
    value.bio.trim() !== saved.bio

  function change(patch: Partial<FormValue>) {
    setValue((v) => ({ ...v, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      for (const key of Object.keys(patch) as (keyof FormValue)[]) delete next[key]
      return next
    })
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = validatePublicProfile(value)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSaving(true)
    try {
      const next = await meApi.updatePublicProfile({
        handle: value.handle.trim(),
        city: value.city.trim() || null,
        state: value.state || null,
        bio: value.bio.trim() || null,
      })
      queryClient.setQueryData(PROFILE_QUERY_KEY, next)
      setValue(initialValue(next))
      toast.success('Perfil público salvo')
    } catch (err) {
      const message = errorMessage(err) ?? 'Não foi possível salvar o perfil público.'
      // Erro do handle (já em uso, reservado, formato): no campo; o resto no toast
      if (/apelido/i.test(message)) setErrors((prev) => ({ ...prev, handle: message }))
      else toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const bioLength = value.bio.length

  return (
    <ProfileSection
      id="perfil-publico"
      icon={Globe}
      title="Perfil público"
      description="O que qualquer pessoa logada vê em /jogador/seu-apelido: sua foto, o apelido, a cidade, a bio, os clubes em comum e os seus números da temporada. Nome completo, e-mail, WhatsApp e valores nunca aparecem."
      action={
        <Link
          to={playerProfilePath(profile.handle, { preview: true })}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-border-input bg-bg-card px-3 text-sm font-medium text-text-primary transition-colors hover:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue"
          data-profile-preview-link
        >
          <Eye className="h-4 w-4" aria-hidden />
          Ver como os outros veem
        </Link>
      }
    >
      <form id="perfil-publico-form" className="flex flex-col gap-4" onSubmit={(e) => void submit(e)} noValidate>
        <div>
          <Input
            id="perfil-handle"
            label="Apelido do perfil (endereço)"
            value={value.handle}
            maxLength={HANDLE_MAX}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            disabled={saving}
            error={errors.handle}
            helperText={`${PUBLIC_SITE_HOST}/jogador/${value.handle || 'seu-apelido'} — letras minúsculas, números e hífen. Trocar não redireciona o endereço antigo.`}
            onChange={(e) => change({ handle: handleInput(e.target.value) })}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <Input
            id="perfil-cidade"
            label="Cidade (opcional)"
            placeholder="Onde você joga"
            value={value.city}
            maxLength={CITY_MAX}
            autoComplete="address-level2"
            disabled={saving}
            error={errors.city}
            onChange={(e) => change({ city: e.target.value })}
          />
          <Select
            id="perfil-uf"
            label="UF"
            value={value.state}
            disabled={saving}
            placeholder="—"
            options={BR_STATES.map((uf) => ({ value: uf, label: uf }))}
            onChange={(e) => change({ state: e.target.value })}
          />
        </div>
        <div>
          <Textarea
            id="perfil-bio"
            label="Bio (opcional)"
            placeholder="Uma frase sobre você na mesa"
            value={value.bio}
            maxLength={BIO_MAX}
            rows={3}
            disabled={saving}
            error={errors.bio}
            onChange={(e) => change({ bio: e.target.value })}
          />
          <p className="mt-1 text-right text-xs text-text-secondary" aria-live="polite">
            {bioLength}/{BIO_MAX}
          </p>
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={saving} disabled={!dirty || saving} className="w-full sm:w-auto" data-profile-public-save>
            Salvar perfil público
          </Button>
        </div>
      </form>
    </ProfileSection>
  )
}
