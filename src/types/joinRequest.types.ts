import type { TournamentStatus } from './tournament.types'

// Pedido de vaga em torneio público (SPEC-20261108-1639): espelho de JoinRequestResponses.cs.

/** Aberto = Pending | Approved | Waitlisted (um por conta e torneio); cancelado pode pedir de novo, recusado não */
export type JoinRequestStatus = 'Pending' | 'Approved' | 'Waitlisted' | 'Declined' | 'Cancelled'

export const OPEN_JOIN_REQUEST_STATUSES: readonly JoinRequestStatus[] = ['Pending', 'Approved', 'Waitlisted']

export interface JoinRequest {
  id: string
  tournamentId: string
  status: JoinRequestStatus
  message: string | null
  /** Posição na lista de espera (1 = a próxima); null fora dela */
  waitlistPosition: number | null
  requestedAt: string
  decidedAt: string | null
  /** Conta que pediu; null na vaga de satélite de um jogador sem conta (SPEC-20261210-1400) */
  userId: string | null
  /** Nome público da conta (apelido, senão o nome) — ou o do jogador, na vaga sem conta */
  userName: string
  userHandle: string
  userPhotoUrl: string | null
  personId: string | null
  personName: string | null
  personPhotoUrl: string | null
  /** A reserva já virou inscrição */
  hasEntry: boolean
  /** Vaga de satélite (SPEC-20261210-1400): o satélite que deu a vaga; null na reserva comum */
  seatFromTournamentId: string | null
  seatFromTournamentName: string | null
  /** Valor da vaga (buy-in do final na hora): o buy-in nasce pago por ele ao inscrever; vira prêmio se a vaga não for usada */
  seatValue: number | null
}

/**
 * Uma reserva na fila "Reservas" (`GET tournaments/{id}/join-requests/reservations`), como a aba de inscrições e o terminal
 * a veem — inclusive o dealer por QR e o membro comum: nome de exibição, foto, jogador e estado. Sem o recado do
 * interessado e sem o handle da conta (ficam na lista de pedidos de quem gerencia).
 */
export interface Reservation {
  id: string
  tournamentId: string
  status: JoinRequestStatus
  waitlistPosition: number | null
  personId: string | null
  /** Nome de exibição do jogador (apelido, senão o nome), ou o nome público da conta */
  displayName: string
  photoUrl: string | null
  /** A reserva já virou inscrição */
  hasEntry: boolean
  /** A reserva tem uma conta por trás (o "Conversar" só com conta); falsa na vaga de satélite de jogador sem conta */
  hasAccount: boolean
  /** Vaga de satélite (SPEC-20261210-1400): o satélite que deu a vaga; null na reserva comum */
  seatFromTournamentId: string | null
  /** Nome do satélite ("Vaga pelo satélite <nome>") */
  seatFromTournamentName: string | null
  /** Valor da vaga: o buy-in nasce pago por ele ao inscrever */
  seatValue: number | null
}

/** `GET tournaments/{id}/join-requests` (quem gerencia) */
export interface TournamentJoinOverview {
  pending: JoinRequest[]
  /** Reservas aprovadas ainda sem inscrição — a fila "Reservas" */
  reservations: JoinRequest[]
  waitlist: JoinRequest[]
  maxPlayers: number | null
  spotsTaken: number
  spotsLeft: number | null
}

/** Pedido pendente no Início, com o torneio e o home game */
export interface InicioJoinRequest extends JoinRequest {
  tournamentName: string
  homeGameId: string
  /** Null no principal de dono Mesa */
  homeGameName: string | null
}

/** `GET me/join-requests?tournamentId=`: o estado do botão "Quero participar" */
export interface MyJoinState {
  tournamentId: string
  request: JoinRequest | null
  registered: boolean
  manages: boolean
  canRequest: boolean
}

/** Um torneio futuro da conta em "Meus torneios › Próximos" */
export interface MyUpcomingTournament {
  tournamentId: string
  publicSlug: string | null
  name: string
  date: string
  status: TournamentStatus
  homeGameId: string
  homeGameLabel: string
  buyInAmount: number
  /** Inscrição vinculada (ou reserva que já virou inscrição) */
  registered: boolean
  requestId: string | null
  requestStatus: JoinRequestStatus | null
  waitlistPosition: number | null
  /** "Bairro, Cidade - UF" (com a rua e o número se o dono liberou o endereço do home game) */
  locationSummary: string | null
  /** O dono liberou o endereço: a rua já está em locationSummary mesmo sem aprovação */
  addressIsPublic: boolean
  /** Endereço completo — só aprovado/inscrito */
  fullAddress: string | null
  /** "Como chegar" — só aprovado/inscrito */
  mapUrl: string | null
}

export const JOIN_REQUEST_STATUS_LABELS: Record<JoinRequestStatus, string> = {
  Pending: 'Aguardando o organizador',
  Approved: 'Vaga reservada',
  Waitlisted: 'Na lista de espera',
  Declined: 'Recusado',
  Cancelled: 'Cancelado',
}
