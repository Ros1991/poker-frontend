// Opções dos controles de privacidade (SPEC-20261108-1636, D12) — fora do componente por causa do react-refresh.
import type { FriendRequestsFrom, MessagesFrom, ProfileVisibility } from '../../types/profile.types'

export const PROFILE_VISIBILITY_OPTIONS: { value: ProfileVisibility; label: string }[] = [
  { value: 'Everyone', label: 'Todo mundo que está logado' },
  { value: 'Friends', label: 'Só os meus amigos' },
  { value: 'Nobody', label: 'Ninguém (só foto e apelido)' },
]

export const FRIEND_REQUESTS_OPTIONS: { value: FriendRequestsFrom; label: string }[] = [
  { value: 'Everyone', label: 'Qualquer pessoa' },
  { value: 'PlayedWith', label: 'Só quem já jogou comigo' },
  { value: 'Nobody', label: 'Ninguém' },
]

export const MESSAGES_FROM_OPTIONS: { value: MessagesFrom; label: string }[] = [
  { value: 'Friends', label: 'Só amigos' },
  { value: 'FriendsAndOrganizers', label: 'Amigos e organizadores de torneios públicos' },
]
