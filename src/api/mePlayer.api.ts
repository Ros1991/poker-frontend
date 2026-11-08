/**
 * Área do jogador (SPEC-20261029-1726): `GET me/player`, `GET me/tournaments` e `GET me/tournaments/{id}`. Só a própria
 * conta, sem escopo de home game; token de dealer não acessa (403). SPEC-20261108-1633: `GET me/tournaments/{id}/history`
 * (os lançamentos da conta no torneio), `GET me/rankings` e `GET me/rankings/{id}` (meus rankings).
 */
import apiClient from './client'
import type { PaginatedResponse } from '../types/common.types'
import type { MePlayerSummary, MyHistoryItem, MyRanking, MyTournament, MyTournamentLive } from '../types/mePlayer.types'

export const ME_PLAYER_QUERY_KEY = ['me', 'player'] as const
export const MY_TOURNAMENTS_QUERY_KEY = ['me', 'tournaments'] as const
export const MY_RANKINGS_QUERY_KEY = ['me', 'rankings'] as const

export async function getSummary(): Promise<MePlayerSummary> {
  const response = await apiClient.get<MePlayerSummary>('/me/player')
  return response.data
}

export interface MyTournamentsParams {
  homeGameId?: string | null
  page?: number
  pageSize?: number
}

export async function getMyTournaments({ homeGameId, page = 1, pageSize = 20 }: MyTournamentsParams = {}): Promise<
  PaginatedResponse<MyTournament>
> {
  const response = await apiClient.get<PaginatedResponse<MyTournament>>('/me/tournaments', {
    params: { homeGameId: homeGameId || undefined, page, pageSize },
  })
  return response.data
}

export async function getMyTournament(tournamentId: string): Promise<MyTournamentLive> {
  const response = await apiClient.get<MyTournamentLive>(`/me/tournaments/${tournamentId}`)
  return response.data
}

/** Os lançamentos das inscrições da conta no torneio, do mais recente para o mais antigo (404 sem inscrição) */
export async function getMyTournamentHistory(tournamentId: string): Promise<MyHistoryItem[]> {
  const response = await apiClient.get<MyHistoryItem[]>(`/me/tournaments/${tournamentId}/history`)
  return response.data
}

/** Os rankings em que a conta tem inscrição vinculada em algum torneio (lista vazia sem nenhum) */
export async function getMyRankings(): Promise<MyRanking[]> {
  const response = await apiClient.get<MyRanking[]>('/me/rankings')
  return response.data
}

/** Um ranking da conta (404 quando ela não participa dele) */
export async function getMyRanking(rankingId: string): Promise<MyRanking> {
  const response = await apiClient.get<MyRanking>(`/me/rankings/${rankingId}`)
  return response.data
}
