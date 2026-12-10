import type { TournamentKind, TournamentStatus } from './tournament.types'
import type { EntryStatus, PaymentStatus } from './entry.types'
import type { PublicRanking } from './publicRanking.types'
import type { MyUpcomingTournament } from './joinRequest.types'
import type { KnockoutType } from '../utils/knockout'

/**
 * Área do jogador (SPEC-20261029-1726): espelha os DTOs do `MePlayerController` (`GET me/player`, `GET me/tournaments`,
 * `GET me/tournaments/{id}`). Tudo é da própria conta (inscrições cujo jogador está vinculado a ela — SPEC-20261029-1725);
 * do torneio, só as contagens. SPEC-20261108-1633 (área completa): dos outros jogadores só o que é público dentro do clube —
 * nome público (apelido, ou primeiro nome + inicial) e foto — no ranking, nos lugares da mesa e nas eliminações.
 */

/** Onde a conta joga (filtro de /meus-torneios) */
export interface MePlayerHomeGame {
  id: string
  /** Nome do clube; no Mesa "Torneios de <organizador>" (ou "Seus torneios") */
  label: string
  tournamentCount: number
}

/**
 * Um torneio da conta. Com reentrada, as inscrições dela no mesmo torneio viram uma linha (somas; status, posição e mesa
 * da mais recente). Sem Payments no plano do organizador, devido/pago/saldo vêm null; sem Prizes, o prêmio.
 */
export interface MyTournament {
  tournamentId: string
  name: string
  date: string
  status: TournamentStatus
  homeGameId: string
  homeGameLabel: string
  knockoutType: KnockoutType
  /** Regular | SeasonFinal | Satellite (SPEC-20261210-1358) */
  kind: TournamentKind
  /** Satélite (SPEC-20261210-1359): o nome do final que recebe o aporte; null fora do satélite */
  seasonFinalName: string | null
  totalEntries: number
  playersRemaining: number
  currentLevel: number | null
  isTimerRunning: boolean
  showsPayments: boolean
  showsPrizes: boolean
  entryCount: number
  entryStatus: EntryStatus
  finalPosition: number | null
  rebuyCount: number
  addonCount: number
  /** Bônus de fichas por posição no ranking no final da temporada (SPEC-20261210-1400): "+N fichas"; 0 sem bônus */
  bonusChips: number
  /** Posição da conta na classificação do ranking quando foi inscrita no final (o "Xº da temporada"); null sem posição */
  bonusPosition: number | null
  totalDue: number | null
  totalPaid: number | null
  balance: number | null
  paymentStatus: PaymentStatus | null
  prizeAmount: number | null
  /** Só no torneio com bounty */
  bountyWon: number | null
  /** Ranking do torneio (SPEC-20261108-1633); null sem ranking ou ranking excluído */
  rankingId: string | null
  rankingName: string | null
  /** Pontos da conta neste torneio no ranking (só torneio terminado com posição) */
  rankingPoints: number | null
  /** Posição da conta no ranking logo depois deste torneio */
  rankingPositionAfter: number | null
  rankingPlayersAfter: number | null
  /** Quem eliminou a conta (nome público), se registrado */
  eliminatedByName: string | null
  /** Quantos a conta eliminou neste torneio */
  eliminationsCount: number
}

/** Resposta crua do relógio (`TimerStateResponse`): o `useBlindTimer` normaliza */
export interface MyTimerState {
  currentLevel: number | null
  smallBlind: number
  bigBlind: number
  ante: number
  durationMinutes: number
  elapsedSeconds: number
  remainingSeconds: number
  isRunning: boolean
  isBreak: boolean
  isLastLevel: boolean
  nextLevel: { levelNumber: number; smallBlind: number; bigBlind: number; ante: number; isBreak: boolean } | null
}

export interface MyBlindLevel {
  levelNumber: number
  smallBlind: number
  bigBlind: number
  ante: number
  durationMinutes: number
  isBreak: boolean
}

/** Um lugar da mesa da conta (D3): `displayName` null = lugar livre */
export interface MyTableSeat {
  seatNumber: number
  isMe: boolean
  displayName: string | null
  photoUrl: string | null
}

/** A mesa da conta com os lugares (só com Tables, sentado e jogando) */
export interface MyTable {
  tableId: string
  tableNumber: number
  tableName: string | null
  maxSeats: number
  mySeat: number | null
  seats: MyTableSeat[]
}

export interface MyPrizePosition {
  position: number
  amount: number
}

/** Bolha: prêmios confirmados ou a sugestão da aba Premiação (só com Prizes e torneio acontecendo) */
export interface MyBubble {
  confirmed: boolean
  prizeCount: number
  playersRemaining: number
  /** Quantas eliminações faltam para todo mundo que sobrar estar na premiação (0 = já estão) */
  placesToMoney: number
  inTheMoney: boolean
  prizes: MyPrizePosition[]
}

