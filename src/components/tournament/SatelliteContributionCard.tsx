import { Link } from 'react-router-dom'
import { Satellite } from 'lucide-react'
import { cn } from '../../utils/cn'
import { formatDay, formatMoney, satelliteContribText, satelliteSeatsText } from '../../utils/seasonFinal'
import { tournamentDashboardPath } from '../../constants/routes'
import type { Tournament } from '../../types/tournament.types'

interface SatelliteContributionCardProps {
  tournament: Tournament
  /** `panel`: bloco compacto no painel; `financial`: seção da aba Financeiro, com o rodapé explicativo */
  variant: 'panel' | 'financial'
  className?: string
}

/**
 * "Aporte para o final" do satélite (SPEC-20261210-1359): o final que recebe (com link), a regra (percentual do pool
 * líquido ou fixo) e o valor — previsto enquanto o satélite não termina (recalculado com inscrições e custos; é o custo
 * automático "Aporte para o final <nome>"), ou enviado, com a data, depois de finalizado. Com vagas (SPEC-20261210-1400), a
 * parte das vagas (N × buy-in do final, limitadas aos inscritos) aparece embaixo e entra no total. Só no torneio com
 * `kind === 'Satellite'` (senão null).
 */
export function SatelliteContributionCard({ tournament, variant, className }: SatelliteContributionCardProps) {
  if (tournament.kind !== 'Satellite') return null
  const final = tournament.seasonFinal
  const sent = tournament.satelliteTransferred
  // Finalizado: dinheiro enviado + vagas dadas; antes: o custo de agora (dinheiro + vagas)
  const amount = tournament.satelliteContribution ?? sent ?? 0
  const finalClosed = final?.status === 'Finished' || final?.status === 'Cancelled'
  const seats = tournament.satelliteSeats ?? 0
  const seatsAmount = tournament.satelliteSeatsAmount ?? 0
  const cash = satelliteContribText(tournament.satelliteContribMode, tournament.satelliteContribValue)
  return (
    <section
      aria-labelledby={`aporte-${variant}-titulo`}
      className={cn('rounded-xl border border-accent-gold/40 bg-accent-gold-soft/40 p-4', className)}
      data-satellite-contribution={variant}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 id={`aporte-${variant}-titulo`} className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-text-secondary">
          <Satellite className="h-4 w-4 text-accent-gold-deep" aria-hidden />
          Aporte para o final
        </h3>
        {final ? (
          <Link
            to={tournamentDashboardPath(final.tournamentId)}
            className="text-xs text-accent-blue underline-offset-2 hover:underline"
            data-satellite-final-link
          >
            {final.name} · {formatDay(final.date)}
          </Link>
        ) : (
          <span className="text-xs text-text-secondary">final não encontrado</span>
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-text-primary">
          {cash || (seats > 0 ? 'Sem aporte em dinheiro: só as vagas' : '')}
          {seats > 0 && (
            <span className="block tabular-nums text-accent-gold-deep" data-satellite-seats={seats}>
              {sent != null
                ? `${satelliteSeatsText(seats)} · ${formatMoney(seatsAmount)} em vagas dadas`
                : `${satelliteSeatsText(seats)} × ${formatMoney(tournament.satelliteSeatValue ?? 0)} (buy-in do final) = ${formatMoney(seatsAmount)}`}
            </span>
          )}
          <span className="block text-xs text-text-secondary">
            {sent != null
              ? `Enviado ao final${tournament.satelliteTransferredAt ? ` em ${formatDay(tournament.satelliteTransferredAt)}` : ''}.${
                  seats > 0 ? ' Os primeiros classificados ganharam a reserva no final com o buy-in pago.' : ''
                }`
              : seats > 0
                ? 'Previsto: recalculado com as inscrições e os custos (as vagas valem o buy-in do final e só contam para quem está inscrito); ao finalizar, os primeiros ganham a reserva no final.'
                : 'Previsto: recalculado com as inscrições e os custos; vai para o final quando este torneio for finalizado.'}
          </span>
        </p>
        <p
          className={cn('shrink-0 text-lg font-bold tabular-nums', sent != null ? 'text-accent-green-deep' : 'text-text-primary')}
          data-satellite-amount={sent != null ? 'sent' : 'expected'}
        >
          {formatMoney(amount)}
        </p>
      </div>
      {finalClosed && sent == null && (
        <p className="mt-2 rounded-lg bg-accent-red-soft p-2.5 text-xs text-accent-red-deep" data-satellite-final-closed>
          O final {final?.name} já {final?.status === 'Cancelled' ? 'foi cancelado' : 'foi finalizado'} e não recebe mais aporte:
          edite este torneio e tire o vínculo ou escolha outro final antes de finalizá-lo.
        </p>
      )}
      {variant === 'financial' && (
        <p className="mt-3 text-xs text-text-secondary">
          O aporte é o custo automático "Aporte para o final" da aba Custos: sai da premiação deste torneio e não é dívida de
          ninguém — o dinheiro entra direto na premiação do final
          {seats > 0 ? ' e as vagas pagam o buy-in dos classificados quando eles forem inscritos no final.' : '.'}
        </p>
      )}
    </section>
  )
}
