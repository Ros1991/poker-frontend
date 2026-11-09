import type { KnockoutType } from '../utils/knockout'
import type { JoinRequestStatus } from './joinRequest.types'
import type { TournamentStatus } from './tournament.types'

/**
 * "Torneios perto de mim" (`GET me/tournaments/near`, SPEC-20261108-1639): espelho do `NearbyTournamentsResponse`.
 * A localização do navegador vai só na consulta (nunca é guardada); sem ela, a cidade/UF do perfil.
 */
export type NearbyLocationSource = 'browser' | 'profile' | 'none'

export interface NearbyTournamentItem {
  tournamentId: string
  slug: string
  name: string
  clubName: string
  district: string | null
  city: string | null
  state: string | null
  /** "Bairro, Cidade - UF" (com rua e número quando o dono liberou o endereço) */
  locationSummary: string | null
  /** Km inteiros (mínimo 1) até o ponto aproximado do clube */
  distanceKm: number
  date: string
  status: TournamentStatus
  buyInAmount: number
  rebuyAmount: number | null
  addonAmount: number | null
  knockoutType: KnockoutType
  maxPlayers: number | null
  spotsLeft: number | null
  /** Torneio de um clube que a conta acessa ("seu clube") */
  isMyClub: boolean
  /** Pedido aberto da conta neste torneio */
  myRequestStatus: JoinRequestStatus | null
  registered: boolean
}

export interface NearbyTournaments {
  locationSource: NearbyLocationSource
  /** "Sua localização" ou "Campinas - SP"; null em "none" */
  locationLabel: string | null
  /** A cidade do perfil não foi achada (ou o geocodificador está fora do ar) */
  geocodeFailed: boolean
  radiusKm: number
  total: number
  page: number
  pageSize: number
  items: NearbyTournamentItem[]
}

/** Filtros da busca (os mesmos nomes da query string; lat/lng vão no cabeçalho X-Visitor-Location) */
export interface NearbyFilters {
  lat?: number | null
  lng?: number | null
  radiusKm?: 30 | 100
  maxBuyIn?: number | null
  /** 0 = domingo … 6 = sábado */
  weekday?: number | null
  format?: 'None' | 'Knockout' | null
  page?: number
  pageSize?: number
}
