import type { Person } from './person.types'

export type EntryStatus = 'Registered' | 'Active' | 'Eliminated' | 'Awarded' | 'PaidOut'

export type PaymentStatus = 'Pending' | 'PartiallyPaid' | 'Paid' | 'Overpaid'

export interface TournamentEntry {
  id: string
  tournamentId: string
  personId: string
  person: Person
  tableId: string | null
  seatNumber: number | null
  status: EntryStatus
  /** Legado (SPEC-20261023-1213, F15): sempre false em inscrição nova — o pagamento vem da tela de pagamentos */
  buyInPaid: boolean
  buyInAmount: number
  rebuyCount: number
  rebuyTotal: number
  /** Quantos add-ons comprou (SPEC-20261027-1311): cada um é uma unidade; o antigo duplo virou 2 */
  addonCount: number
  /** Tem algum add-on (addonCount > 0) */
  addonPurchased: boolean
  /** Total em dinheiro dos add-ons */
  addonAmount: number
  totalDue: number
  totalPaid: number
  balance: number
  paymentStatus: PaymentStatus
  finalPosition: number | null
  eliminatedAt: string | null
  /** Inscrição de quem eliminou este jogador (null = não informado, ainda jogando ou eliminação desfeita) */
  eliminatedById: string | null
  /**
   * Quantas pessoas este jogador eliminou neste torneio (SPEC-20261026-1908). Só a lista (GET entries) preenche; as
   * respostas de uma inscrição só (rebuy, add-on, pagamento) vêm com 0.
   */
  eliminationsCount: number
  /** Knockout (SPEC-20261026-1909): o que está na cabeça do jogador agora (0 depois de eliminado e no Normal) */
  bountyHead: number
  /** Knockout: dinheiro de bounty que o jogador já ganhou eliminando os outros */
  bountyWon: number
  /** Timebank (SPEC-20261029-1722): quantos o jogador ainda tem (0 no torneio sem timebank) */
  timebanksRemaining: number
  /**
   * Bônus de fichas por posição no ranking (SPEC-20261210-1400): fichas a mais no stack inicial no final da temporada (0 fora
   * do final ou sem bônus); entra nas fichas em jogo e na média
   */
  bonusChips: number
  /** Posição do jogador na classificação do ranking quando foi inscrito (o "Xº da temporada"); null sem posição */
  bonusPosition: number | null
  prizeAmount: number
  prizePaid: boolean
  rankingPoints: number
  createdAt: string
}

/**
 * Resposta de POST entries/{id}/timebank/use e /adjust (SPEC-20261029-1722): a inscrição com o novo número, a atividade
 * gravada (o "Desfazer" do toast desfaz exatamente ela) e os segundos de cada timebank do torneio
 */
export interface TimebankResult {
  entry: TournamentEntry
  activityId: string
  seconds: number
  /** O mesmo actionId já estava registrado (o "Tentar de novo" não descontou outra vez) */
  alreadyRegistered: boolean
}

/** Inscrição individual: nasce sempre Pendente (sem "buy-in pago") */
export interface CreateEntryRequest {
  personId: string
  /**
   * Final da temporada só para o Top N (SPEC-20261210-1358): sem isto, quem está fora do Top N volta 409 `outside_top_n`
   * (ver `outsideTopNError`); com true, inscreve mesmo assim
   */
  confirmOutsideTopN?: boolean
}

/** POST entries/{id}/addon (SPEC-20261027-1311): 1 a 10 por vez, até o máximo do torneio; ausente = 1 */
export interface AddonRequest {
  quantity?: number
  /** Fora do período (SPEC-20261105-1707): true depois de o usuário confirmar a pergunta do 409 `outside_window` */
  confirmOutsideWindow?: boolean
}

/** POST entries/{id}/rebuy (SPEC-20261105-1707: com a confirmação de fora do período; o antigo { entryId, paid } não era usado) */
export interface RebuyRequest {
  quantity?: number
  /** Fora do período: true depois de o usuário confirmar a pergunta do 409 `outside_window` */
  confirmOutsideWindow?: boolean
}

export interface EliminateRequest {
  entryId: string
  position?: number
  eliminatedByEntryId?: string
}

/** Resultado de POST .../eliminate */
export interface EliminationResult {
  position: number
  playerName: string
  eliminatedBy: string | null
  playersRemaining: number
  isInTheMoney: boolean
  whatsAppLink: string | null
  /** Knockout: a cabeça do eliminado, o que foi em dinheiro para quem eliminou e (PKO) o que somou na cabeça dele */
  bountyAmount?: number | null
  bountyCash?: number | null
  bountyToHead?: number | null
  /** A eliminação deixou só o campeão: o torneio se finalizou sozinho (revisão geral 2) */
  tournamentFinished?: boolean
  /** Apelido (ou nome) do campeão, quando o torneio se finalizou nesta eliminação */
  championName?: string | null
}

/** Mesa aberta pela inscrição (SPEC-20261023-1214) */
export interface SeatingOpenedTable {
  tableId: string
  tableName: string
}

/** Onde cada um sentou */
export interface SeatingSeat {
  entryId: string
  playerName: string
  tableId: string
  tableName: string
  seatNumber: number
}

/** Quem já estava sentado e mudou para a mesa aberta agora ("Ana: Mesa 1, lugar 3 → Mesa 2, lugar 5") */
export interface SeatingMove {
  entryId: string
  playerName: string
  fromTableId: string
  fromTableName: string
  fromSeat: number | null
  toTableId: string
  toTableName: string
  toSeat: number
}

/** Resultado do assento da inscrição (espelha SeatingResultResponse do backend) */
export interface SeatingResult {
  /** Plano do dono com mesas: sem ele ninguém senta e o resultado não fala de mesa */
  tablesEnabled: boolean
  /** Torneio já começou (late registration): mudar de lugar entre uma mão e outra */
  inProgress: boolean
  openedTables: SeatingOpenedTable[]
  /** Os inscritos agora (e, na primeira mesa, quem já estava inscrito sem lugar) */
  seated: SeatingSeat[]
  moves: SeatingMove[]
  /** Texto pronto, ex.: "Mesa 2 aberta: 4 jogadores movidos" */
  summary: string | null
}

/** Resposta de POST .../entries/bulk */
export interface BulkCreateEntriesResult {
  entries: TournamentEntry[]
  seating: SeatingResult
}

/** Jogador do home game que ainda não está no torneio (só id, nome, apelido e foto — sem contato) */
export interface AvailablePlayer {
  id: string
  fullName: string
  nickname: string | null
  /** Foto exibida (a da conta vinculada, se tiver — SPEC-20261029-1725) */
  photoUrl: string | null
}

