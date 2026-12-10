import { Satellite } from 'lucide-react'
import { Input } from '../ui/Input'
import { cn } from '../../utils/cn'
import { formatDay, formatMoney, satelliteContribText } from '../../utils/seasonFinal'
import type { SatelliteContribMode, SatelliteSeasonFinal } from '../../types/tournament.types'

interface SatelliteFieldsProps {
  /** Prefixo dos ids */
  idPrefix: string
  enabled: boolean
  onEnabledChange: (enabled: boolean) => void
  /** Os finais em aberto do home game (`GET …/season-finals`); undefined enquanto carrega */
  finals: SatelliteSeasonFinal[] | undefined
  finalId: string
  onFinalChange: (id: string) => void
  finalError?: string | null
  mode: SatelliteContribMode
  onModeChange: (mode: SatelliteContribMode) => void
  /** Texto do campo de valor (percentual ou reais) */
  value: string
  onValueChange: (value: string) => void
  valueError?: string | null
  /**
   * Vagas no final (SPEC-20261210-1400): texto do campo (vazio = sem vagas). Os N primeiros ganham a entrada paga no final —
   * cada vaga custa o buy-in do final e sai da premiação deste torneio; com vagas, o aporte em dinheiro é opcional.
   */
  seats: string
  onSeatsChange: (value: string) => void
  seatsError?: string | null
  /** Edição: o aporte previsto de agora (custo "Aporte para o final"), para o organizador ver o efeito do modo/valor */
  currentContribution?: number | null
  /** Aporte travado (premiação confirmada, SPEC-20261103-1927): marcar/desmarcar ou mudar o valor mexe no líquido */
  lockedReason?: string | null
  /** O torneio é o próprio final da temporada: um final não é satélite */
  disabledReason?: string | null
}

/**
 * Cartão "Satélite do final" (SPEC-20261210-1359) do formulário do torneio — só com o recurso Rankings do plano (D10) e para
 * quem gerencia o home game: ligar/desligar, o final que recebe (finais em aberto do home game), o modo (percentual do pool
 * líquido, arredondado a R$ 10 como o acumulado do ranking, ou valor fixo) e o valor. Ao finalizar o satélite, o valor do
 * custo "Aporte para o final <nome>" soma na premiação do final.
 */
