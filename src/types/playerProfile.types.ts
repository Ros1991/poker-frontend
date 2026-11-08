/**
 * Perfil público do jogador e "jogou com você" (SPEC-20261108-1636; amizade na SPEC-20261108-1637): espelho de
 * `PlayerProfileResponses.cs` (`GET players/{handle}`, `GET me/played-with`). Por regra, nada de nome completo, e-mail,
 * WhatsApp ou dinheiro de terceiros chega aqui — o nome de exibição é o apelido ou só o primeiro nome.
 */
import type { FriendshipStatus, FriendUser, ProfileFriendship } from './friends.types'

export interface PlayerProfileRanking {
  name: string
  /** Página pública `/r/<slug>` */
  slug: string
}

export interface PlayerProfileHomeGame {
  id: string
  /** Nome do clube; no principal de dono Mesa, "Torneios de <organizador>" */
  label: string
  /** Rankings ativos do clube com página pública (até 3) */
  publicRankings: PlayerProfileRanking[]
}

export interface PlayerSeasonStats {
  year: number
  tournaments: number
  wins: number
  /** Vezes na premiação */
  inTheMoney: number
  /** Melhor colocação (1 = campeão); null sem torneio finalizado com posição */
  bestPosition: number | null
}

/** `GET players/{handle}`. Com `isPrivate`, só id, handle, apelido e foto vêm preenchidos. */
export interface PlayerProfile {
  id: string
  handle: string
  /** Apelido; sem apelido, o primeiro nome */
  displayName: string
  photoUrl: string | null
  /** Quem vê é a própria dona do perfil (sem pré-visualização) */
  isOwner: boolean
  /** A visibilidade escondeu o perfil de quem vê: a tela mostra "perfil privado" */
  isPrivate: boolean
  /** Resposta calculada como para um desconhecido (`?preview=stranger`) */
  isPreview: boolean
  city: string | null
  state: string | null
  bio: string | null
  /** Clubes em comum com quem vê (no próprio perfil, todos os clubes da conta) */
  commonHomeGames: PlayerProfileHomeGame[]
  /** Números da temporada do ano corrente; null no perfil privado */
  season: PlayerSeasonStats | null
  /** Conquistas: null até a SPEC de conquistas ("em breve") */
  achievements: string[] | null
  /** Quantos amigos a conta tem (SPEC-20261108-1637); null no perfil privado (respeita a visibilidade) */
  friendCount: number | null
  /** Amigos em comum com quem vê (até 6); vazio no perfil privado e no próprio perfil */
  mutualFriends: FriendUser[]
  /** Total de amigos em comum (a lista pode estar cortada) */
  mutualFriendCount: number
  /** A relação de quem vê com o perfil (vem até no perfil privado); null só na pré-visualização */
  friendship: ProfileFriendship | null
}

/** `GET me/played-with`: uma conta que jogou os mesmos torneios que a conta logada */
export interface PlayedWithPlayer {
  id: string
  handle: string
  displayName: string
  photoUrl: string | null
  city: string | null
  state: string | null
  /** Torneios em comum */
  timesPlayed: number
  /** Data do torneio em comum mais recente */
  lastPlayedAt: string
  /** Relação com quem vê (SPEC-20261108-1637): None | RequestSent | RequestReceived | Friends */
  friendshipStatus: FriendshipStatus
  /** Id do pedido pendente; null fora de RequestSent/RequestReceived */
  friendshipId: string | null
  /** Pode pedir amizade agora (botão "Adicionar" no cartão) */
  canRequestFriendship: boolean
}
