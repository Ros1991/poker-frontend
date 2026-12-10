// Histórico do torneio no terminal (espelha HistoryItemResponse do backend)

export type HistoryKind =
  | 'BuyIn'
  | 'Rebuy'
  | 'Addon'
  | 'Payment'
  | 'Settlement'
  | 'PrizePayment'
  | 'Elimination'
  | 'Activity'

export type HistoryActivityType =
  | 'TablesDrawn'
  | 'PlayerMoved'
  | 'PlayersSwapped'
  | 'PlayerSeated'
  | 'TableBroken'
  | 'PlayerRemoved'
  /** Jogador novo cadastrado pelo torneio (painel ou terminal) — SPEC-20261023-1213 */
  | 'PlayerCreated'
  /** Foto do jogador posta/trocada pelo torneio — SPEC-20261023-1213 */
  | 'PlayerPhotoChanged'
  /** Mesa aberta pela inscrição (e quem mudou para ela) — SPEC-20261023-1214 */
  | 'TableOpened'
  /** Mesa sem ninguém sentado excluída pelo organizador (dealer dela liberado) — SPEC-20261027-2133 */
  | 'TableDeleted'
  /** Jogador usou um timebank (−1, com os segundos) — SPEC-20261029-1722; desfaz pelo histórico */
  | 'TimebankUsed'
  /** Dealer/organizador deu ou tirou um timebank (+1/−1) — SPEC-20261029-1722; desfaz pelo histórico */
  | 'TimebankAdjusted'
  /** Valores do torneio mudaram com gente inscrita e o devido foi recalculado — SPEC-20261103-1927 */
  | 'TournamentValuesChanged'
  /** Pedido "sou eu" aprovado: jogador vinculado à conta — SPEC-20261108-1632 */
  | 'PlayerLinked'
  /** Pedido "sou eu" recusado — SPEC-20261108-1632 */
  | 'PlayerLinkDeclined'
  /** Vínculo jogador ↔ conta desfeito — SPEC-20261108-1632 */
  | 'PlayerUnlinked'
  /** Níveis de blinds regravados pelo painel ou pelo terminal (sem desfazer) — SPEC-20261202-1956 */
  | 'BlindLevelsUpdated'
  /**
   * Etapa reaberta/cancelada depois de a caixinha ir para o final: a contribuição ao ranking ficou (o final já foi
   * finalizado ou o acumulado já não está ao alcance) — revisão da SPEC-20261210-1358
   */
  | 'RankingContributionKept'
  /**
   * Satélite reaberto depois de o aporte ir para o final: o aporte ficou no final (já finalizado ou com a premiação
   * confirmada) e a refinalização não envia de novo — revisão da SPEC-20261210-1359
   */
  | 'SatelliteTransferKept'
  /** Organizador ajustou o bônus de fichas de uma inscrição do final ("5.000 → 3.000") — SPEC-20261210-1400 */
  | 'BonusChipsAdjusted'
  /** Satélite finalizado com vagas: os N primeiros ganharam reserva aprovada no final — SPEC-20261210-1400 */
  | 'SatelliteSeatsAwarded'
  /** Vaga de satélite não usada: o valor virou prêmio do final — SPEC-20261210-1400 */
  | 'SatelliteSeatReleased'
  /** Satélite reaberto/cancelado antes de qualquer vaga usada: as reservas saíram do final — SPEC-20261210-1400 */
  | 'SatelliteSeatsRevoked'
  /**
   * Vagas de satélite não usadas entraram na premiação do final depois de a premiação ter sido confirmada: reconfirme —
   * revisão da SPEC-20261210-1400
   */
  | 'PrizesOutOfSync'

export interface HistoryItem {
  /** "{kind}:{refId}" — único na lista */
  id: string
  kind: HistoryKind
  activityType: HistoryActivityType | null
  /** Id da transação / eliminação / atividade */
  refId: string
  entryId: string | null
  playerName: string | null
  /** Texto pronto em pt-BR */
  description: string
  amount: number | null
  at: string
  /** "Dealer", nome do organizador ou null */
  by: string | null
  undone: boolean
  undoneAt: string | null
  undoneBy: string | null
  canUndo: boolean
  undoBlockedReason: string | null
  /**
   * Aviso para quem pode desfazer mesmo assim (SPEC-20261023-1217, L4): o organizador (token de usuário) desfaz rebuy,
   * add-on e inscrição com o torneio encerrado/cancelado ou prêmio pago; a confirmação mostra o aviso antes da pergunta.
   * Para o dealer vem sempre null (lá o item continua bloqueado, com `undoBlockedReason`).
   */
  undoWarning: string | null
  /** Só na eliminação: posição em que saiu (null fora dela) */
  position?: number | null
  /** Só na eliminação: quem eliminou (apelido, senão nome; null se não informado) */
  eliminatedByName?: string | null
  /** Só no timebank (SPEC-20261029-1722): −1 no uso, +1/−1 no ajuste */
  delta?: number | null
}
