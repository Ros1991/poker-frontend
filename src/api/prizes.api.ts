import apiClient from './client'

export interface PrizeItem {
  position: number
  amount: number
  percentage: number
}

export interface PrizeCalculationResult {
  grossPrizePool: number
  /** Dinheiro de fora do pool (SPEC-20261210-1358): a caixinha do ranking no final da temporada (+ satélites); 0 no comum */
  extraPrizeMoney?: number
  totalCosts: number
  netPrizePool: number
  /** Bounties à parte do prize pool (SPEC-20261026-1909): netPrizePool = bruto − custos − bounties */
  totalBounties?: number
  suggestedPrizeCount: number
  prizes: PrizeItem[]
  remainder: number
}

export async function calculate(
  tournamentId: string,
  prizeCount?: number,
): Promise<PrizeCalculationResult> {
  const params = prizeCount ? `?prizeCount=${prizeCount}` : ''
  const response = await apiClient.get<PrizeCalculationResult>(
    `/tournaments/${tournamentId}/prizes/calculate${params}`,
  )
  return response.data
}

export async function confirm(
  tournamentId: string,
  prizes: { position: number; amount: number }[],
): Promise<void> {
  await apiClient.post(`/tournaments/${tournamentId}/prizes/confirm`, {
    prizes,
  })
}

export interface SavedPrize {
  id: string
  position: number
  amount: number
  percentage: number
  entryId: string | null
  paid: boolean
  paidAt: string | null
  playerName: string | null
}

export async function getSaved(tournamentId: string): Promise<SavedPrize[]> {
  const response = await apiClient.get<SavedPrize[]>(
    `/tournaments/${tournamentId}/prizes`,
  )
  return response.data
}

/** Desfaz a confirmação da premiação (SPEC-20261103-1927): para mudar os valores do torneio com a premiação confirmada */
export async function unconfirm(tournamentId: string): Promise<void> {
  await apiClient.post(`/tournaments/${tournamentId}/prizes/unconfirm`)
}
