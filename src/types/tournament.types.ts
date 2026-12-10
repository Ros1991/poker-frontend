import type { PlanName } from './plan.types'
import type { PixKeyType } from '../utils/pix'
import type { KnockoutType } from '../utils/knockout'

export type TournamentStatus =
  | 'Draft'
  | 'OpenForRegistration'
  | 'InProgress'
  | 'BreakSettlement'
  | 'Finished'
  | 'Cancelled'

/** Tipo do torneio (SPEC-20261210-1358): comum, final da temporada de um ranking ou satélite (só na SPEC-20261210-1359) */
export type TournamentKind = 'Regular' | 'SeasonFinal' | 'Satellite'

/** Quem joga o final da temporada (D3): todos do clube ou só os N primeiros do ranking (com confirmação para quem está fora) */
export type FinalEligibility = 'Everyone' | 'TopN'

/**
 * Quanto do satélite vai para o final (SPEC-20261210-1359): percentual do pool líquido do satélite (arredondado a múltiplo de
 * R$ 10, como o acumulado do ranking) ou valor fixo
 */
export type SatelliteContribMode = 'Percent' | 'Fixed'

/** O final visto do satélite (`tournament.seasonFinal`, só com `kind === 'Satellite'`) e o item de `GET …/season-finals` */
export interface SatelliteSeasonFinal {
  tournamentId: string
  name: string
  date: string
  status: TournamentStatus
  rankingName: string | null
  /** Buy-in do final de agora (SPEC-20261210-1400): o valor de cada vaga que o satélite dá */
  buyInAmount: number
}

/** Uma linha da tabela de bônus de fichas por posição no ranking (SPEC-20261210-1400): `rankingBonusChips` é o JSON dela */
export interface BonusChipsRow {
  position: number
  chips: number
}

/**
 * Um satélite visto do final (`tournament.satellites`, só com `kind === 'SeasonFinal'`): `expected` é o aporte previsto (valor de
 * agora do custo "Aporte para o final"); `transferred` é o que já entrou na premiação (null até o satélite ser finalizado)
 */
export interface SatelliteSummary {
  tournamentId: string
  name: string
  date: string
  status: TournamentStatus
  contribMode: SatelliteContribMode | null
  contribValue: number | null
  expected: number
  transferred: number | null
  transferredAt: string | null
  /** Vagas no final configuradas (SPEC-20261210-1400); null/0 = só dinheiro */
  seats: number | null
  /** Vagas dadas ao finalizar (null enquanto não finalizou) */
  seatsAwarded: number | null
  /** Soma das vagas dadas (buy-in do final na hora × vagas); null enquanto não finalizou */
  seatsAmount: number | null
}

/**
 * Composição da premiação do final (SPEC-20261210-1358): caixinha (acumulado do ranking transferido) + inscrições
 * (buy-ins, rebuys e add-ons) + satélites (aportes, 0 até a SPEC-20261210-1359) − despesas (custos) − bounties = total
 * (`netPrizePool`). Só vem no torneio com `kind === 'SeasonFinal'`.
 */
export interface PrizeComposition {
  rankingPrize: number
  entries: number
  satellites: number
  costs: number
  bounties: number
  total: number
  /**
   * Vagas de satélite ainda reservadas e sem inscrição (SPEC-20261210-1400): dinheiro RESERVADO fora de `total` e de
   * `extraPrizeMoney` — entra no pool quando o reservado é inscrito (buy-in pago "Satélite") ou vira prêmio se a vaga não
   * for usada. `seatValue` é o valor de cada uma quando todas valem o mesmo (senão null: use `seatsTotal`)
   */
  seatCount: number
  seatValue: number | null
  seatsTotal: number
}

