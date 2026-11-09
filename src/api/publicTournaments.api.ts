import publicClient from './publicClient'
import type { PublicTournament } from '../types/publicTournament.types'

/** Chave da consulta da página pública (com a localização do visitante, quando ele permitiu) */
export const publicTournamentQueryKey = (slug: string, lat?: number | null, lng?: number | null) =>
  ['public-tournament', slug, lat ?? null, lng ?? null] as const

/**
 * Página pública do torneio (SPEC-20261108-1639), sem login. Com `lat`/`lng` a API devolve a distância até o clube; as
 * coordenadas vão só nesta chamada e nunca são guardadas (nem aqui, nem no servidor).
 */
export async function getBySlug(slug: string, lat?: number | null, lng?: number | null): Promise<PublicTournament> {
  const response = await publicClient.get<PublicTournament>(`/public/tournaments/${encodeURIComponent(slug)}`, {
    params: lat != null && lng != null ? { lat, lng } : undefined,
  })
  return response.data
}
