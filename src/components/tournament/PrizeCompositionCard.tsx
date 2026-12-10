import { Link } from 'react-router-dom'
import { ArrowDownToLine, PiggyBank, Satellite } from 'lucide-react'
import { Button } from '../ui/Button'
import { cn } from '../../utils/cn'
import { compositionRows, formatDay, formatMoney, seatsLineText } from '../../utils/seasonFinal'
import { tournamentDashboardPath } from '../../constants/routes'
import { TOURNAMENT_STATUS_LABELS } from '../../constants/statuses'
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
        {/* Vagas de satélite ainda reservadas (SPEC-20261210-1400): dinheiro guardado fora do total — entra quando o jogador for
            inscrito (buy-in pago pelo satélite) ou vira prêmio se a vaga não for usada */}
        {c.seatCount > 0 && (
          <div className="mt-1 flex items-center justify-between gap-3 py-1 text-sm" data-composition-seats={c.seatCount}>
            <dt className="text-text-primary">
              Vagas de satélite reservadas
              <span className="block text-xs text-text-secondary">
                Entram quando os jogadores forem inscritos (buy-in pago pelo satélite); vaga não usada vira prêmio.
              </span>
            </dt>
            <dd className="shrink-0 font-semibold tabular-nums text-accent-gold-deep" data-composition-seats-total>
              {seatsLineText(c.seatCount, c.seatValue, c.seatsTotal)}
            </dd>
          </div>
        )}
      </dl>
      {/* Satélites do final (SPEC-20261210-1359): nome, data, status e o aporte — previsto (custo de agora) ou enviado */}
      {tournament.satellites && tournament.satellites.length > 0 && (
        <div className="mt-3 border-t border-accent-gold/40 pt-2" data-composition-satellites>
          <h4 className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
            <Satellite className="h-3.5 w-3.5 text-accent-gold-deep" aria-hidden />
            Satélites
          </h4>
          <ul className="flex flex-col gap-1">
            {tournament.satellites.map((s) => (
              <li
                key={s.tournamentId}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-1 text-sm"
                data-composition-satellite={s.transferred != null ? 'sent' : 'expected'}
              >
                <span className="min-w-0 flex-1">
                  <Link
                    to={tournamentDashboardPath(s.tournamentId)}
                    className="font-medium text-text-primary underline-offset-2 hover:underline"
                  >
                    {s.name}
                  </Link>
                  <span className="block text-xs text-text-secondary">
                    {formatDay(s.date)} · {TOURNAMENT_STATUS_LABELS[s.status] ?? s.status}
                    {/* Vagas no final (SPEC-20261210-1400): configuradas antes de finalizar; dadas depois */}
                    {(s.seats ?? 0) > 0 && (
                      <span data-composition-satellite-seats={s.seatsAwarded ?? s.seats}>
                        {' · '}
                        {s.seatsAwarded != null
                          ? `${s.seatsAwarded} vaga${s.seatsAwarded === 1 ? '' : 's'} dada${s.seatsAwarded === 1 ? '' : 's'} (${formatMoney(s.seatsAmount ?? 0)})`
                          : `${s.seats} vaga${s.seats === 1 ? '' : 's'} no final`}
                      </span>
                    )}
                  </span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className={cn('font-semibold', s.transferred != null ? 'text-accent-green-deep' : 'text-text-primary')}>
                    {formatMoney(s.transferred ?? s.expected)}
                  </span>
                  <span className="block text-xs text-text-secondary">
                    {s.transferred != null
                      ? `enviado${s.transferredAt ? ` em ${formatDay(s.transferredAt)}` : ''}`
                      : 'previsto'}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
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
