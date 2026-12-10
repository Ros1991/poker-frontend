import { ArrowDownToLine, PiggyBank } from 'lucide-react'
import { Button } from '../ui/Button'
import { cn } from '../../utils/cn'
import { compositionRows, formatDay, formatMoney } from '../../utils/seasonFinal'
import type { Tournament } from '../../types/tournament.types'

interface PrizeCompositionCardProps {
  tournament: Tournament
  /** `panel`: bloco compacto no topo do painel; `financial`: seção da aba Financeiro, com o rodapé explicativo */
  variant: 'panel' | 'financial'
  /** Quem gerencia e o torneio ainda não terminou: o "Trazer para o final" aparece quando há acúmulo novo */
  canBring?: boolean
  onBring?: () => void
  bringing?: boolean
  className?: string
}

/**
 * "Composição da premiação" do final da temporada (SPEC-20261210-1358): caixinha do ranking + inscrições (+ satélites)
 * − despesas (− bounties) = total, lida de `tournament.prizeComposition`. Com acúmulo novo no ranking (etapa da temporada
 * finalizada depois de o final ser marcado), a linha "R$ X novos no acumulado" com o botão "Trazer para o final" (D7).
 * Só é desenhado no torneio com `kind === 'SeasonFinal'` (senão null).
 */
export function PrizeCompositionCard({ tournament, variant, canBring = false, onBring, bringing = false, className }: PrizeCompositionCardProps) {
  const c = tournament.prizeComposition
  if (!c) return null
  const pending = tournament.rankingPendingAccumulated ?? 0
  const rows = compositionRows(c)
  const panel = variant === 'panel'
  return (
    <section
      aria-labelledby={`composicao-${variant}-titulo`}
      className={cn('rounded-xl border border-accent-gold/40 bg-accent-gold-soft/40 p-4', className)}
      data-prize-composition={variant}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 id={`composicao-${variant}-titulo`} className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-text-secondary">
          <PiggyBank className="h-4 w-4 text-accent-gold-deep" aria-hidden />
          Composição da premiação
        </h3>
        {tournament.rankingName && (
          <span className="text-xs text-text-secondary">
            Final da temporada · {tournament.rankingName}
            {tournament.rankingPrizeTakenAt && ` · caixinha transferida em ${formatDay(tournament.rankingPrizeTakenAt)}`}
          </span>
        )}
      </div>
      <dl className={cn('flex flex-col', panel ? 'gap-0.5 text-sm' : 'gap-1 text-sm')}>
        {rows.map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-3 py-1" data-composition-row={row.key}>
            <dt className="text-text-primary">{row.label}</dt>
            <dd
              className={cn(
                'shrink-0 font-semibold tabular-nums',
                row.sign === 'subtract' ? 'text-accent-red-deep' : 'text-text-primary',
              )}
            >
              {row.sign === 'subtract' ? '− ' : '+ '}
              {formatMoney(row.amount)}
            </dd>
          </div>
        ))}
        <div className="mt-1 flex items-center justify-between gap-3 border-t border-accent-gold/40 pt-2" data-composition-row="total">
          <dt className="font-semibold text-text-primary">Premiação do final</dt>
          <dd
            className={cn(
              'shrink-0 text-lg font-bold tabular-nums',
              c.total < 0 ? 'text-accent-red-deep' : 'text-accent-green-deep',
            )}
            data-composition-total
          >
            {formatMoney(c.total)}
          </dd>
        </div>
      </dl>
      {pending > 0 && (
        <div
          className="mt-3 flex flex-col gap-2 rounded-lg border border-accent-yellow bg-accent-yellow-soft p-3 sm:flex-row sm:items-center sm:justify-between"
          data-composition-pending
        >
          <p className="text-sm text-text-primary tabular-nums">
            <span className="font-semibold">{formatMoney(pending)} novos no acumulado</span> do ranking — uma etapa da temporada
            terminou depois de a caixinha vir para o final.
          </p>
          {canBring && (
            <Button size="sm" variant="gold" className="min-h-[44px] shrink-0" onClick={onBring} loading={bringing} data-composition-bring>
              <ArrowDownToLine className="h-4 w-4" />
              Trazer para o final
            </Button>
          )}
        </div>
      )}
      {!panel && (
        <p className="mt-3 text-xs text-text-secondary">
          A caixinha e os aportes não são dívida de ninguém: entram direto na premiação. O "quem pagou para quem" abaixo continua
          só com as inscrições e os custos.
        </p>
      )}
    </section>
  )
}
