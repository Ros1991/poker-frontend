/**
 * Amigos, pedidos e bloqueios (SPEC-20261108-1637): espelho de `FriendResponses.cs` (`me/friends`, `me/friend-requests`,
 * `me/blocks`, `players/{handle}/friend-request|block`, `friend-requests/{id}/accept|decline`, `admin/users/{id}/blocks`).
 * Mesma regra do perfil público: nada de nome completo, e-mail, WhatsApp ou dinheiro de terceiros — o nome é o apelido
 * ou só o primeiro nome. A Administração (`AdminUserBlocks`) é a exceção: vê o nome completo.
 */

/** Relação de quem vê com uma conta (perfil e cartões do "jogou com você"). Bloqueio nunca chega: o perfil é 404. */
export type FriendshipStatus = 'Self' | 'None' | 'RequestSent' | 'RequestReceived' | 'Friends'

export interface ProfileFriendship {
  status: FriendshipStatus
  /** Id do pedido pendente (aceitar, recusar ou cancelar); null fora de RequestSent/RequestReceived */
  friendshipId: string | null
  /** Pode pedir agora (status None e a privacidade de quem recebe permite) */
  canRequest: boolean
  /** Por que não pode (privacidade de quem recebe — genérico quando o perfil dele é privado para você); null quando pode */
  cannotRequestReason: string | null
}

/** Uma conta vista por terceiros nas listas */
export interface FriendUser {
  id: string
  handle: string
  /** Apelido; sem apelido, o primeiro nome */
  displayName: string
  photoUrl: string | null
  /** Cidade/UF só com o perfil dela visível para você (Everyone; Friends quando são amigos); senão nulos */
  city: string | null
  state: string | null
}

/** "Jogando agora": o torneio em andamento do amigo e o caminho que quem vê pode abrir */
export interface FriendPlayingNow {
  tournamentId: string
  tournamentName: string
  homeGameLabel: string
  /** `/meus-torneios/{id}` (quem vê está inscrito) ou `/tournaments/{id}` (dono/membro do clube) */
  link: string
}

/** Um amigo (`GET me/friends`) */
export interface Friend extends FriendUser {
  friendsSince: string
  /** null quando o amigo não está num torneio em andamento que quem vê pode acompanhar */
  playingNow: FriendPlayingNow | null
}

/** Um pedido pendente */
export interface FriendRequest {
  /** Id do registro (aceitar/recusar/cancelar) */
  id: string
  user: FriendUser
  requestedAt: string
}

/** `GET me/friend-requests`: recebidos (aceitar/recusar) e enviados (cancelar) */
export interface FriendRequests {
  received: FriendRequest[]
  sent: FriendRequest[]
}

/** Uma conta que eu bloqueei (`GET me/blocks`) */
export interface BlockedUser extends FriendUser {
  blockedAt: string
}

/** Resposta de pedir/aceitar: a relação resultante */
export interface FriendshipAction {
  friendship: ProfileFriendship
  /** Um pedido cruzado virou amizade na hora */
  becameFriends: boolean
}

/** Administração: bloqueios feitos pela conta e sofridos por ela */
export interface AdminBlockEntry {
  userId: string
  fullName: string
  handle: string
  photoUrl: string | null
  isActive: boolean
  blockedAt: string
}

export interface AdminUserBlocks {
  made: AdminBlockEntry[]
  received: AdminBlockEntry[]
}