export function SatelliteFields({
  idPrefix,
  enabled,
  onEnabledChange,
  finals,
  finalId,
  onFinalChange,
  finalError,
  mode,
  onModeChange,
  value,
  onValueChange,
  valueError,
  seats,
  onSeatsChange,
  seatsError,
  currentContribution,
  lockedReason,
  disabledReason,
}: SatelliteFieldsProps) {
  const locked = !!lockedReason || !!disabledReason
  const chosen = finals?.find((f) => f.tournamentId === finalId) ?? null
  const numeric = Number(String(value).replace(',', '.'))
  const contrib = Number.isFinite(numeric) && numeric > 0 ? satelliteContribText(mode, numeric) : null
  const seatsNumber = seats.trim() === '' ? 0 : Number(seats)
  const hasSeats = Number.isInteger(seatsNumber) && seatsNumber > 0
  const seatValue = chosen?.buyInAmount ?? 0
  const seatsText = hasSeats
    ? `${seatsNumber === 1 ? 'o 1º colocado ganha' : `os ${seatsNumber} primeiros ganham`} a vaga no final (${seatsNumber} × ${formatMoney(seatValue)} = ${formatMoney(seatsNumber * seatValue)}, pagos por este torneio)`
    : null
  return (
    <section aria-labelledby={`${idPrefix}-satelite-titulo`} data-satellite-fields>
      <h2 id={`${idPrefix}-satelite-titulo`} className="mb-1 text-sm font-semibold uppercase tracking-wider text-text-secondary">
        Satélite do final
      </h2>
      <p className="mb-2 text-xs text-text-secondary">
        Um torneio classificatório que manda uma parte do que arrecadou para a premiação do final da temporada quando termina:
        um percentual do pool líquido ou um valor fixo.
      </p>
      <label className={cn('flex min-h-[44px] items-center gap-2', locked ? 'cursor-not-allowed opacity-70' : 'cursor-pointer')}>
        <input
          id={`${idPrefix}-satelite-ligado`}
          type="checkbox"
          checked={enabled}
          disabled={locked}
          onChange={(e) => onEnabledChange(e.target.checked)}
          className="h-5 w-5 rounded border-border-input bg-bg-input text-accent-blue focus:ring-accent-blue"
          data-satellite-toggle
        />
        <Satellite className="h-4 w-4 shrink-0 text-accent-gold-deep" aria-hidden />
        <span className="text-sm text-text-primary">Este torneio é satélite do final da temporada</span>
      </label>
      {disabledReason ? (
        <p className="text-xs text-text-secondary" data-satellite-disabled>
          {disabledReason}
        </p>
      ) : lockedReason ? (
        <p className="text-xs text-text-secondary">{lockedReason}</p>
      ) : null}

      {enabled && !disabledReason && (
        <div className="mt-3 flex flex-col gap-3" data-satellite-details>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${idPrefix}-satelite-final`} className="text-sm font-medium text-text-secondary">
              Final que recebe o aporte
            </label>
            {finals && finals.length === 0 ? (
              <p className="rounded-lg bg-accent-yellow-soft p-2.5 text-sm text-text-primary" data-satellite-no-finals>
                Nenhum final da temporada em aberto neste home game. Marque um torneio como final antes (cartão Final da
                temporada).
              </p>
            ) : (
              <select
                id={`${idPrefix}-satelite-final`}
                value={finalId}
                disabled={!!lockedReason}
                onChange={(e) => onFinalChange(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-border-input bg-bg-input px-3 py-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50"
                data-satellite-final
              >
                <option value="">{finals ? 'Escolha o final' : 'Carregando…'}</option>
                {finals?.map((f) => (
                  <option key={f.tournamentId} value={f.tournamentId}>
                    {f.name} · {formatDay(f.date)}
                    {f.rankingName ? ` · ${f.rankingName}` : ''}
                  </option>
                ))}
              </select>
            )}
            {finalError && <p className="text-xs text-accent-red-deep">{finalError}</p>}
          </div>

          {/* Vagas no final (SPEC-20261210-1400): os N primeiros ganham a entrada paga */}
          <Input
            id={`${idPrefix}-satelite-vagas`}
            label="Vagas no final (os primeiros ganham a entrada paga)"
            type="number"
            min={0}
            max={999}
            step={1}
            inputMode="numeric"
            value={seats}
            disabled={!!lockedReason}
            onChange={(e) => onSeatsChange(e.target.value)}
            error={seatsError ?? undefined}
            placeholder="Ex.: 2 (em branco = sem vagas)"
            helperText={
              chosen
                ? `Cada vaga custa o buy-in do final (${formatMoney(seatValue)}) e sai da premiação deste torneio. Ao finalizar, os primeiros classificados ficam reservados no final com o buy-in pago.`
                : 'Cada vaga custa o buy-in do final e sai da premiação deste torneio. Ao finalizar, os primeiros classificados ficam reservados no final com o buy-in pago.'
            }
            className="sm:max-w-xs"
            data-satellite-seats
          />

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-text-secondary">
              {hasSeats ? 'Aporte em dinheiro, além das vagas (opcional)' : 'Quanto vai para o final'}
            </legend>
            <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Quanto vai para o final">
              {(
                [
                  ['Percent', 'Percentual do pool líquido', 'Sobre receita − staff − custos − bounties; arredonda a múltiplo de R$ 10.'],
                  ['Fixed', 'Valor fixo', 'Sempre o mesmo valor, independente de quantos jogarem.'],
                ] as const
              ).map(([v, title, hint]) => {
                const selected = mode === v
                return (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!!lockedReason}
                    data-satellite-mode={v}
                    onClick={() => onModeChange(v)}
                    className={cn(
                      'flex min-h-[44px] w-full min-w-0 items-start gap-3 rounded-lg border-2 px-3 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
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
            <Input
              id={`${idPrefix}-satelite-valor`}
              label={mode === 'Fixed' ? 'Valor fixo (R$)' : '% do pool líquido (arredonda p/ múltiplo de R$ 10)'}
              type="number"
              min={mode === 'Fixed' ? 0.01 : 0.01}
              max={mode === 'Fixed' ? undefined : 100}
              step="0.01"
              inputMode="decimal"
              value={value}
              disabled={!!lockedReason}
              onChange={(e) => onValueChange(e.target.value)}
              error={valueError ?? undefined}
              placeholder={mode === 'Fixed' ? 'Ex.: 200' : 'Ex.: 20'}
              className="sm:max-w-xs"
              data-satellite-value
            />
          </fieldset>

          {chosen && (contrib || seatsText) ? (
            <p className="rounded-lg bg-accent-green-soft p-2.5 text-sm text-accent-green-deep tabular-nums" data-satellite-preview>
              Ao finalizar este torneio,{' '}
              {contrib && seatsText
                ? `${contrib} vai para a premiação do final ${chosen.name} e ${seatsText}.`
                : contrib
                  ? `${contrib} vai para a premiação do final ${chosen.name}.`
                  : `${seatsText} ${chosen.name}.`}{' '}
              O valor aparece aqui como o custo "Aporte para o final" e sai da premiação deste torneio.
              {currentContribution != null && ` Aporte previsto hoje: ${formatMoney(currentContribution)}.`}
            </p>
          ) : (
            <p className="text-xs text-text-secondary" data-satellite-hint>
              Escolha o final e informe o que vai para ele: vagas, um aporte em dinheiro, ou os dois. O aporte é recalculado com
              as inscrições e os custos e só é enviado quando este torneio for finalizado.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
