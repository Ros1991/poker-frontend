import apiClient from './client'
import type { PaginatedResponse } from '../types/common.types'
import type {
  Tournament,
  CreateTournamentRequest,
  SatelliteSeasonFinal,
  UpdateTournamentPublicityRequest,
} from '../types/tournament.types'
import type { PixKeyType } from '../utils/pix'

export async function getAll(
  homeGameId: string,
  params?: { page?: number; pageSize?: number; search?: string },
): Promise<PaginatedResponse<Tournament>> {
  const response = await apiClient.get<PaginatedResponse<Tournament>>(
    `/home-games/${homeGameId}/Tournaments`,
    { params },
  )
  return response.data
}

export async function getById(id: string): Promise<Tournament> {
  const response = await apiClient.get<Tournament>(`/tournaments/${id}`)
  return response.data
}

export async function create(
  homeGameId: string,
  data: CreateTournamentRequest,
): Promise<Tournament> {
  const response = await apiClient.post<Tournament>(
    `/home-games/${homeGameId}/Tournaments`,
    data,
  )
  return response.data
}

export async function update(
  homeGameId: string,
  id: string,
  data: CreateTournamentRequest,
): Promise<Tournament> {
  const response = await apiClient.put<Tournament>(
    `/home-games/${homeGameId}/Tournaments/${id}`,
    data,
  )
  return response.data
}

export async function updateStatus(
  homeGameId: string,
  id: string,
  status: string,
): Promise<Tournament> {
  const response = await apiClient.patch<Tournament>(
    `/home-games/${homeGameId}/Tournaments/${id}/status`,
    { status },
  )
  return response.data
}

export async function remove(homeGameId: string, id: string): Promise<void> {
  await apiClient.delete(`/home-games/${homeGameId}/Tournaments/${id}`)
}

/**
 * PIX do dia (SPEC-20261023-1218): mande a chave já normalizada e o tipo (`toPixKeyPayload` de utils/pix.ts). A API
 * grava no formato do DICT; fora de formato → 400 com a mensagem; 11 dígitos que podem ser CPF ou celular exigem o tipo.
 */
export async function updatePixKey(
  id: string,
  pixKey: string | null,
  pixKeyType: PixKeyType | null = null,
): Promise<Tournament> {
  const response = await apiClient.put<Tournament>(`/tournaments/${id}/pix-key`, {
    pixKey,
    pixKeyType,
  })
  return response.data
}

/**
 * Divulgação (SPEC-20261108-1639): o atalho "Divulgar" do painel — público, descrição, vagas e a porta do WhatsApp do
 * organizador. Campo ausente = manter; ao ficar público pela primeira vez o `publicSlug` nasce e não muda mais.
 */
export async function updatePublicity(id: string, data: UpdateTournamentPublicityRequest): Promise<Tournament> {
  const response = await apiClient.put<Tournament>(`/tournaments/${id}/publicity`, data)
  return response.data
}

/**
 * "Trazer para o final" (SPEC-20261210-1358, D7): o acúmulo que chegou ao ranking depois da transferência da caixinha soma
 * ao snapshot do final. 400 sem acúmulo novo, com o final encerrado ou com a premiação confirmada; 402 no plano Mesa.
 */
export async function bringAccumulatedToFinal(id: string): Promise<Tournament> {
  const response = await apiClient.post<Tournament>(`/tournaments/${id}/season-final/bring-accumulated`)
  return response.data
}

/**
 * Os finais da temporada do home game que ainda podem receber um satélite (SPEC-20261210-1359): não cancelados nem
 * finalizados. Lista do seletor do cartão "Satélite do final"; 402 no plano Mesa (só chame com Rankings).
 */
export async function getOpenSeasonFinals(homeGameId: string): Promise<SatelliteSeasonFinal[]> {
  const response = await apiClient.get<SatelliteSeasonFinal[]>(`/home-games/${homeGameId}/Tournaments/season-finals`)
  return response.data
}

export async function updatePunctualityBonus(
  id: string,
  count: number,
  chips: number,
): Promise<Tournament> {
  const response = await apiClient.put<Tournament>(
    `/tournaments/${id}/punctuality-bonus`,
    { count, chips },
  )
  return response.data
}
