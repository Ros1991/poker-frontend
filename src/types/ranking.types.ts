export interface Ranking {
  id: string
  homeGameId: string
  name: string
  slug: string | null // endereço público: /r/{slug}
  description: string | null
  season: string | null
  isActive: boolean
  scoringMode: 'Formula' | 'Table'
  scoringFormula: string | null
  scoringTable: string | null // JSON: [{"position":1,"points":100},...]
  accumulatedPrize: number
  discardCount: number
  createdAt: string
  /** Temporada encerrada pelo final (SPEC-20261210-1358, D6); null = aberta */
  closedAt: string | null
  /**
   * Etapa finalizada depois do encerramento acumulou no ranking sem destino (revisão da 1358): o valor, para a página pedir
   * "reabra o final (desfazer a finalização) para trazê-los"; null com a temporada aberta ou sem acúmulo
   */
  accumulatedAfterClose: number | null
  /** O final da temporada deste ranking (não cancelado); null sem final */
  seasonFinal: RankingSeasonFinal | null
}

/** O final da temporada visto do ranking (SPEC-20261210-1358): nome, data, status e a caixinha que ele levou */
export interface RankingSeasonFinal {
  tournamentId: string
  name: string
  date: string
  status: string
  rankingPrizeTaken: number
  rankingPrizeTakenAt: string | null
  finalEligibility: 'Everyone' | 'TopN'
  finalTopN: number | null
  countsForRanking: boolean
}

export interface ScoringTableRow {
  position: number
  points: number
}

export interface RankingLeaderboardEntry {
  position: number
  person: {
    id: string
    fullName: string
    nickname: string | null
    photoUrl: string | null
    isActive: boolean
  }
  totalPoints: number
  tournamentsPlayed: number
  bestPosition: number
  discardedPoints: number
  averagePoints: number
}

export interface CreateRankingRequest {
  name: string
  description?: string
  scoringMode: 'Formula' | 'Table'
  scoringFormula?: string
  scoringTable?: string // JSON string
  accumulatedPrize?: number
  discardCount?: number
}
