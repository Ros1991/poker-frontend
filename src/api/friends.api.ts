/**
 * Amigos, pedidos e bloqueios (SPEC-20261108-1637): sempre da conta logada (qualquer papel); token de dealer recebe 403.
 * Pedir/bloquear usam o handle (o que o perfil tem na URL); aceitar/recusar/cancelar usam o id do pedido; desfazer usa o
 * id da conta. 404 do pedir/bloquear = handle inexistente OU bloqueio em qualquer direção (a API não distingue).
 */
import apiClient from './client'
import type {
  AdminUserBlocks,
  BlockedUser,
  Friend,
  FriendRequests,
  FriendshipAction,
} from '../types/friends.types'

export const FRIENDS_QUERY_KEY = ['me', 'friends'] as const
export const FRIEND_REQUESTS_QUERY_KEY = ['me', 'friend-requests'] as const
export const BLOCKS_QUERY_KEY = ['me', 'blocks'] as const
export const adminUserBlocksQueryKey = (userId: string) => ['admin-user', userId, 'blocks'] as const

export async function getFriends(): Promise<Friend[]> {
  const response = await apiClient.get<Friend[]>('/me/friends')
  return response.data ?? []
}

export async function getFriendRequests(): Promise<FriendRequests> {
  const response = await apiClient.get<FriendRequests>('/me/friend-requests')
  return response.data ?? { received: [], sent: [] }
}

export async function getBlocks(): Promise<BlockedUser[]> {
  const response = await apiClient.get<BlockedUser[]>('/me/blocks')
  return response.data ?? []
}

/** 400 com a mensagem quando não pode (privacidade, carência, limite…); 404 handle inexistente/bloqueio. */
export async function requestFriendship(handle: string): Promise<FriendshipAction> {
  const response = await apiClient.post<FriendshipAction>(`/players/${encodeURIComponent(handle)}/friend-request`)
  return response.data
}

export async function acceptFriendRequest(id: string): Promise<FriendshipAction> {
  const response = await apiClient.post<FriendshipAction>(`/friend-requests/${id}/accept`)
  return response.data
}

/** Quem pediu não é avisado. */
export async function declineFriendRequest(id: string): Promise<void> {
  await apiClient.post(`/friend-requests/${id}/decline`)
}

export async function cancelFriendRequest(id: string): Promise<void> {
  await apiClient.delete(`/friend-requests/${id}`)
}

export async function removeFriend(userId: string): Promise<void> {
  await apiClient.delete(`/me/friends/${userId}`)
}

/** Idempotente; 404 quando a outra conta já bloqueou você. */
export async function blockUser(handle: string): Promise<void> {
  await apiClient.post(`/players/${encodeURIComponent(handle)}/block`)
}

/** Só quem bloqueou desbloqueia (400 caso contrário). */
export async function unblockUser(handle: string): Promise<void> {
  await apiClient.delete(`/players/${encodeURIComponent(handle)}/block`)
}

/** Administração (só Admin): bloqueios feitos e sofridos pela conta. */
export async function getAdminUserBlocks(userId: string): Promise<AdminUserBlocks> {
  const response = await apiClient.get<AdminUserBlocks>(`/admin/users/${userId}/blocks`)
  return response.data
}
