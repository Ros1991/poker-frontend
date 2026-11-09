import apiClient from './client'
import type { JoinRequest, MyJoinState, TournamentJoinOverview } from '../types/joinRequest.types'

// Pedido de vaga em torneio público (SPEC-20261108-1639): o interessado pede (me/join-requests) e quem gerencia o
// home game decide (tournaments/{id}/join-requests). A fila "Reservas" também sai para o terminal do dealer.

/** Pedidos, reservas e espera do torneio (quem gerencia) */
export const JOIN_REQUESTS_KEY = (tournamentId: string) => ['join-requests', tournamentId] as const
/** A fila "Reservas" (painel e terminal, inclusive o dealer por QR) */
export const RESERVATIONS_KEY = (tournamentId: string) => ['reservations', tournamentId] as const
/** O estado do botão "Quero participar" da conta no torneio */
export const MY_JOIN_STATE_KEY = (tournamentId: string, userId: string) => ['me', 'join-state', tournamentId, userId] as const

// ---- interessado ----

export async function getMyState(tournamentId: string): Promise<MyJoinState> {
  const response = await apiClient.get<MyJoinState>('/me/join-requests', { params: { tournamentId } })
  return response.data
}

/** Pedir vaga (uma por torneio) com um recado opcional (até 500) */
export async function request(tournamentId: string, message?: string | null): Promise<JoinRequest> {
  const response = await apiClient.post<JoinRequest>('/me/join-requests', { tournamentId, message: message || null })
  return response.data
}

/** Cancelar o próprio pedido (aguardando, reservado ou na espera) */
export async function cancel(requestId: string): Promise<JoinRequest> {
  const response = await apiClient.delete<JoinRequest>(`/me/join-requests/${requestId}`)
  return response.data
}

// ---- organizador ----

export async function getOverview(tournamentId: string): Promise<TournamentJoinOverview> {
  const response = await apiClient.get<TournamentJoinOverview>(`/tournaments/${tournamentId}/join-requests`)
  return response.data
}

export async function getReservations(tournamentId: string): Promise<JoinRequest[]> {
  const response = await apiClient.get<JoinRequest[]>(`/tournaments/${tournamentId}/join-requests/reservations`)
  return response.data
}

export async function approve(tournamentId: string, requestId: string): Promise<JoinRequest> {
  const response = await apiClient.post<JoinRequest>(`/tournaments/${tournamentId}/join-requests/${requestId}/approve`)
  return response.data
}

export async function decline(tournamentId: string, requestId: string): Promise<JoinRequest> {
  const response = await apiClient.post<JoinRequest>(`/tournaments/${tournamentId}/join-requests/${requestId}/decline`)
  return response.data
}

/** Remover a reserva da fila (a conta pode pedir de novo); a primeira da espera sobe */
export async function removeReservation(tournamentId: string, requestId: string): Promise<JoinRequest> {
  const response = await apiClient.post<JoinRequest>(`/tournaments/${tournamentId}/join-requests/${requestId}/remove`)
  return response.data
}