export interface Tournament {
  id: string
  homeGameId: string
  homeGameName: string
  rankingId: string | null
  rankingName: string | null
  name: string
  status: TournamentStatus
  date: string
  buyInAmount: number
  rebuyAmount: number
  addonAmount: number
  startingStack: number
  rebuyStack: number | null
  addonStack: number | null
  maxRebuys: number
  addonAllowed: boolean
  /** Máximo de add-ons por jogador (SPEC-20261027-1311): 0 = ilimitado; o antigo duplo virou 2 */
  maxAddons: number
  currentLevel: number
  isTimerRunning: boolean
  totalEntries: number
  totalRebuys: number
  totalAddons: number
  playersRemaining: number
  totalPrizePool: number
  totalCosts: number
  netPrizePool: number
  /** Bounties comprados (inscrições + rebuys), à parte do prize pool — netPrizePool já vem sem eles (SPEC-20261026-1909) */
  totalBounties: number
  /** Formato (SPEC-20261026-1909): 'None' = Normal, 'Simple' = Knockout simples, 'Progressive' = PKO */
  knockoutType: KnockoutType
  /** Parte do buy-in (e de cada rebuy) que vira bounty; null no Normal */
  bountyAmount: number | null
  /** Timebank virtual (SPEC-20261029-1722): timebanks por jogador; null = torneio sem timebank (nada muda nas telas) */
  timebankCount: number | null
  /** Segundos de cada timebank (null sem timebank) */
  timebankSeconds: number | null
  prizeConfirmed: boolean
  settlementClosed: boolean
  blindStructureId: string | null
  seatsPerTable: number
  responsiblePixKey: string | null
  staffAmount: number | null
  rankingContribMode: string | null
  rankingContribValue: number | null
  rankingPrizeAccrued: number | null
  // Final da temporada (SPEC-20261210-1358)
  kind: TournamentKind
  /** Caixinha do ranking transferida para este final (snapshot); null no torneio comum */
  rankingPrizeTaken: number | null
  rankingPrizeTakenAt: string | null
  /** Dinheiro de fora do pool (caixinha + satélites), já dentro de netPrizePool */
  extraPrizeMoney: number
  finalEligibility: FinalEligibility
  finalTopN: number | null
  /** O final pontua no ranking (D5: falso por padrão) */
  countsForRanking: boolean
  /** Bônus de fichas por posição no ranking (SPEC-20261210-1400): JSON de `BonusChipsRow[]`; null = sem bônus */
  rankingBonusChips: string | null
  /** Acúmulo que chegou ao ranking depois da transferência (só no final): o "Trazer para o final" soma isto */
  rankingPendingAccumulated: number | null
  /** Temporada do ranking ligado já encerrada (null = aberta ou sem ranking) */
  rankingClosedAt: string | null
  /** Só no final: de onde vem cada real da premiação */
  prizeComposition: PrizeComposition | null
  // Satélite do final (SPEC-20261210-1359)
  /** O final que recebe o aporte deste satélite; null fora do satélite */
  seasonFinalTournamentId: string | null
  satelliteContribMode: SatelliteContribMode | null
  satelliteContribValue: number | null
  /** Aporte já enviado ao final (snapshot gravado ao finalizar; null até lá) */
  satelliteTransferred: number | null
  satelliteTransferredAt: string | null
  /** Vagas no final (SPEC-20261210-1400): quantos primeiros ganham a entrada paga; null/0 = sem vagas */
  satelliteSeats: number | null
  /** Só no satélite com vagas: a parte das vagas dentro do custo "Aporte para o final" (vagas × buy-in do final, limitadas aos inscritos) */
  satelliteSeatsAmount: number | null
  /** Só no satélite com vagas: o buy-in de agora do final (o valor de cada vaga enquanto o satélite não termina) */
  satelliteSeatValue: number | null
  /** Só no satélite: o aporte previsto (custo de agora: dinheiro + vagas) ou, finalizado, o efetivado (dinheiro enviado + vagas dadas) */
  satelliteContribution: number | null
  /** Só no satélite: o final que recebe */
  seasonFinal: SatelliteSeasonFinal | null
  /** Só no final: os satélites não cancelados com o aporte previsto e o efetivado */
  satellites: SatelliteSummary[] | null
  punctualityBonusCount: number | null
  punctualityBonusChips: number | null
  createdAt: string
  updatedAt: string
  // Torneio público (SPEC-20261108-1639): a página /t/{publicSlug} e o "perto de mim"
  isPublic: boolean
  /** Slug da página pública; nasce ao tornar público pela primeira vez e não muda (null = nunca foi público) */
  publicSlug: string | null
  /** Texto para quem é de fora (até 1.000) */
  publicDescription: string | null
  /** Vagas (reservas + inscrições); null = sem limite */
  maxPlayers: number | null
  /** Porta do torneio para o WhatsApp do organizador na página pública (a conta dele também precisa do opt-in) */
  showOrganizerWhatsapp: boolean
  // SPEC-20261023-1205: plano efetivo do DONO do home game do torneio.
  ownerPlan?: PlanName
  /** Recursos exclusivos liberados — use `hasFeature(tournament.planFeatures, 'Tables')` */
  planFeatures?: string[]
}