export interface MyElimination {
  displayName: string
  position: number | null
  at: string
}

/** `GET me/tournaments/{id}`: o torneio ao vivo para quem joga (404 sem inscrição da conta) */
export interface MyTournamentLive extends MyTournament {
  /** Null quando o torneio não tem estrutura de blinds */
  timer: MyTimerState | null
  blindLevels: MyBlindLevel[]
  /** Premiação total (só com Prizes) */
  prizePool: number | null
  /** Final da temporada (SPEC-20261210-1358, D8): a caixinha do ranking dentro da premiação; null fora do final ou sem Prizes */
  rankingPrizeTaken: number | null
  /** Aportes de satélites dentro da premiação do final (0 até a SPEC-20261210-1359); null fora do final ou sem Prizes */
  satellitePrizeMoney: number | null
  /** PIX do torneio (só com Payments) */
  pixKey: string | null
  showsTables: boolean
  tableNumber: number | null
  tableName: string | null
  seatNumber: number | null
  bountyHead: number | null
  eliminatedAt: string | null
  // SPEC-20261108-1633: terminal do jogador
  /** Hora do servidor na resposta (o "você está no tempo" conta a partir dela) */
  serverNow: string
  /** Null = torneio sem timebank */
  timebankCount: number | null
  timebankSeconds: number | null
  timebanksRemaining: number | null
  /** Até quando vale o timebank que o dealer acabou de registrar para a conta (null fora disso) */
  onTheClockUntil: string | null
  table: MyTable | null
  bubble: MyBubble | null
  /** WhatsApp (só dígitos, com DDI) de quem responde pelo torneio; null sem cadastro */
  organizerWhatsapp: string | null
  organizerName: string | null
  /** Quem a conta eliminou, da mais recente para a mais antiga */
  eliminations: MyElimination[]
}

/** `GET me/tournaments/{id}/history`: um lançamento das inscrições da conta no torneio */
export interface MyHistoryItem {
  /** BuyIn, Rebuy, Addon, Payment, Settlement, PrizePayment, Elimination, Knockout ou o tipo da atividade */
  kind: string
  description: string
  amount: number | null
  at: string
  /** Desfeito/estornado depois */
  undone: boolean
}

/** Próximo torneio dos clubes onde a conta joga */
export interface MyNextTournament {
  tournamentId: string
  name: string
  date: string
  status: TournamentStatus
  homeGameId: string
  homeGameLabel: string
  buyInAmount: number
  /** Nome da estrutura de blinds (null = níveis próprios ou sem estrutura) */
  structureName: string | null
  /** "Bairro, Cidade" do clube; null sem endereço */
  locationSummary: string | null
  /** A conta já está inscrita nele */
  registered: boolean
}

/** Posição da conta num ranking de que participa */
export interface MyRankingPosition {
  rankingId: string
  name: string
  season: string | null
  homeGameId: string
  homeGameLabel: string
  /** Null enquanto a conta não pontuou em nenhuma etapa terminada */
  position: number | null
  playerCount: number
  totalPoints: number
  totalStages: number
}

/**
 * `GET me/rankings` e `me/rankings/{id}`: o ranking como a página pública /r/:slug o mostra, mais a posição e os pontos
 * da própria conta (`myPersonIds` são as linhas dela na classificação)
 */
export interface MyRanking extends PublicRanking {
  rankingId: string
  homeGameId: string
  homeGameLabel: string
  myPersonIds: string[]
  myPosition: number | null
  myTotalPoints: number
  myDiscardedPoints: number
  myTournamentsPlayed: number
}

/** `GET me/player`: o resumo de quem joga (Início) */
export interface MePlayerSummary {
  /** E-mail da conta (a dica de cadastrar o e-mail com o organizador) */
  email: string
  tournamentCount: number
  wins: number
  inTheMoney: number
  /** Soma do que deve (só torneios de organizador com controle de pagamentos) */
  openBalance: number
  openBalanceCount: number
  homeGames: MePlayerHomeGame[]
  /** Os 5 mais recentes */
  recent: MyTournament[]
  /** Iniciados em que a conta está inscrita */
  live: MyTournament[]
  /** Próximo torneio dos clubes onde joga (SPEC-20261108-1633); null sem nenhum */
  nextTournament: MyNextTournament | null
  /** Posição atual em cada ranking de que participa */
  rankings: MyRankingPosition[]
  /** "Próximos" (SPEC-20261108-1639): pedidos de vaga abertos e inscrições futuras, por data */
  upcoming: MyUpcomingTournament[]
}
