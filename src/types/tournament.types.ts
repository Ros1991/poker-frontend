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
