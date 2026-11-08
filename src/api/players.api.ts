/**
 * Perfil público do jogador e "jogou com você" (SPEC-20261108-1636): `GET players/{handle}` (qualquer conta logada;
 * 404 para handle inexistente, conta inativa ou bloqueio) e `GET me/played-with`. Token de dealer não acessa (403).
 */
import apiClient from './client'
import type { PlayedWithPlayer, PlayerProfile } from '../types/playerProfile.types'

export const PLAYER_PROFILE_QUERY_KEY = ['players', 'profile'] as const
export const PLAYED_WITH_QUERY_KEY = ['me', 'played-with'] as const

/** Valor de `?preview=` que faz a API aplicar a regra como para um desconhecido (pré-visualização do Meu perfil) */
export const STRANGER_PREVIEW = 'stranger'

export async function getPlayerProfile(handle: string, { preview = false }: { preview?: boolean } = {}): Promise<PlayerProfile> {
  const response = await apiClient.get<PlayerProfile>(`/players/${encodeURIComponent(handle)}`, {
    params: preview ? { preview: STRANGER_PREVIEW } : undefined,
  })
  return response.data
}

/** Quem jogou os mesmos torneios (dos dois lados com a opção ligada). A própria opção desligada = lista vazia. */
export async function getPlayedWith(limit = 8): Promise<PlayedWithPlayer[]> {
  const response = await apiClient.get<PlayedWithPlayer[]>('/me/played-with', { params: { limit } })
  return response.data ?? []
}
