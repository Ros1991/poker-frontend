import apiClient from './client'
import publicClient from './publicClient'
import type { InviteInfo, LinkRequest, MyLinkRequest, TournamentInvite } from '../types/playerLink.types'

// Vínculo pelo jogador (SPEC-20261108-1632): o organizador mostra o convite do torneio (QR/link); quem lê entra na
// conta e pede "sou eu" entre os inscritos sem conta; o organizador aprova ou recusa no painel ou no Início.

/** Chave da consulta dos pedidos pendentes do torneio (painel, janela do convite e card compartilham) */
export const LINK_REQUESTS_KEY = (tournamentId: string) => ['link-requests', tournamentId] as const
/** Chave da consulta do convite ativo do torneio */
export const TOURNAMENT_INVITE_KEY = (tournamentId: string) => ['tournament-invite', tournamentId] as const

// ---- Convite (quem acessa o torneio, logado) ----

export async function getActiveInvite(tournamentId: string): Promise<TournamentInvite | null> {
  const response = await apiClient.get<TournamentInvite | ''>(`/tournaments/${tournamentId}/invite`)
  return response.status === 204 || !response.data ? null : response.data
}

/** Gera (ou renova) o convite: o anterior deixa de valer; os pedidos já feitos continuam */
export async function createInvite(tournamentId: string): Promise<TournamentInvite> {
  const response = await apiClient.post<TournamentInvite>(`/tournaments/${tournamentId}/invite`)
  return response.data
}

// ---- Página do convite ----

/** O torneio e os inscritos sem conta (sem login; limite por IP) */
export async function getInvite(code: string): Promise<InviteInfo> {
  const response = await publicClient.get<InviteInfo>(`/invite/${encodeURIComponent(code)}`)
  return response.data
}

/** O último pedido da conta logada neste torneio */
export async function getMyRequest(code: string): Promise<MyLinkRequest> {
  const response = await apiClient.get<MyLinkRequest>(`/invite/${encodeURIComponent(code)}/my-request`)
  return response.data
}

/** "Sou eu" (personId) ou "Não estou na lista" (notInList) — exige login */
export async function claim(code: string, body: { personId?: string; notInList?: boolean }): Promise<LinkRequest> {
  const response = await apiClient.post<LinkRequest>(`/invite/${encodeURIComponent(code)}/claim`, body)
  return response.data
}

// ---- Pedidos (quem gerencia o home game) ----

export async function listRequests(tournamentId: string): Promise<LinkRequest[]> {
  const response = await apiClient.get<LinkRequest[]>(`/tournaments/${tournamentId}/link-requests`)
  return response.data
}

export async function approve(tournamentId: string, requestId: string, personId?: string): Promise<LinkRequest> {
  const response = await apiClient.post<LinkRequest>(
    `/tournaments/${tournamentId}/link-requests/${requestId}/approve`,
    personId ? { personId } : {},
  )
  return response.data
}

export async function decline(tournamentId: string, requestId: string): Promise<LinkRequest> {
  const response = await apiClient.post<LinkRequest>(`/tournaments/${tournamentId}/link-requests/${requestId}/decline`)
  return response.data
}
