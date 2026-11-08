import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { MapPin } from 'lucide-react'
import { toast } from 'sonner'
import * as homeGamesApi from '../../api/homeGames.api'
import { INICIO_QUERY_KEY } from '../../api/inicio.api'
import { AddressFields } from '../../components/address/AddressFields'
import {
  addressFormValues,
  addressRequest,
  addressSchema,
  sameAddress,
  type AddressFormData,
} from '../../components/address/addressForm'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { useHomeGame } from '../../hooks/useHomeGame'
import type { HomeGame } from '../../types/homeGame.types'
import { errorMessage } from '../../utils/httpErrors'
import { ProfileSection } from './ProfileSection'

type AddressErrors = Partial<Record<keyof AddressFormData, string>>

function validate(value: AddressFormData): AddressErrors {
  const parsed = addressSchema.safeParse(value)
  if (parsed.success) return {}
  const errors: AddressErrors = {}
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as keyof AddressFormData | undefined
    if (key && !errors[key]) errors[key] = issue.message
  }
  return errors
}

/**
 * "Onde você joga" (SPEC-20261108-1634, decisão 5): no plano Mesa não existe Configurações, então o endereço do clube
 * da conta fica aqui, no Meu perfil, com os MESMOS campos de endereço das Configurações (`AddressFields`) — sem a
 * palavra "home game". Salva por `PUT HomeGames/{id}/address` (só o endereço; nada mais do clube muda). As coordenadas
 * são achadas pelo servidor em segundo plano.
 */
export function WherePlaySection({ homeGame }: { homeGame: HomeGame }) {
  const queryClient = useQueryClient()
  const { refreshHomeGames } = useHomeGame()
  const [saved, setSaved] = useState<AddressFormData>(() => addressFormValues(homeGame))
  const [value, setValue] = useState<AddressFormData>(saved)
  const [errors, setErrors] = useState<AddressErrors>({})
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState(homeGame.geocodeStatus ?? null)
  const dirty = !sameAddress(value, saved)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = validate(value)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSaving(true)
    try {
      const next = await homeGamesApi.updateAddress(homeGame.id, addressRequest(value))
      const values = addressFormValues(next)
      setSaved(values)
      setValue(values)
      setStatus(next.geocodeStatus ?? null)
      queryClient.setQueryData(['homeGame', homeGame.id], next)
      void queryClient.invalidateQueries({ queryKey: INICIO_QUERY_KEY })
      await refreshHomeGames()
      toast.success('Endereço salvo')
    } catch (err) {
      toast.error(errorMessage(err) ?? 'Não foi possível salvar o endereço.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ProfileSection
      id="onde-voce-joga"
      icon={MapPin}
      title="Onde você joga"
      description="O endereço das suas partidas. Com o CEP e o número, ele entra no mapa e os seus torneios podem aparecer para quem joga por perto."
      action={
        status === 'located' ? (
          <Badge color="green">No mapa</Badge>
        ) : status === 'pending' ? (
          <Badge color="yellow">Localizando…</Badge>
        ) : status === 'failed' ? (
          <Badge color="red">Não localizado</Badge>
        ) : undefined
      }
    >
      <form id="perfil-endereco-form" className="flex flex-col gap-5" onSubmit={(e) => void submit(e)} noValidate>
        <AddressFields
          idPrefix="perfil-endereco"
          value={value}
          onChange={(next) => {
            setValue(next)
            setErrors({})
          }}
          errors={errors}
          disabled={saving}
          visibilityHint="Cidade e bairro aparecem para quem vê os seus torneios. O endereço completo, só para quem você escolher aqui."
        />
        {status === 'failed' && (
          <p className="text-sm text-text-secondary">Não achamos esse endereço no mapa. Confira a rua, o número e a cidade e salve de novo.</p>
        )}
        <div className="flex justify-end">
          <Button type="submit" loading={saving} disabled={!dirty || saving} className="w-full sm:w-auto" data-address-save>
            Salvar endereço
          </Button>
        </div>
      </form>
    </ProfileSection>
  )
}
