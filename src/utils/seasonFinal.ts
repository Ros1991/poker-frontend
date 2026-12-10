// Final da temporada (SPEC-20261210-1358) — as mesmas regras do backend (SeasonFinalRules), num lugar só da tela.
//  - Um torneio do clube pode ser o final da temporada de um ranking: ao marcar, a caixinha do ranking (acumulado) vira
//    premiação dele (`rankingPrizeTaken`), somada às inscrições e menos as despesas e os bounties.
//  - Quem joga: todos do clube ou só o Top N do ranking — quem está fora pede confirmação (409 `outside_top_n`).
//  - Finalizar o final encerra a temporada do ranking; desfazer a finalização reabre.

//  - Satélite do final (SPEC-20261210-1359): um torneio comum marcado como satélite manda uma parte do que arrecadou (percentual
//    do pool líquido, arredondado a R$ 10, ou valor fixo) para a premiação do final quando é finalizado. O valor é um custo
//    automático do satélite ("Aporte para o final <nome>") e soma em `extraPrizeMoney` do final (linha "satélites" da composição).

import type { PrizeComposition, SatelliteContribMode, TournamentKind } from '../types/tournament.types'

interface KindLike {
  kind?: string | null
}

export function isSeasonFinal(t: KindLike | null | undefined): boolean {
  return t?.kind === 'SeasonFinal'
}

export function isSatellite(t: KindLike | null | undefined): boolean {
  return t?.kind === 'Satellite'
}

/** Selo curto do tipo (painel, lista, telão) */
export const KIND_BADGES: Record<TournamentKind, string> = {
  Regular: 'Torneio comum',
  SeasonFinal: 'Final da temporada',
  Satellite: 'Satélite do final',
}

export const SEASON_FINAL_BADGE = KIND_BADGES.SeasonFinal
export const SATELLITE_BADGE = KIND_BADGES.Satellite

/** "Satélite do final <nome>" (sem o nome quando o final não veio — excluído) */
export function satelliteBadge(finalName: string | null | undefined): string {
  return finalName ? `${SATELLITE_BADGE} ${finalName}` : SATELLITE_BADGE
}

/** "10% do pool líquido (arredondado a R$ 10)" ou "R$ 200,00 fixos" */
export function satelliteContribText(mode: SatelliteContribMode | string | null | undefined, value: number | null | undefined): string {
  if (value == null) return ''
  if (mode === 'Fixed') return `${formatMoney(value)} fixos`
  const pct = Number.isInteger(value) ? String(value) : String(value).replace('.', ',')
  return `${pct}% do pool líquido (arredondado a R$ 10)`
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/**
 * "caixinha R$ 300,00 + satélites R$ 120,00" (D8): a linha discreta embaixo da premiação no telão, no telão do celular e na
 * área do jogador. Satélites só quando houver aporte; sem caixinha nem satélites, null (não há o que explicar).
 */
export function compositionLine(rankingPrize: number | null | undefined, satellites: number | null | undefined): string | null {
  const parts: string[] = []
  if (rankingPrize != null) parts.push(`caixinha ${formatMoney(rankingPrize)}`)
  if ((satellites ?? 0) > 0) parts.push(`satélites ${formatMoney(satellites ?? 0)}`)
  return parts.length > 0 ? parts.join(' + ') : null
}

/** Uma linha da composição da premiação (Financeiro e painel) */
export interface CompositionRow {
  key: keyof PrizeComposition
  label: string
  /** 'add' entra somando, 'subtract' saindo */
  sign: 'add' | 'subtract'
  amount: number
  /** Mostrar mesmo zerada (caixinha e inscrições sempre; satélites e bounties só quando > 0) */
  always: boolean
}

export function compositionRows(c: PrizeComposition): CompositionRow[] {
  return [
    { key: 'rankingPrize', label: 'Caixinha do ranking', sign: 'add', amount: c.rankingPrize, always: true },
    { key: 'entries', label: 'Inscrições (buy-ins, rebuys e add-ons)', sign: 'add', amount: c.entries, always: true },
    { key: 'satellites', label: 'Aportes de satélites', sign: 'add', amount: c.satellites, always: false },
    { key: 'costs', label: 'Despesas (custos do torneio)', sign: 'subtract', amount: c.costs, always: true },
    { key: 'bounties', label: 'Bounties (à parte)', sign: 'subtract', amount: c.bounties, always: false },
  ].filter((row) => row.always || row.amount > 0) as CompositionRow[]
}

/** 409 `outside_top_n` do servidor (inscrição no final de quem está fora do Top N), esperando o "Sim, inscrever" */
export interface OutsideTopNError {
  message: string
  topN: number
  players: string[]
}

export function outsideTopNError(err: unknown): OutsideTopNError | null {
  const res = (
    err as { response?: { status?: number; data?: { code?: string; message?: string; topN?: number; players?: string[] } } }
  )?.response
  if (res?.status !== 409 || res.data?.code !== 'outside_top_n') return null
  return {
    message: res.data.message || 'Fora do Top N do ranking.',
    topN: res.data.topN ?? 0,
    players: Array.isArray(res.data.players) ? res.data.players : [],
  }
}

/** Pergunta do diálogo: "<mensagem do servidor> Inscrever mesmo assim?" */
export function outsideTopNQuestion(ask: OutsideTopNError): string {
  return `${ask.message} Inscrever mesmo assim?`
}

export const OUTSIDE_TOP_N_TITLE = 'Fora do Top N do ranking'
