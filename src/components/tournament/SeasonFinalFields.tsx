import { Coins, Plus, Trash2, Trophy } from 'lucide-react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { NumberInput } from '../ui/NumberInput'
import { cn } from '../../utils/cn'
import { DEFAULT_BONUS_CHIPS, formatMoney } from '../../utils/seasonFinal'
import type { BonusChipsRow, FinalEligibility } from '../../types/tournament.types'
import type { Ranking } from '../../types/ranking.types'

interface SeasonFinalFieldsProps {
  /** Prefixo dos ids */
  idPrefix: string
  enabled: boolean
  onEnabledChange: (enabled: boolean) => void
  eligibility: FinalEligibility
  onEligibilityChange: (value: FinalEligibility) => void
  /** Texto do campo Top N */
  topN: string
  onTopNChange: (value: string) => void
  countsForRanking: boolean
  onCountsForRankingChange: (value: boolean) => void
  /** O ranking escolhido no formulário (o final precisa de um); null = "Nenhum" */
  ranking: Ranking | null
  topNError?: string | null
  /**
   * Edição: o torneio já é o final e a caixinha já veio (`rankingPrizeTaken`); desmarcar devolve. Finalizado não chega aqui
   * (finalizado não se edita)
   */
  takenAmount?: number | null
  /** Caixinha travada (premiação confirmada, SPEC-20261103-1927): marcar/desmarcar mexe no líquido */
  lockedReason?: string | null
  /**
   * Bônus de fichas por posição no ranking (SPEC-20261210-1400, D4): ligado/desligado e a tabela por posição, como a tabela
   * de pontos do ranking. Quem está na classificação do ranking começa o final com stack inicial + bônus da posição dele.
   */
  bonusEnabled: boolean
  onBonusEnabledChange: (enabled: boolean) => void
  bonusRows: readonly BonusChipsRow[]
  onBonusRowsChange: (rows: BonusChipsRow[]) => void
  bonusError?: string | null
  /** Fichas iniciais do torneio (texto da prévia "stack inicial + bônus") */
  startingStack?: number
}

/**
 * Cartão "Final da temporada" (SPEC-20261210-1358) do formulário do torneio — só com o recurso Rankings do plano (D10):
 * ligar/desligar, o ranking (vem do seletor Ranking acima), quem joga (todos ou o Top N, com confirmação para quem está
 * fora — D3) e se o final conta pontos no ranking (D5: não, por padrão). Ao marcar, a caixinha do ranking (acumulado) vira
 * premiação do torneio na hora (D7); desmarcar devolve.
 */
