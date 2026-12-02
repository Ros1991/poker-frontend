import { useState } from 'react'
import type { TournamentBlindLevel } from '../../api/tournamentBlinds.api'

/** Renumera 1..N na ordem da lista (os níveis vêm pela posição, intervalos incluídos — o mesmo `currentLevel` do relógio) */
export function renumberLevels(levels: TournamentBlindLevel[]): TournamentBlindLevel[] {
  return levels.map((l, i) => ({ ...l, levelNumber: i + 1 }))
}

/** Nível novo a partir do último que não é intervalo: o big vira o small, o big dobra, ante e duração iguais */
export function newLevelAfter(levels: TournamentBlindLevel[]): TournamentBlindLevel {
  const lastNonBreak = [...levels].reverse().find((l) => !l.isBreak)
  return {
    levelNumber: levels.length + 1,
    smallBlind: lastNonBreak ? lastNonBreak.bigBlind : 100,
    bigBlind: lastNonBreak ? lastNonBreak.bigBlind * 2 : 200,
    ante: lastNonBreak ? lastNonBreak.ante : 0,
    bigBlindAnte: 0,
    durationMinutes: lastNonBreak ? lastNonBreak.durationMinutes : 20,
    isBreak: false,
    breakDescription: null,
  }
}

/** Intervalo novo: blinds zerados, 10 minutos, descrição "Intervalo" */
export function newBreak(): TournamentBlindLevel {
  return {
    levelNumber: 0,
    smallBlind: 0,
    bigBlind: 0,
    ante: 0,
    bigBlindAnte: 0,
    durationMinutes: 10,
    isBreak: true,
    breakDescription: 'Intervalo',
  }
}

export interface UseBlindLevelsDraftOptions {
  /**
   * Menor número de nível que pode ser editado (SPEC-20261202-1956): na tela Blinds do terminal é o nível atual — os já
   * jogados ficam só de leitura e fora de qualquer mudança (eles vêm antes na lista, então inserir, acrescentar e remover
   * depois deles não os renumera). Padrão 1 = todos (a aba Blinds do painel).
   */
  editableFrom?: number
}

/**
 * Rascunho dos níveis de blinds de um torneio, compartilhado pela aba Blinds do painel e pela tela Blinds do terminal do
 * dealer (SPEC-20261202-1956; antes vivia dentro da `BlindsTab`): cópia dos níveis salvos ao entrar em edição,
 * renumeração a cada mudança, big blind = 2× small ao editar o small, intervalo com blinds zerados e descrição,
 * acrescentar nível/intervalo no fim, inserir intervalo depois de um nível e remover (nunca o último que sobrou).
 */
export function useBlindLevelsDraft({ editableFrom = 1 }: UseBlindLevelsDraftOptions = {}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<TournamentBlindLevel[]>([])
  const firstEditable = Math.max(1, editableFrom)

  const isEditable = (level: TournamentBlindLevel) => level.levelNumber >= firstEditable
  const editableAt = (levels: TournamentBlindLevel[], index: number) =>
    index >= 0 && index < levels.length && isEditable(levels[index])

  function start(levels: TournamentBlindLevel[]) {
    setDraft(levels.map((l) => ({ ...l })))
    setEditing(true)
  }

  function cancel() {
    setEditing(false)
    setDraft([])
  }

  function update(index: number, patch: Partial<TournamentBlindLevel>) {
    setDraft((prev) => {
      if (!editableAt(prev, index)) return prev
      return prev.map((l, i) => {
        if (i !== index) return l
        const updated = { ...l, ...patch }
        // Ao mudar o small blind, o big vira o dobro (quem quer outro big edita o big DEPOIS do small)
        if ('smallBlind' in patch && typeof patch.smallBlind === 'number') {
          updated.bigBlind = patch.smallBlind * 2
        }
        return updated
      })
    })
  }

  function addLevel() {
    setDraft((prev) => renumberLevels([...prev, newLevelAfter(prev)]))
  }

  function addBreak() {
    setDraft((prev) => renumberLevels([...prev, newBreak()]))
  }

  function insertBreakAfter(index: number) {
    setDraft((prev) => {
      if (!editableAt(prev, index)) return prev
      return renumberLevels([...prev.slice(0, index + 1), newBreak(), ...prev.slice(index + 1)])
    })
  }

  function remove(index: number) {
    setDraft((prev) => {
      // Ao menos um nível fica (o servidor recusa a lista vazia)
      if (!editableAt(prev, index) || prev.length <= 1) return prev
      return renumberLevels(prev.filter((_, i) => i !== index))
    })
  }

  return {
    draft,
    editing,
    /** Menor número de nível editável */
    editableFrom: firstEditable,
    isEditable,
    start,
    cancel,
    update,
    addLevel,
    addBreak,
    insertBreakAfter,
    remove,
  }
}

export type BlindLevelsDraft = ReturnType<typeof useBlindLevelsDraft>
