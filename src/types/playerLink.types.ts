// Vínculo pelo jogador (SPEC-20261108-1632): espelho dos DTOs de PlayerLinkResponses.cs.

/** Convite ativo do torneio (`GET/POST tournaments/{id}/invite`): o código vai no QR/link `/entrar-no-torneio/{code}`. */
export interface TournamentInvite {
  id: string
  /** 8 caracteres sem 0/O/1/I */
  code: string
  expiresAt: string
  createdAt: string
  /** Pedidos "sou eu" aguardando o organizador */
  pendingCount: number
}

/** Um inscrito ainda sem conta, como quem lê o convite vê: só o nome de exibição e a foto. */
export interface InvitePlayer {
  personId: string
  displayName: string
  photoUrl: string | null
}

/** `GET invite/{code}` (sem login) */
export interface InviteInfo {
  tournamentId: string
  tournamentName: string
  date: string
  status: string
  /** Nome do clube (ou do organizador, no Mesa) */
  clubName: string
  expiresAt: string
  players: InvitePlayer[]
}

export type LinkRequestStatus = 'Pending' | 'Approved' | 'Declined' | 'Expired'

/** Pedido de vínculo (lista do organizador, Início e a resposta do "Sou eu") */
export interface LinkRequest {
  id: string
  tournamentId: string
  status: LinkRequestStatus
  requestedAt: string
  expiresAt: string
  decidedAt: string | null
  /** "Não estou na lista": sem jogador escolhido */
  notInList: boolean
  message: string | null
  emailCopied: boolean
  userId: string
  userName: string
  userNickname: string | null
  /** Só para quem gerencia (para cadastrar quem não está na lista com este e-mail) */
  userEmail: string | null
  userPhotoUrl: string | null
  personId: string | null
  personName: string | null
  personPhotoUrl: string | null
}

/** Pedido pendente no Início, com o torneio e o home game */
export interface InicioLinkRequest extends LinkRequest {
  tournamentName: string
  homeGameId: string
  /** Null no principal de dono Mesa */
  homeGameName: string | null
}

/** `GET invite/{code}/my-request` (logado) */
export interface MyLinkRequest {
  tournamentId: string
  /** A conta já é um inscrito vinculado neste torneio (nome de exibição) */
  linkedPlayerName: string | null
  /** Último pedido da conta neste torneio */
  request: LinkRequest | null
}

/** Nome de exibição da conta que pediu: apelido, senão o nome */
export function linkRequestUserLabel(r: Pick<LinkRequest, 'userName' | 'userNickname'>): string {
  return r.userNickname?.trim() ? r.userNickname : r.userName
}

/** "ABCD EFGH": o código do convite em dois blocos, para ler em voz alta ou digitar */
export function formatInviteCode(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)} ${code.slice(4)}` : code
}
