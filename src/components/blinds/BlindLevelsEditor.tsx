import { Coffee, Lock, Plus, Trash2 } from 'lucide-react'
import type { TournamentBlindLevel } from '../../api/tournamentBlinds.api'
import { NumberInput } from '../ui/NumberInput'
import { cn } from '../../utils/cn'
import { formatChips, levelStartText } from '../../utils/timerDisplay'
import type { LevelStart } from '../../utils/timerDisplay'

interface BlindLevelsEditorProps {
  draft: TournamentBlindLevel[]
  onUpdate: (index: number, patch: Partial<TournamentBlindLevel>) => void
  onRemove: (index: number) => void
  /** Só na variante compacta: inserir um intervalo logo depois do nível (SPEC-20261202-1956) */
  onInsertBreakAfter?: (index: number) => void
  /**
   * Menor número de nível editável: os anteriores (já jogados) aparecem só de leitura, sem campos nem remover. Padrão:
   * todos editáveis (a aba Blinds do painel)
   */
  editableFrom?: number
  /**
   * `table`: a tabela de edição da aba Blinds do painel (igual à de sempre, com rolagem lateral no celular);
   * `compact`: linhas para o celular em pé (tela Blinds do terminal, 375–390 px) — nível, small/big/ante/duração,
   * intervalo com descrição, o nível atual destacado e o horário de início de cada um
   */
  variant?: 'table' | 'compact'
  /** Compacta: nível atual (do relógio), destacado */
  currentLevel?: number
  /** Compacta: início previsto de cada nível (a mesma conta da coluna Início da aba) */
  starts?: Map<number, LevelStart>
  timerSynced?: boolean
}

const TABLE_INPUT =
  'w-full rounded border border-border-input bg-bg-input px-2 py-1 text-sm text-text-primary tabular-nums focus:outline-none focus:ring-1 focus:ring-border-focus'

// 16 px de fonte: o iPhone não dá zoom ao focar; 40 px de altura para o dedo
const COMPACT_INPUT =
  'w-full min-h-[40px] rounded-lg border border-border-input bg-bg-input px-2 text-base text-text-primary tabular-nums focus:outline-none focus:ring-1 focus:ring-border-focus'
const COMPACT_LABEL = 'flex min-w-0 flex-col gap-0.5 text-[11px] font-medium text-text-secondary'
const ICON_BUTTON =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:text-text-muted'

/**
 * Edição dos níveis de blinds de um torneio, compartilhada pela aba Blinds do painel e pela tela Blinds do terminal
 * (SPEC-20261202-1956). Só desenha: o rascunho e as operações vêm do `useBlindLevelsDraft`.
 */