export interface CreateTournamentRequest {
  homeGameId: string
  rankingId?: string
  name: string
  date: string
  buyInAmount: number
  rebuyAmount: number
  addonAmount: number
  startingStack: number
  rebuyStack?: number
  addonStack?: number
  maxRebuys: number
  addonAllowed: boolean
  /** Máximo de add-ons por jogador (0 = ilimitado); na criação, ausente = herdar da estrutura (sem estrutura: 1) */
  maxAddons?: number
  blindStructureId?: string
  seatsPerTable?: number
  responsiblePixKey?: string | null
  /** Tipo escolhido da chave do dia (SPEC-20261023-1218); null = a API detecta */
  responsiblePixKeyType?: PixKeyType | null
  staffAmount?: number
  rankingContribMode?: 'PerPlayer' | 'Percent'
  rankingContribValue?: number
  /**
   * Quantos dealers trabalham no torneio quando a estrutura tem dealer pago (0–20; ausente = 1). Vira o custo
   * "Dealers (N × R$ X)" na criação (e na primeira estrutura de um rascunho) — SPEC-20261023-1215.
   */
  dealerCount?: number
  /** Formato knockout (SPEC-20261026-1909); na criação, ausente = herdar o padrão da estrutura */
  knockoutType?: KnockoutType
  /** Valor do bounty (parte do buy-in); null/ausente no Normal */
  bountyAmount?: number | null
  /**
   * Timebank (SPEC-20261029-1722): 0 = sem timebank, 1 a 99 por jogador; ausente = herdar da estrutura (criação) ou manter
   * (edição). Mudar a quantidade no rascunho reaplica nas inscrições.
   */
  timebankCount?: number
  /** Segundos de cada timebank (5 a 300); ausente = o da estrutura/o atual, senão 30 */
  timebankSeconds?: number
  // Divulgação (SPEC-20261108-1639): ausente = manter (edição) / privado (criação)
  isPublic?: boolean
  publicDescription?: string | null
  /** 2 a 999; null/0 = sem limite */
  maxPlayers?: number | null
  showOrganizerWhatsapp?: boolean
  // Final da temporada (SPEC-20261210-1358): ausente = manter (edição) / Regular (criação). SeasonFinal exige rankingId
  // e o recurso Rankings do plano; ao marcar, a caixinha do ranking vem para o torneio
  kind?: TournamentKind
  finalEligibility?: FinalEligibility
  /** 1 a 999, só com TopN */
  finalTopN?: number | null
  countsForRanking?: boolean
  /** Bônus de fichas por posição (SPEC-20261210-1400): JSON de `BonusChipsRow[]`; null/[] = sem bônus; ausente = manter (edição) */
  rankingBonusChips?: string | null
  // Satélite do final (SPEC-20261210-1359): com kind 'Satellite', o final (do mesmo home game, em aberto), o modo e o valor
  // do aporte (Percent de 0,01 a 100; Fixed > 0). Ausente = manter (edição)
  seasonFinalTournamentId?: string | null
  satelliteContribMode?: SatelliteContribMode | null
  satelliteContribValue?: number | null
  /** Vagas no final (SPEC-20261210-1400): 1 a 999; null/0 = sem vagas (aí o aporte em dinheiro é obrigatório); ausente = manter */
  satelliteSeats?: number | null
}

/** `PUT tournaments/{id}/publicity` (SPEC-20261108-1639): só a divulgação; campo ausente = manter */
export interface UpdateTournamentPublicityRequest {
  isPublic?: boolean
  publicDescription?: string | null
  maxPlayers?: number | null
  showOrganizerWhatsapp?: boolean
}

export interface UpdateTournamentRequest extends Partial<CreateTournamentRequest> {
  id: string
}

export interface UpdateTournamentStatusRequest {
  id: string
  status: TournamentStatus
}
