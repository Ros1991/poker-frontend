import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import * as cepApi from '../../api/cep.api'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { errorMessage, errorStatus } from '../../utils/httpErrors'
import { ADDRESS_VISIBILITY_OPTIONS, BR_STATES, cepDigits, formatCep, type AddressFormData } from './addressForm'

type AddressErrors = Partial<Record<keyof AddressFormData, string>>

interface AddressFieldsProps {
  value: AddressFormData
  onChange: (next: AddressFormData) => void
  errors?: AddressErrors
  disabled?: boolean
  /** Prefixo dos ids dos campos (dois formulários na mesma tela não podem repetir id) */
  idPrefix?: string
  /** Mostra o campo de visibilidade (padrão sim) */
  withVisibility?: boolean
  /** Texto de apoio da visibilidade (muda conforme a tela: "clube" × "onde você joga") */
  visibilityHint?: string
}

export const CEP_NOT_FOUND = 'CEP não encontrado. Preencha o endereço à mão.'
export const CEP_UNAVAILABLE = 'Não foi possível consultar o CEP agora. Preencha o endereço à mão.'

/**
 * Campos de endereço do home game (SPEC-20261108-1634), os mesmos em Configurações do clube, no "Novo home game" da
 * Liga e em "Onde você joga" do Meu perfil (Mesa). O CEP consulta o servidor (`GET cep/{cep}`, que fala com o ViaCEP)
 * assim que tem 8 dígitos e preenche rua, bairro, cidade e UF — tudo continua editável. CEP não encontrado ou ViaCEP
 * fora do ar: aviso e preenchimento à mão. Número e complemento são sempre da pessoa. A consulta só sai quando a PESSOA
 * muda o CEP: abrir o formulário com o endereço gravado não consulta de novo (senão a rua corrigida à mão voltaria à do
 * ViaCEP).
 */
export function AddressFields({
  value,
  onChange,
  errors = {},
  disabled = false,
  idPrefix = 'endereco',
  withVisibility = true,
  visibilityHint,
}: AddressFieldsProps) {
  const [lookingUp, setLookingUp] = useState(false)
  const [cepNotice, setCepNotice] = useState<string | null>(null)
  const [cepHint, setCepHint] = useState<string | null>(null)
  // A resposta mais recente vence: uma consulta antiga que chegue depois é ignorada
  const lookupSeq = useRef(0)
  // O valor mais recente para a resposta assíncrona da consulta (ref atualizada fora do render)
  const latest = useRef(value)
  useEffect(() => {
    latest.current = value
  }, [value])

  const digits = cepDigits(value.postalCode)

  function lookup(cep: string) {
    const seq = ++lookupSeq.current
    setLookingUp(true)
    setCepNotice(null)
    setCepHint(null)
    cepApi
      .lookupCep(cep)
      .then((found) => {
        if (seq !== lookupSeq.current) return
        const current = latest.current
        // Preenche o que o ViaCEP sabe; o que ele não sabe (rua em CEP de cidade pequena) fica como estava
        onChange({
          ...current,
          street: found.street ?? current.street,
          district: found.district ?? current.district,
          city: found.city ?? current.city,
          state: found.state ?? current.state,
        })
        if (found.complement) setCepHint(found.complement)
      })
      .catch((err: unknown) => {
        if (seq !== lookupSeq.current) return
        const status = errorStatus(err)
        setCepNotice(status === 404 ? CEP_NOT_FOUND : status === 400 ? (errorMessage(err) ?? CEP_NOT_FOUND) : CEP_UNAVAILABLE)
      })
      .finally(() => {
        if (seq === lookupSeq.current) setLookingUp(false)
      })
  }

  function set<K extends keyof AddressFormData>(key: K, v: AddressFormData[K]) {
    onChange({ ...value, [key]: v })
  }

  function changeCep(raw: string) {
    const next = formatCep(raw)
    const nextDigits = cepDigits(next)
    if (nextDigits !== digits) {
      setCepNotice(null)
      setCepHint(null)
      // Só a mudança feita pela pessoa consulta (o CEP já gravado, ao abrir, não)
      if (nextDigits.length === 8 && !disabled) lookup(nextDigits)
      else lookupSeq.current++
    }
    set('postalCode', next)
  }

  const id = (name: string) => `${idPrefix}-${name}`

  return (
    <div className="space-y-4" data-address-fields>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-start">
        <Input
          id={id('cep')}
          label="CEP"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          value={value.postalCode}
          maxLength={9}
          disabled={disabled}
          error={errors.postalCode}
          helperText={cepNotice ?? (cepHint ? `ViaCEP: ${cepHint}` : undefined)}
          onChange={(e) => changeCep(e.target.value)}
          endAdornment={
            lookingUp ? (
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-text-secondary" aria-label="Consultando o CEP">
                <Loader2 className="h-4 w-4 animate-spin" />
              </span>
            ) : undefined
          }
        />
        <div className="sm:col-span-2">
          <Input
            id={id('rua')}
            label="Rua"
            autoComplete="address-line1"
            placeholder="Preenchida pelo CEP"
            value={value.street}
            maxLength={200}
            disabled={disabled}
            error={errors.street}
            onChange={(e) => set('street', e.target.value)}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:items-start">
        <Input
          id={id('numero')}
          label="Número"
          placeholder="123"
          value={value.number}
          maxLength={20}
          disabled={disabled}
          error={errors.number}
          onChange={(e) => set('number', e.target.value)}
        />
        <div className="sm:col-span-3">
          <Input
            id={id('complemento')}
            label="Complemento"
            autoComplete="address-line2"
            placeholder="Apto, bloco, casa dos fundos…"
            value={value.complement}
            maxLength={100}
            disabled={disabled}
            error={errors.complement}
            onChange={(e) => set('complement', e.target.value)}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-5 sm:items-start">
        <div className="sm:col-span-2">
          <Input
            id={id('bairro')}
            label="Bairro"
            autoComplete="address-level3"
            value={value.district}
            maxLength={100}
            disabled={disabled}
            error={errors.district}
            onChange={(e) => set('district', e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <Input
            id={id('cidade')}
            label="Cidade"
            autoComplete="address-level2"
            value={value.city}
            maxLength={100}
            disabled={disabled}
            error={errors.city}
            onChange={(e) => set('city', e.target.value)}
          />
        </div>
        <Select
          id={id('uf')}
          label="UF"
          autoComplete="address-level1"
          value={value.state}
          disabled={disabled}
          error={errors.state}
          placeholder="—"
          options={BR_STATES.map((uf) => ({ value: uf, label: uf }))}
          onChange={(e) => set('state', e.target.value)}
        />
      </div>
      {withVisibility && (
        <div>
          <Select
            id={id('visibilidade')}
            label="Quem vê o endereço completo"
            value={value.addressVisibility}
            disabled={disabled}
            error={errors.addressVisibility}
            options={ADDRESS_VISIBILITY_OPTIONS}
            onChange={(e) => set('addressVisibility', e.target.value as AddressFormData['addressVisibility'])}
          />
          <p className="mt-1.5 text-xs text-text-secondary">
            {visibilityHint ??
              'Cidade e bairro aparecem para quem acessa o clube. O endereço completo, só para quem você escolher aqui.'}
          </p>
        </div>
      )}
    </div>
  )
}