export function BlindLevelsEditor({
  draft,
  onUpdate,
  onRemove,
  onInsertBreakAfter,
  editableFrom = 1,
  variant = 'table',
  currentLevel,
  starts,
  timerSynced = true,
}: BlindLevelsEditorProps) {
  const isEditable = (level: TournamentBlindLevel) => level.levelNumber >= Math.max(1, editableFrom)
  // Ao menos um nível fica: o último editável não se remove
  const canRemove = draft.length > 1

  if (variant === 'compact') {
    return (
      <ul className="flex flex-col gap-1.5" data-blinds-editor="compact">
        {draft.map((level, index) => {
          const n = level.levelNumber
          const isCurrent = n === currentLevel
          const label = level.isBreak ? 'intervalo' : `nível ${n}`
          const startText = starts ? levelStartText(starts.get(n), timerSynced) : null
          if (!isEditable(level)) {
            // Já jogado: só de leitura (operacional — o que passou não se mexe)
            return (
              <li
                key={index}
                className="flex items-center gap-2 rounded-xl border border-border-default bg-bg-zebra px-2.5 py-2 text-sm text-text-secondary"
                data-blinds-row={n}
                data-blinds-readonly
              >
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="font-medium">{level.isBreak ? 'Intervalo' : `Nível ${n}`}</span>
                <span className="ml-auto whitespace-nowrap tabular-nums">
                  {level.isBreak
                    ? level.breakDescription || 'Intervalo'
                    : `${formatChips(level.smallBlind)} / ${formatChips(level.bigBlind)}${level.ante > 0 ? ` · ante ${formatChips(level.ante)}` : ''}`}
                  {` · ${level.durationMinutes} min`}
                </span>
              </li>
            )
          }
          return (
            <li
              key={index}
              className={cn(
                'rounded-xl border px-2.5 py-2',
                isCurrent ? 'border-accent-blue bg-accent-blue-soft' : 'border-border-default bg-bg-secondary',
              )}
              data-blinds-row={n}
              data-blinds-editable
              data-blinds-current={isCurrent || undefined}
            >
              <div className="flex items-center gap-1.5">
                {level.isBreak && <Coffee className="h-4 w-4 shrink-0 text-accent-gold-deep" aria-hidden="true" />}
                <span className="font-semibold text-text-primary">{level.isBreak ? 'Intervalo' : `Nível ${n}`}</span>
                {isCurrent && <span className="text-xs text-accent-blue">(atual)</span>}
                <span className="ml-auto flex items-center gap-1">
                  {startText !== null && (
                    <span className="mr-1 text-xs tabular-nums text-text-secondary" data-level-start={n}>
                      {startText}
                    </span>
                  )}
                  {onInsertBreakAfter && !level.isBreak && (
                    <button
                      type="button"
                      onClick={() => onInsertBreakAfter(index)}
                      className={cn(ICON_BUTTON, 'text-accent-gold-deep hover:bg-bg-tertiary')}
                      aria-label={`Inserir intervalo depois do nível ${n}`}
                      title="Inserir intervalo depois"
                      data-blinds-insert-break={n}
                    >
                      <span className="relative inline-flex">
                        <Coffee className="h-4 w-4" aria-hidden="true" />
                        <Plus className="absolute -right-2 -top-1.5 h-3 w-3" aria-hidden="true" />
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemove(index)}
                    disabled={!canRemove}
                    className={cn(ICON_BUTTON, 'text-accent-red hover:bg-accent-red-soft hover:text-accent-red-deep')}
                    aria-label={`Remover ${label}`}
                    title="Remover"
                    data-blinds-remove={n}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </span>
              </div>
              {level.isBreak ? (
                <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_5rem] gap-1.5">
                  <label className={COMPACT_LABEL}>
                    Descrição
                    <input
                      type="text"
                      value={level.breakDescription ?? ''}
                      onChange={(e) => onUpdate(index, { breakDescription: e.target.value })}
                      placeholder="Intervalo"
                      className={cn(COMPACT_INPUT, 'tabular-nums')}
                      data-blinds-field="breakDescription"
                    />
                  </label>
                  <label className={COMPACT_LABEL}>
                    Min
                    <NumberInput
                      value={level.durationMinutes}
                      min={1}
                      integer
                      inputMode="numeric"
                      onValueChange={(v) => onUpdate(index, { durationMinutes: v })}
                      className={COMPACT_INPUT}
                      data-blinds-field="durationMinutes"
                    />
                  </label>
                </div>
              ) : (
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  <label className={COMPACT_LABEL}>
                    Small
                    <NumberInput
                      value={level.smallBlind}
                      min={0}
                      integer
                      inputMode="numeric"
                      onValueChange={(v) => onUpdate(index, { smallBlind: v })}
                      className={COMPACT_INPUT}
                      data-blinds-field="smallBlind"
                    />
                  </label>
                  <label className={COMPACT_LABEL}>
                    Big
                    <NumberInput
                      value={level.bigBlind}
                      min={0}
                      integer
                      inputMode="numeric"
                      onValueChange={(v) => onUpdate(index, { bigBlind: v })}
                      className={COMPACT_INPUT}
                      data-blinds-field="bigBlind"
                    />
                  </label>
                  <label className={COMPACT_LABEL}>
                    Ante
                    <NumberInput
                      value={level.ante}
                      min={0}
                      integer
                      inputMode="numeric"
                      onValueChange={(v) => onUpdate(index, { ante: v })}
                      className={COMPACT_INPUT}
                      data-blinds-field="ante"
                    />
                  </label>
                  <label className={COMPACT_LABEL}>
                    Min
                    <NumberInput
                      value={level.durationMinutes}
                      min={1}
                      integer
                      inputMode="numeric"
                      onValueChange={(v) => onUpdate(index, { durationMinutes: v })}
                      className={COMPACT_INPUT}
                      data-blinds-field="durationMinutes"
                    />
                  </label>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    )
  }

  // Tabela da aba Blinds do painel — layout igual ao BlindStructureFormPage
  return (
    <div className="overflow-x-auto" data-blinds-editor="table">
      <table className="w-full min-w-[36rem] text-sm">
        <thead>
          <tr className="border-b border-border-default text-left text-text-secondary">
            <th className="px-2 py-2 w-16">Nível</th>
            <th className="px-2 py-2">Small Blind</th>
            <th className="px-2 py-2">Big Blind</th>
            <th className="px-2 py-2">Ante</th>
            <th className="px-2 py-2 w-24">Duração (min)</th>
            <th className="px-2 py-2 w-24">Intervalo?</th>
            <th className="px-2 py-2 w-12"></th>
          </tr>
        </thead>
        <tbody>
          {draft.map((level, index) => {
            const editable = isEditable(level)
            return (
              <tr
                key={index}
                className={`border-b border-border-default ${level.isBreak ? 'bg-accent-blue/5' : ''}`}
                data-blinds-row={level.levelNumber}
              >
                <td className="px-2 py-1.5">
                  <span className="text-text-secondary font-mono text-xs tabular-nums">{level.levelNumber}</span>
                </td>
                <td className="px-2 py-1.5">
                  {level.isBreak ? (
                    editable ? (
                      <input
                        type="text"
                        value={level.breakDescription ?? ''}
                        onChange={(e) => onUpdate(index, { breakDescription: e.target.value })}
                        placeholder="Intervalo"
                        className={TABLE_INPUT}
                        data-blinds-field="breakDescription"
                      />
                    ) : (
                      <span className="text-text-secondary">{level.breakDescription || 'Intervalo'}</span>
                    )
                  ) : editable ? (
                    <NumberInput
                      value={level.smallBlind}
                      min={0}
                      integer
                      onValueChange={(v) => onUpdate(index, { smallBlind: v })}
                      className={TABLE_INPUT}
                      data-blinds-field="smallBlind"
                    />
                  ) : (
                    <span className="text-text-secondary tabular-nums">{formatChips(level.smallBlind)}</span>
                  )}
                </td>
                <td className="px-2 py-1.5">
                  {level.isBreak ? (
                    <span className="text-text-muted text-xs">-</span>
                  ) : editable ? (
                    <NumberInput
                      value={level.bigBlind}
                      min={0}
                      integer
                      onValueChange={(v) => onUpdate(index, { bigBlind: v })}
                      className={TABLE_INPUT}
                      data-blinds-field="bigBlind"
                    />
                  ) : (
                    <span className="text-text-secondary tabular-nums">{formatChips(level.bigBlind)}</span>
                  )}
                </td>
                <td className="px-2 py-1.5">
                  {level.isBreak ? (
                    <span className="text-text-muted text-xs">-</span>
                  ) : editable ? (
                    <NumberInput
                      value={level.ante}
                      min={0}
                      integer
                      onValueChange={(v) => onUpdate(index, { ante: v })}
                      className={TABLE_INPUT}
                      data-blinds-field="ante"
                    />
                  ) : (
                    <span className="text-text-secondary tabular-nums">{formatChips(level.ante)}</span>
                  )}
                </td>
                <td className="px-2 py-1.5">
                  {editable ? (
                    <NumberInput
                      value={level.durationMinutes}
                      min={0}
                      integer
                      onValueChange={(v) => onUpdate(index, { durationMinutes: v })}
                      className={TABLE_INPUT}
                      data-blinds-field="durationMinutes"
                    />
                  ) : (
                    <span className="text-text-secondary tabular-nums">{level.durationMinutes}</span>
                  )}
                </td>
                <td className="px-2 py-1.5 text-center">
                  {level.isBreak ? (
                    <Coffee className="h-4 w-4 text-accent-blue mx-auto" />
                  ) : (
                    <span className="text-text-muted text-xs">-</span>
                  )}
                </td>
                <td className="px-2 py-1.5">
                  {editable && (
                    <button
                      type="button"
                      onClick={() => onRemove(index)}
                      className="p-1 rounded text-accent-red hover:text-accent-red-deep hover:bg-accent-red-soft transition-colors"
                      title="Remover"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
