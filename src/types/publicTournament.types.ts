import type { KnockoutType } from '../utils/knockout'
import type { PlanName } from './plan.types'
import type { TournamentStatus } from './tournament.types'

/**
 * Página pública do torneio (`GET public/tournaments/{slug}`, SPEC-20261108-1639): espelho do `PublicTournamentResponse`.
 * Só o que um estranho pode ver — nada de rua/número/CEP, coordenadas, e-mail ou dinheiro de terceiros; a distância vem
 * só quando a página manda `?lat&lng` (a localização do navegador nunca é guardada).
 */
export interface PublicBlindLevel {
  smallBlind: number
  bigBlind: number
  ante: number
  durationMinutes: number
}

export interface PublicTournament {
  tournamentId: string
  slug: string
  name: string
  /** Texto do organizador para quem é de fora */
  description: string | null
  date: string
  status: TournamentStatus
  /** Em andamento ou intervalo de acerto */
  hasStarted: boolean
  /** Finalizado: "já aconteceu" */
  isOver: boolean
  clubName: string
  district: string | null
  city: string | null
  state: string | null
  /** "Bairro, Cidade - UF" */
  locationSummary: string | null
  /** Km até o clube (1 casa), só com a localização do visitante e clube geocodificado */
  distanceKm: number | null
  buyInAmount: number
  rebuyAmount: number | null
  addonAmount: number | null
  maxRebuys: number | null
  addonAllowed: boolean
  /** 0 = ilimitado */
  maxAddons: number
  startingStack: number
  rebuyStack: number | null
  addonStack: number | null
  knockoutType: KnockoutType
  bountyAmount: number | null
  timebankCount: number | null
  timebankSeconds: number | null
  structureName: string | null
  levelCount: number
  firstLevel: PublicBlindLevel | null
  typicalLevelMinutes: number | null
  maxPlayers: number | null
  /** Inscritos + reservas aprovadas */
  confirmedPlayers: number
  /** Vagas que sobram (null sem limite) */
  spotsLeft: number | null
  estimatedPrizePool: number
  fullHousePrizePool: number | null
  organizerName: string
  organizerPhotoUrl: string | null
  /** Só dígitos com DDI; só com as duas portas (torneio e opt-in da conta) */
  organizerWhatsapp: string | null
  plan: PlanName
  showBadge: boolean
  clubLogoUrl: string | null
}
