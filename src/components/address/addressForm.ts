/**
 * Endereço do home game (SPEC-20261108-1634): o MESMO conjunto de campos em Configurações do clube (modal
 * Editar/Novo), no formulário de criação da Liga e na seção "Onde você joga" do Meu perfil (Mesa). Aqui ficam o
 * formato dos valores da tela, a validação (zod), a leitura do home game e o pedido para a API.
 */
import { z } from 'zod'
import type { AddressVisibility, GeocodePrecision, HomeGame, HomeGameAddressRequest } from '../../types/homeGame.types'

export const BR_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const

export const ADDRESS_VISIBILITY_OPTIONS: { value: AddressVisibility; label: string }[] = [
  { value: 'ApprovedOnly', label: 'Só para quem for aprovado no torneio' },
  { value: 'Public', label: 'Para todo mundo' },
]

export const ADDRESS_VISIBILITY_LABELS: Record<AddressVisibility, string> = {
  ApprovedOnly: 'Só para quem for aprovado no torneio (os outros veem cidade e bairro)',
  Public: 'Para todo mundo',
}

export const GEOCODE_PRECISION_LABELS: Record<GeocodePrecision, string> = {
  Address: 'pelo endereço com número',
  Street: 'pela rua',
  PostalCode: 'pelo CEP',
}

/** Só os dígitos do CEP, até 8 */
export const cepDigits = (value: string) => value.replace(/\D/g, '').slice(0, 8)

/** "01310100" → "01310-100" (parcial enquanto digita: "0131" → "0131") */
export function formatCep(value: string | null | undefined): string {
  const d = cepDigits(value ?? '')
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

const text = (max: number) => z.string().max(max, `Máximo de ${max} caracteres`)

export const addressSchema = z.object({
  postalCode: z.string().refine((v) => cepDigits(v).length === 0 || cepDigits(v).length === 8, 'CEP com 8 números'),
  street: text(200),
  number: text(20),
  complement: text(100),
  district: text(100),
  city: text(100),
  state: z.string().refine((v) => v === '' || (BR_STATES as readonly string[]).includes(v), 'UF inválida'),
  addressVisibility: z.enum(['ApprovedOnly', 'Public']),
})

export type AddressFormData = z.infer<typeof addressSchema>

export const EMPTY_ADDRESS: AddressFormData = {
  postalCode: '',
  street: '',
  number: '',
  complement: '',
  district: '',
  city: '',
  state: '',
  addressVisibility: 'ApprovedOnly',
}

/** Valores da tela a partir do home game gravado (campos ausentes = vazio) */
export function addressFormValues(homeGame?: HomeGame | null): AddressFormData {
  return {
    postalCode: formatCep(homeGame?.postalCode),
    street: homeGame?.street ?? '',
    number: homeGame?.number ?? '',
    complement: homeGame?.complement ?? '',
    district: homeGame?.district ?? '',
    city: homeGame?.city ?? '',
    state: homeGame?.state ?? '',
    addressVisibility: homeGame?.addressVisibility ?? 'ApprovedOnly',
  }
}

const clean = (v: string) => (v.trim() === '' ? null : v.trim())

/** Pedido para a API (vazio → null; o servidor normaliza e valida de novo) */
export function addressRequest(data: AddressFormData): HomeGameAddressRequest {
  return {
    postalCode: clean(cepDigits(data.postalCode)),
    street: clean(data.street),
    number: clean(data.number),
    complement: clean(data.complement),
    district: clean(data.district),
    city: clean(data.city),
    state: clean(data.state.toUpperCase()),
    addressVisibility: data.addressVisibility,
  }
}

/** Os dois endereços dizem o mesmo lugar e a mesma visibilidade? (para o "Salvar" só com mudança) */
export function sameAddress(a: AddressFormData, b: AddressFormData): boolean {
  const ra = addressRequest(a)
  const rb = addressRequest(b)
  return (Object.keys(ra) as (keyof HomeGameAddressRequest)[]).every((k) => (ra[k] ?? null) === (rb[k] ?? null))
}

/** A conta preencheu algum campo do lugar (fora a visibilidade) */
export function hasAnyAddress(data: AddressFormData): boolean {
  const r = addressRequest(data)
  return !!(r.postalCode || r.street || r.number || r.district || r.city || r.state)
}

type AddressLike = Pick<HomeGame, 'street' | 'number' | 'complement' | 'district' | 'city' | 'state' | 'postalCode'>

/**
 * Endereço em uma linha para a tela: "Av. Paulista, 1578 – apto 12 · Bela Vista, São Paulo/SP". Para quem não gerencia
 * (sem rua) sobra "Bela Vista, São Paulo/SP". Vazio → ''.
 */
export function formatAddress(hg: AddressLike | null | undefined, { withCep = false } = {}): string {
  if (!hg) return ''
  const first = [hg.street, hg.number].filter((x) => !!x?.trim()).join(', ')
  const line1 = [first, hg.complement].filter((x) => !!x?.trim()).join(' – ')
  const cityState = [hg.city, hg.state].filter((x) => !!x?.trim()).join('/')
  const line2 = [hg.district, cityState].filter((x) => !!x?.trim()).join(', ')
  const cep = withCep && hg.postalCode ? `CEP ${formatCep(hg.postalCode)}` : ''
  return [line1, line2, cep].filter(Boolean).join(' · ')
}

/** Link "Como chegar": OpenStreetMap pelas coordenadas (quem gerencia) — sem mapa embutido nesta fase */
export function mapUrl(latitude: number, longitude: number): string {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`
}
