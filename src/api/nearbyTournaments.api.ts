import apiClient from './client'
import type { NearbyFilters, NearbyTournaments } from '../types/nearbyTournaments.types'

export const NEARBY_TOURNAMENTS_KEY = ['me', 'tournaments', 'near'] as const

/**
 * "Torneios perto de mim" (SPEC-20261108-1639): públicos e futuros num raio (30 ou 100 km) da localização do navegador
 * (`lat`/`lng`, só nesta chamada) ou da cidade/UF do perfil. Filtros: buy-in máximo, dia da semana e formato.
 */
export async function getNearby(filters: NearbyFilters = {}): Promise<NearbyTournaments> {
  const response = await apiClient.get<NearbyTournaments>('/me/tournaments/near', {
    params: {
      lat: filters.lat ?? undefined,
      lng: filters.lng ?? undefined,
      radiusKm: filters.radiusKm ?? undefined,
      maxBuyIn: filters.maxBuyIn ?? undefined,
      weekday: filters.weekday ?? undefined,
      format: filters.format ?? undefined,
      page: filters.page ?? undefined,
      pageSize: filters.pageSize ?? undefined,
    },
  })
  return response.data
}
