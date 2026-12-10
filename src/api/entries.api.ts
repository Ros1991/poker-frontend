import apiClient from './client'
import type {
  TournamentEntry,
  CreateEntryRequest,
  EliminateRequest,
  AvailablePlayer,
  BulkCreateEntriesResult,
  AddonRequest,
  RebuyRequest,
  TimebankResult,
} from '../types/entry.types'

const base = (tournamentId: string) =>
  `/tournaments/${tournamentId}/Entries`

export async function getAll(
  tournamentId: string,
): Promise<TournamentEntry[]> {
  const response = await apiClient.get<TournamentEntry[]>(base(tournamentId))
  return response.data
}

export async function create(
  tournamentId: string,
  data: CreateEntryRequest,
): Promise<TournamentEntry> {
  const response = await apiClient.post<TournamentEntry>(
    base(tournamentId),
    data,
  )
  return response.data
}

/**
 * Inscrição em lote — a única rota do painel e do terminal (SPEC-20261023-1213, F13; liberada ao dealer).
 * Toda inscrição nasce Pendente: o pagamento é registrado depois, na tela de pagamentos (sem "buy-in pago").
 * O servidor já senta quem entrou (SPEC-20261023-1214): abre mesa e equilibra quando enche; `seating` diz onde
 * cada um sentou e quem mudou de lugar.
 * Final da temporada só para o Top N (SPEC-20261210-1358): algum do lote fora do Top N → 409 `outside_top_n` com os nomes
 * (ver `outsideTopNError`); repetir com `confirmOutsideTopN: true` inscreve todos.
 */
export async function bulkCreate(
  tournamentId: string,
  personIds: string[],
  options?: { confirmOutsideTopN?: boolean },
): Promise<BulkCreateEntriesResult> {
  const response = await apiClient.post<BulkCreateEntriesResult>(
    `${base(tournamentId)}/bulk`,
    { personIds, confirmOutsideTopN: options?.confirmOutsideTopN ?? false },
  )
  return response.data
}

/**
 * Rebuy. Fora do período (SPEC-20261105-1707: depois do "rebuy até o nível N" ou no intervalo de acerto) o servidor
 * responde 409 `outside_window` (ver `outsideWindowError`); repetir com `confirmOutsideWindow: true` lança mesmo assim.
 */
export async function rebuy(
  tournamentId: string,
  entryId: string,
  data?: RebuyRequest,
): Promise<TournamentEntry> {
  const response = await apiClient.post<TournamentEntry>(
    `${base(tournamentId)}/${entryId}/rebuy`,
    data ?? { quantity: 1 },
  )
  return response.data
}

/**
 * Add-on (SPEC-20261027-1311): `quantity` add-ons de uma vez (1 a 10), até o máximo do torneio (400 acima dele). No
 * intervalo de acerto, 409 `outside_window` sem `confirmOutsideWindow: true` (SPEC-20261105-1707).
 */
export async function addon(
  tournamentId: string,
  entryId: string,
  data?: AddonRequest,
): Promise<TournamentEntry> {
  const response = await apiClient.post<TournamentEntry>(
    `${base(tournamentId)}/${entryId}/addon`,
    data ?? { quantity: 1 },
  )
  return response.data
}

/**
 * Timebank (SPEC-20261029-1722): registra o uso (tira 1). `actionId` é gerado no celular para este uso: o "Tentar de novo"
 * manda o mesmo e o servidor não desconta duas vezes. A contagem do tempo é local (não espera esta resposta).
 */
export async function useTimebank(
  tournamentId: string,
  entryId: string,
  actionId: string,
): Promise<TimebankResult> {
  const response = await apiClient.post<TimebankResult>(`${base(tournamentId)}/${entryId}/timebank/use`, { actionId })
  return response.data
}

/** Timebank (SPEC-20261029-1722): dá (+1) ou tira (−1) um timebank do jogador; nunca abaixo de 0 */
export async function adjustTimebank(
  tournamentId: string,
  entryId: string,
  delta: 1 | -1,
): Promise<TimebankResult> {
  const response = await apiClient.post<TimebankResult>(`${base(tournamentId)}/${entryId}/timebank/adjust`, { delta })
  return response.data
}

/**
 * Bônus de fichas por posição no ranking (SPEC-20261210-1400): o organizador ajusta o bônus de uma inscrição do final (o valor
 * novo, 0 a 9.999.999). Só quem gerencia o home game (membro comum → 403 `management_required`); fica no histórico.
 */
export async function adjustBonusChips(
  tournamentId: string,
  entryId: string,
  bonusChips: number,
): Promise<TournamentEntry> {
  const response = await apiClient.put<TournamentEntry>(`${base(tournamentId)}/${entryId}/bonus-chips`, { bonusChips })
  return response.data
}

export async function eliminate(
  tournamentId: string,
  entryId: string,
  // O backend só lê eliminatedByEntryId (e notes); entryId vai na rota
  data?: Partial<EliminateRequest>,
): Promise<TournamentEntry> {
  const response = await apiClient.post<TournamentEntry>(
    `${base(tournamentId)}/${entryId}/eliminate`,
    data,
  )
  return response.data
}

export async function remove(
  tournamentId: string,
  entryId: string,
): Promise<void> {
  await apiClient.delete(`${base(tournamentId)}/${entryId}`)
}

// SPEC-20261023-1217 (L17): as funções que desfaziam "o último" rebuy/add-on (DELETE entries/{id}/rebuy|addon, sem
// confirmação nem rastro) saíram: tudo que se desfaz passa pelo histórico (history.api.ts), amarrado ao item exato.

export async function undoElimination(
  tournamentId: string,
  entryId: string,
): Promise<TournamentEntry> {
  const response = await apiClient.post<TournamentEntry>(
    `${base(tournamentId)}/${entryId}/undo-elimination`,
  )
  return response.data
}

/** Jogadores do home game que ainda não estão no torneio (só id, nome, apelido e foto; o dealer também usa) */
export async function getAvailablePlayers(
  tournamentId: string,
): Promise<AvailablePlayer[]> {
  const response = await apiClient.get<AvailablePlayer[]>(
    `${base(tournamentId)}/available-players`,
  )
  return response.data
}