export function SeasonFinalFields({
  idPrefix,
  enabled,
  onEnabledChange,
  eligibility,
  onEligibilityChange,
  topN,
  onTopNChange,
  countsForRanking,
  onCountsForRankingChange,
  ranking,
  topNError,
  takenAmount,
  lockedReason,
  bonusEnabled,
  onBonusEnabledChange,
  bonusRows,
  onBonusRowsChange,
  bonusError,
  startingStack,
}: SeasonFinalFieldsProps) {
  const locked = !!lockedReason
  const closed = !!ranking?.closedAt
  const otherFinal = !!ranking?.seasonFinal && takenAmount == null
  const accumulated = ranking?.accumulatedPrize ?? 0

  function addBonusRow() {
    const nextPos = bonusRows.length > 0 ? Math.max(...bonusRows.map((r) => r.position)) + 1 : 1
    const last = bonusRows.length > 0 ? bonusRows[bonusRows.length - 1].chips : 2000
    onBonusRowsChange([...bonusRows, { position: nextPos, chips: Math.max(0, last - 1000) }])
  }
  function updateBonusRow(index: number, field: keyof BonusChipsRow, value: number) {
    onBonusRowsChange(bonusRows.map((row, i) => (i === index ? { ...row, [field]: value } : row)))
  }
  function removeBonusRow(index: number) {
    onBonusRowsChange(bonusRows.filter((_, i) => i !== index))
  }
  return (
    <section aria-labelledby={`${idPrefix}-final-titulo`} data-season-final-fields>
      <h2 id={`${idPrefix}-final-titulo`} className="mb-1 text-sm font-semibold uppercase tracking-wider text-text-secondary">
        Final da temporada
      </h2>
      <p className="mb-2 text-xs text-text-secondary">
        O torneio que fecha a temporada de um ranking: a caixinha do ranking vira a premiação dele, junto das inscrições do
        próprio final e menos as despesas.
      </p>
      <label className={cn('flex min-h-[44px] items-center gap-2', locked ? 'cursor-not-allowed opacity-70' : 'cursor-pointer')}>
        <input
          id={`${idPrefix}-final-ligado`}
          type="checkbox"
          checked={enabled}
          disabled={locked}
          onChange={(e) => onEnabledChange(e.target.checked)}
          className="h-5 w-5 rounded border-border-input bg-bg-input text-accent-blue focus:ring-accent-blue"
          data-season-final-toggle
        />
        <Trophy className="h-4 w-4 shrink-0 text-accent-gold-deep" aria-hidden />
        <span className="text-sm text-text-primary">Este torneio é o final da temporada</span>
      </label>
      {locked && <p className="text-xs text-text-secondary">{lockedReason}</p>}

      {enabled && (
        <div className="mt-3 flex flex-col gap-3" data-season-final-details>
          {/* O ranking vem do seletor acima: aqui só o aviso do que acontece com a caixinha */}
          {!ranking ? (
            <p className="rounded-lg bg-accent-yellow-soft p-2.5 text-sm text-text-primary" data-season-final-needs-ranking>
              Escolha o ranking da temporada no campo Ranking, acima. O final precisa de um ranking.
            </p>
          ) : closed ? (
            <p className="rounded-lg bg-accent-red-soft p-2.5 text-sm text-accent-red-deep" data-season-final-closed>
              A temporada do ranking {ranking.name} já foi encerrada. Escolha outro ranking.
            </p>
          ) : otherFinal ? (
            <p className="rounded-lg bg-accent-red-soft p-2.5 text-sm text-accent-red-deep" data-season-final-other>
              O ranking {ranking.name} já tem um final: {ranking.seasonFinal!.name}. Um ranking tem um final só.
            </p>
          ) : takenAmount != null ? (
            <p className="rounded-lg bg-accent-green-soft p-2.5 text-sm text-accent-green-deep tabular-nums" data-season-final-taken>
              A caixinha do ranking {ranking.name} já está neste final: {formatMoney(takenAmount)}. Desmarcar devolve ao
              ranking.
            </p>
          ) : (
            <p className="rounded-lg bg-accent-green-soft p-2.5 text-sm text-accent-green-deep tabular-nums" data-season-final-preview>
              Ao salvar, a caixinha do ranking {ranking.name} ({formatMoney(accumulated)}) vai para a premiação deste
              torneio e o ranking fica em R$ 0,00. O final não acumula para a própria caixinha.
            </p>
          )}

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-text-secondary">Quem joga o final</legend>
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Quem joga o final">
              {(
                [
                  ['Everyone', 'Todos do clube', 'Qualquer jogador do home game pode ser inscrito.'],
                  ['TopN', 'Só o Top N do ranking', 'Inscrever quem está fora da classificação pede confirmação.'],
                ] as const
              ).map(([value, title, hint]) => {
                const selected = eligibility === value
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-final-eligibility={value}
                    onClick={() => onEligibilityChange(value)}
                    className={cn(
                      'flex min-h-[44px] w-full min-w-0 items-start gap-3 rounded-lg border-2 px-3 py-3 text-left transition-colors',
                      selected ? 'border-accent-blue bg-accent-blue-soft' : 'border-border-input bg-bg-input hover:bg-bg-tertiary',
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2',
                        selected ? 'border-accent-blue' : 'border-border-input bg-bg-card',
                      )}
                    >
                      {selected && <span className="h-2.5 w-2.5 rounded-full bg-accent-blue" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-sm font-semibold text-text-primary">{title}</span>
                      <span className="text-xs text-text-secondary">{hint}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            {eligibility === 'TopN' && (
              <Input
                id={`${idPrefix}-final-top-n`}
                label="Quantos classificados (Top N)"
                type="number"
                min={1}
                max={999}
                step={1}
                inputMode="numeric"
                value={topN}
                onChange={(e) => onTopNChange(e.target.value)}
                error={topNError ?? undefined}
                placeholder="Ex.: 9"
                helperText="A classificação de agora do ranking decide quem está dentro; quem está fora pode entrar com a sua confirmação."
                className="sm:max-w-xs"
              />
            )}
          </fieldset>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2">
            <input
              id={`${idPrefix}-final-pontos`}
              type="checkbox"
              checked={countsForRanking}
              onChange={(e) => onCountsForRankingChange(e.target.checked)}
              className="h-5 w-5 rounded border-border-input bg-bg-input text-accent-blue focus:ring-accent-blue"
              data-season-final-counts
            />
            <span className="text-sm text-text-primary">
              O final conta pontos no ranking
              <span className="block text-xs text-text-secondary">
                Por padrão não conta: a temporada já terminou e o final é o prêmio dela.
              </span>
            </span>
          </label>

          {/* Bônus de fichas por posição no ranking (SPEC-20261210-1400): tabela por posição, como a de pontos do ranking */}
          <fieldset className="flex flex-col gap-2" data-bonus-chips-fields>
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2">
              <input
                id={`${idPrefix}-final-bonus`}
                type="checkbox"
                checked={bonusEnabled}
                onChange={(e) => {
                  onBonusEnabledChange(e.target.checked)
                  if (e.target.checked && bonusRows.length === 0) onBonusRowsChange([...DEFAULT_BONUS_CHIPS])
                }}
                className="h-5 w-5 rounded border-border-input bg-bg-input text-accent-blue focus:ring-accent-blue"
                data-bonus-chips-toggle
              />
              <Coins className="h-4 w-4 shrink-0 text-accent-gold-deep" aria-hidden />
              <span className="text-sm text-text-primary">
                Bônus de fichas por posição no ranking
                <span className="block text-xs text-text-secondary">
                  Quem está na classificação do ranking começa o final com fichas a mais: stack inicial
                  {startingStack ? ` (${startingStack.toLocaleString('pt-BR')})` : ''} + o bônus da posição dele. Entra nas
                  fichas em jogo e na média do telão.
                </span>
              </span>
            </label>
            {bonusEnabled && (
              <div className="flex flex-col gap-2" data-bonus-chips-table>
                <div className="grid grid-cols-[1fr_1fr_44px] gap-2 px-1 text-xs font-medium text-text-secondary">
                  <span>Posição no ranking</span>
                  <span>Fichas a mais</span>
                  <span />
                </div>
                {bonusRows.map((row, index) => (
                  <div key={index} className="grid grid-cols-[1fr_1fr_44px] items-center gap-2" data-bonus-row={index}>
                    <NumberInput
                      min={1}
                      max={999}
                      integer
                      value={row.position}
                      onValueChange={(position) => updateBonusRow(index, 'position', position)}
                      aria-label={`Posição da linha ${index + 1}`}
                      className="min-h-[44px] rounded-lg border border-border-input bg-bg-input px-3 py-2 text-sm tabular-nums text-text-primary focus:border-border-focus focus:outline-none"
                      data-bonus-row-position
                    />
                    <NumberInput
                      min={0}
                      max={9_999_999}
                      integer
                      value={row.chips}
                      onValueChange={(chips) => updateBonusRow(index, 'chips', chips)}
                      aria-label={`Fichas a mais da linha ${index + 1}`}
                      className="min-h-[44px] rounded-lg border border-border-input bg-bg-input px-3 py-2 text-sm tabular-nums text-text-primary focus:border-border-focus focus:outline-none"
                      data-bonus-row-chips
                    />
                    <button
                      type="button"
                      onClick={() => removeBonusRow(index)}
                      aria-label={`Tirar a posição ${row.position}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-accent-red-soft hover:text-accent-red-deep"
                      data-bonus-row-remove
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <Button type="button" variant="secondary" size="sm" onClick={addBonusRow} className="w-fit" data-bonus-row-add>
                  <Plus className="h-4 w-4" />
                  Adicionar posição
                </Button>
                {bonusError ? (
                  <p className="text-xs text-accent-red-deep" data-bonus-chips-error>
                    {bonusError}
                  </p>
                ) : (
                  <p className="text-xs text-text-secondary">
                    Posições fora da tabela e jogadores fora da classificação não ganham bônus. O organizador pode ajustar o bônus
                    de cada um na Ficha do jogador.
                  </p>
                )}
              </div>
            )}
          </fieldset>
        </div>
      )}
    </section>
  )
}
