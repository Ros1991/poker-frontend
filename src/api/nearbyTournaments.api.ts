import apiClient from './client'
import type { NearbyFilters, NearbyTournaments } from '../types/nearbyTournaments.types'
import { visitorLocationHeaders } from './visitorLocation'

export const NEARBY_TOURNAMENTS_KEY = ['me', 'tournaments', 'near'] as const

/**
 * "Torneios perto de mim" (SPEC-20261108-1639): públicos e futuros num raio (30 ou 100 km) da localização do navegador
 * (`lat`/`lng`, só nesta chamada e só no cabeçalho `X-Visitor-Location`) ou da cidade/UF do perfil. Filtros: buy-in
 * máximo, dia da semana e formato. A distância vem em km inteiros até o ponto aproximado do clube.
 */
export async function getNearby(filters: NearbyFilters = {}): Promise<NearbyTournaments> {
  const response = await apiClient.get<NearbyTournaments>('/me/tournaments/near', {
    headers: visitorLocationHeaders(filters.lat, filters.lng),
    params: {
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
