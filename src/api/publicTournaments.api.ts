import publicClient from './publicClient'
import type { PublicTournament } from '../types/publicTournament.types'
import { visitorLocationHeaders } from './visitorLocation'

/** Chave da consulta da página pública (com a localização do visitante, quando ele permitiu) */
export const publicTournamentQueryKey = (slug: string, lat?: number | null, lng?: number | null) =>
  ['public-tournament', slug, lat ?? null, lng ?? null] as const

/**
 * Página pública do torneio (SPEC-20261108-1639), sem login. Com `lat`/`lng` a API devolve a distância aproximada (km
 * inteiros) até o clube; as coordenadas vão só nesta chamada, no cabeçalho `X-Visitor-Location` (nunca na URL, que fica
 * em histórico e log), e nunca são guardadas (nem aqui, nem no servidor).
 */
export async function getBySlug(slug: string, lat?: number | null, lng?: number | null): Promise<PublicTournament> {
  const response = await publicClient.get<PublicTournament>(`/public/tournaments/${encodeURIComponent(slug)}`, {
    headers: visitorLocationHeaders(lat, lng),
  })
  return response.data
}
