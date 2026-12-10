import { useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowRightLeft, CheckCircle2, CreditCard, Minus, Plus, PlusCircle, RefreshCw, Skull, Undo2 } from 'lucide-react'
import * as tournamentPlayersApi from '../../api/tournamentPlayers.api'
import { Button } from '../ui/Button'
import { NumberInput } from '../ui/NumberInput'
import { cn } from '../../utils/cn'
import { bonusChipsText } from '../../utils/entryStatusLine'
import { isSeasonFinal } from '../../utils/seasonFinal'
import { EditablePhotoAvatar } from '../photo/EditablePhotoAvatar'
import type { Table } from '../../api/tables.api'
import type { TournamentEntry } from '../../types/entry.types'
import type { HistoryItem } from '../../types/history.types'
import type { Tournament } from '../../types/tournament.types'
import { isKnockout, knockoutTypeOf } from '../../utils/knockout'
import { TIMEBANK_MAX_COUNT, timebankSeconds, timebanksLeftText } from '../../utils/timebank'
import { HistoryList } from './HistoryList'
import { DueLabel } from './PlayerCard'
import type { PlayerActionRules } from './PlayerCard'
import {
  eliminatedByEntry,
  entryTotalBreakdown,
  formatCurrency,
  isActiveStatus,
  isPaidUp,
  joinNames,
  playerName,
  seatLabel,
  statusLabel,
} from './terminalFormat'

/**
 * "Pagar" da Ficha; sem dívida e com pagamento feito vira "Pago" (SPEC-20261105-1707), como no card: o mesmo `onPay` abre o
 * resumo de como foi pago
 */
function PayButton({ entry, onPay, className }: { entry: TournamentEntry; onPay: () => void; className?: string }) {
  if (isPaidUp(entry))
    return (
      <Button
        variant="secondary"
        onClick={onPay}
        className={cn('border-2 border-accent-green-deep bg-accent-green-soft text-accent-green-deep hover:bg-accent-green-soft', className)}
        data-pay-state="paid"
      >
        <CheckCircle2 className="h-4 w-4" /> Pago
      </Button>
    )
  return (
    <Button variant="success" onClick={onPay} className={className} data-pay-state="due">
      <CreditCard className="h-4 w-4" /> Pagar
    </Button>
  )
}

export interface PlayerDetailsProps {
  entry: TournamentEntry
  tables: Table[] | undefined
  tournamentId: string
  /** Torneio (composição do total: staff/ranking por jogador) */
  tournament?: Tournament
  rules: PlayerActionRules
  onRebuy: () => void
  onAddon: () => void
  onPay: () => void
  onEliminate: () => void
  onMove: () => void
  onUndoElimination: () => void
  onUndo: (item: HistoryItem) => Promise<void>
  /** Plano do dono com Payments: "Pagar", "Total", "Pagou", "Deve/Pago" e a composição do total (SPEC-20261023-1205, D3) */
  showPayment?: boolean
  /** Plano do dono com Tables: "Mesa" e "Mover" */
  showTables?: boolean
  /** Caixa fechado (settlementClosed, L16): sem Rebuy, Add-on e Eliminar; Pagar segue */
  gameActionsLocked?: boolean
  /** O que só o organizador tem (painel): Editar jogador, WhatsApp, Excluir inscrição */
  organizerActions?: ReactNode
  /** Plano do dono sem Payments: pagamentos do histórico sem "Desfazer" (L11) */
  historyPaymentsLocked?: boolean
  /** Presente = a foto também pode ser removida (só o organizador; o dealer nunca remove) */
  removePhoto?: () => Promise<unknown>
  /** Chaves a mais para invalidar depois de trocar a foto (ex.: pessoas do home game, no painel) */
  onPhotoChanged?: () => void
  /** Inscrições do torneio: dizem QUEM este jogador eliminou (sem elas a Ficha mostra só quantos) */
  entries?: TournamentEntry[]
  /**
   * Timebank ligado no torneio (SPEC-20261029-1722; desde a SPEC-20261030-1018 o uso é pelo cronômetro do topo do
   * terminal, não por jogador): a linha "Timebank" com quantos o jogador tem e, com o caixa aberto, −1/+1 — terminal e
   * painel. Ausente (torneio sem timebank) = a Ficha fica como antes. Só para quem ainda joga.
   */
  timebank?: {
    onAdjust: (delta: 1 | -1) => void
    adjusting?: 1 | -1 | null
  }
  /**
   * Bônus de fichas por posição no ranking (SPEC-20261210-1400), só no final da temporada: o organizador (painel, quem
   * gerencia) ajusta o bônus da inscrição aqui — o valor novo. Ausente = a Ficha só mostra o bônus.
   */
  bonusChips?: {
    onAdjust: (bonusChips: number) => void
    adjusting?: boolean
  }
}

function Info({ label, value, className }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-lg border border-border-default bg-bg-card p-2.5', className)}>
      <p className="text-[11px] uppercase tracking-wide text-text-secondary">{label}</p>
      <p className="mt-0.5 text-sm font-semibold tabular-nums text-text-primary">{value}</p>
    </div>
  )
}

/**
 * Conteúdo da Ficha do jogador (SPEC-20261023-1217, L1/L8): foto (tocar troca — SPEC-20261023-1213), situação,
 * rebuys, add-on, total, pagou, "Deve", botões de ação e o histórico só dele. O terminal mostra num `Sheet`
 * (PlayerSheet); o painel, num `Modal`, com as ações do organizador por baixo.
 */
export function PlayerDetails({
  entry,
  tables,
  tournamentId,
  tournament,
  rules,
  onRebuy,
  onAddon,
  onPay,
  onEliminate,
  onMove,
  onUndoElimination,
  onUndo,
  showPayment = true,
  showTables = true,
  gameActionsLocked = false,
  organizerActions,
  historyPaymentsLocked = false,
  removePhoto,
  onPhotoChanged,
  entries,
  timebank,
  bonusChips,
}: PlayerDetailsProps) {
  const queryClient = useQueryClient()
  const active = isActiveStatus(entry.status)
  // Bônus de fichas do final (SPEC-20261210-1400): mostra no final da temporada (ou quando a inscrição tem bônus); o campo de
  // ajuste segue o valor da inscrição até o organizador digitar
  const showBonus = isSeasonFinal(tournament) || (entry.bonusChips ?? 0) > 0
  const [bonusDraft, setBonusDraft] = useState<number>(entry.bonusChips ?? 0)
  const [bonusSeen, setBonusSeen] = useState<number>(entry.bonusChips ?? 0)
  if ((entry.bonusChips ?? 0) !== bonusSeen) {
    setBonusSeen(entry.bonusChips ?? 0)
    setBonusDraft(entry.bonusChips ?? 0)
  }
  // Quantas pessoas eliminou (SPEC-20261026-1908): o número vem do servidor; os nomes, das inscrições (se vieram)
  const eliminations = entry.eliminationsCount ?? 0
  const victims = entries ? eliminatedByEntry(entry, entries).map(playerName) : []
  // Campeão (nunca eliminado, eliminatedAt nulo) não tem eliminação a desfazer
  const canUndoElimination = !active && !!entry.eliminatedAt
  const playActions = active && !gameActionsLocked
  // Knockout (SPEC-20261026-1909): bounties ganhos e o que está na cabeça (quem foi eliminado não tem mais cabeça)
  const knockout = isKnockout(tournament) ? knockoutTypeOf(tournament) : 'None'
  // Timebank (SPEC-20261029-1722): só de quem ainda joga; o −1/+1 só com o caixa aberto
  const showTimebank = !!timebank && active
  const timebanksLeft = entry.timebanksRemaining ?? 0
  const adjusting = timebank?.adjusting ?? null

  return (
    <div data-player-details>
      <div className="mb-3 flex items-center gap-3">
        {/* Tocar no avatar troca a foto (SPEC-20261023-1213, F20) — dealer e organizador; remover só no painel */}
        <EditablePhotoAvatar
          src={entry.person.photoUrl}
          name={playerName(entry)}
          size="xl"
          upload={(blob) => tournamentPlayersApi.uploadPhoto(tournamentId, entry.personId, blob)}
          remove={removePhoto}
          onDone={() => {
            void queryClient.invalidateQueries({ queryKey: ['entries', tournamentId] })
            void queryClient.invalidateQueries({ queryKey: ['history', tournamentId] })
            // Sem Tables no plano a consulta de mesas nem existe (daria 402)
            if (showTables) void queryClient.invalidateQueries({ queryKey: ['tables', tournamentId] })
            onPhotoChanged?.()
          }}
        />
        <div className="min-w-0">
          <p className="truncate text-xl font-bold text-text-primary">{playerName(entry)}</p>
          {entry.person.nickname && (
            <p className="truncate text-sm text-text-secondary">{entry.person.fullName}</p>
          )}
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2">
        {showTables && <Info label="Mesa" value={active ? seatLabel(entry, tables) : '—'} />}
        <Info label="Situação" value={statusLabel(entry)} />
        <Info label="Rebuys" value={entry.rebuyCount} />
        <Info label="Add-ons" value={entry.addonCount} />
        {showPayment && <Info label="Total" value={formatCurrency(entry.totalDue)} />}
        {showPayment && <Info label="Pagou" value={formatCurrency(entry.totalPaid)} />}
        {/* Com a Mesa a contagem fica ímpar: Eliminações ocupa a última linha inteira */}
        <Info label="Eliminações" value={eliminations} className={showTables ? 'col-span-2' : undefined} />
      </div>
      {knockout !== 'None' && (
        <div className="mb-3 grid grid-cols-2 gap-2" data-bounty-details>
          <Info label="Bounties ganhos" value={formatCurrency(entry.bountyWon ?? 0)} />
          <Info
            label={knockout === 'Progressive' ? 'Cabeça (PKO)' : 'Bounty na cabeça'}
            value={entry.eliminatedAt ? '—' : formatCurrency(entry.bountyHead ?? 0)}
          />
        </div>
      )}
      {showBonus && (
        <div
          className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent-gold/40 bg-accent-gold-soft/40 p-2.5"
          data-bonus-chips-details={entry.bonusChips ?? 0}
        >
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-text-secondary">Bônus de fichas</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-text-primary">
              {bonusChipsText(entry.bonusChips, entry.bonusPosition) ?? 'Sem bônus'}
              <span className="block text-xs font-normal text-text-secondary">
                {entry.bonusPosition != null
                  ? 'Pela posição no ranking na hora da inscrição; entra nas fichas em jogo.'
                  : 'Jogador fora da classificação do ranking na inscrição.'}
              </span>
            </p>
          </div>
          {bonusChips && !gameActionsLocked && (
            <form
              className="flex shrink-0 items-end gap-2"
              aria-label={`Ajustar o bônus de fichas de ${playerName(entry)}`}
              onSubmit={(e) => {
                e.preventDefault()
                bonusChips.onAdjust(bonusDraft)
              }}
            >
              <label className="flex flex-col gap-1 text-xs text-text-secondary">
                Ajustar
                <NumberInput
                  min={0}
                  max={9_999_999}
                  integer
                  value={bonusDraft}
                  onValueChange={setBonusDraft}
                  className="w-28 rounded-lg border border-border-input bg-bg-input px-3 py-2 text-sm tabular-nums text-text-primary focus:border-border-focus focus:outline-none"
                  data-bonus-chips-input
                />
              </label>
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                className="min-h-[44px]"
                disabled={bonusDraft === (entry.bonusChips ?? 0)}
                loading={bonusChips.adjusting}
                data-bonus-chips-save
              >
                Salvar
              </Button>
            </form>
          )}
        </div>
      )}
      {showTimebank && (
        <div
          className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-border-default bg-bg-card p-2.5"
          data-timebank-details
        >
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-text-secondary">Timebank</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-text-primary">
              {timebanksLeftText(timebanksLeft)} · {timebankSeconds(tournament)} s cada
            </p>
          </div>
          {playActions && (
            <div className="flex shrink-0 gap-2" role="group" aria-label={`Ajustar os timebanks de ${playerName(entry)}`}>
              <Button
                variant="secondary"
                size="sm"
                className="min-h-[44px] min-w-[52px]"
                disabled={timebanksLeft <= 0 || adjusting != null}
                loading={adjusting === -1}
                onClick={() => timebank.onAdjust(-1)}
                aria-label={`Tirar um timebank de ${playerName(entry)}`}
                data-timebank-minus
              >
                <Minus className="h-4 w-4" aria-hidden />1
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="min-h-[44px] min-w-[52px]"
                disabled={timebanksLeft >= TIMEBANK_MAX_COUNT || adjusting != null}
                loading={adjusting === 1}
                onClick={() => timebank.onAdjust(1)}
                aria-label={`Dar um timebank a ${playerName(entry)}`}
                data-timebank-plus
              >
                <Plus className="h-4 w-4" aria-hidden />1
              </Button>
            </div>
          )}
        </div>
      )}
      {eliminations > 0 && victims.length > 0 && (
        <p className="mb-3 text-sm text-text-secondary" data-eliminated-names>
          Eliminou <span className="font-medium text-text-primary">{joinNames(victims)}</span>
        </p>
      )}
      {showPayment && (
        <>
          <p className="mb-1 text-center text-base">
            <DueLabel entry={entry} />
          </p>
          <p className="mb-3 text-center text-xs tabular-nums text-text-secondary" data-total-breakdown>
            {entryTotalBreakdown(entry, tournament)}
          </p>
        </>
      )}

      {playActions ? (
        <div className="mb-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onRebuy} disabled={!rules.canRebuy}>
            <RefreshCw className="h-4 w-4" /> Rebuy
          </Button>
          <Button variant="secondary" onClick={onAddon} disabled={!rules.canAddon}>
            <PlusCircle className="h-4 w-4" /> Add-on
          </Button>
          {showPayment && <PayButton entry={entry} onPay={onPay} />}
          {showTables && (
            <Button variant="secondary" onClick={onMove}>
              <ArrowRightLeft className="h-4 w-4" /> Mover
            </Button>
          )}
          <Button
            variant="danger"
            className={showPayment === showTables ? 'col-span-2' : undefined}
            onClick={onEliminate}
          >
            <Skull className="h-4 w-4" /> Eliminar
          </Button>
        </div>
      ) : active ? (
        // Caixa fechado: quem ainda joga só paga (e muda de lugar, com mesas)
        (showPayment || showTables) && (
          <div className="mb-4 grid grid-cols-2 gap-2">
            {showPayment && (
              <PayButton entry={entry} onPay={onPay} className={showTables ? undefined : 'col-span-2'} />
            )}
            {showTables && (
              <Button variant="secondary" onClick={onMove} className={showPayment ? undefined : 'col-span-2'}>
                <ArrowRightLeft className="h-4 w-4" /> Mover
              </Button>
            )}
          </div>
        )
      ) : (
        (showPayment || canUndoElimination) && (
          <div className="mb-4 grid grid-cols-2 gap-2">
            {showPayment && <PayButton entry={entry} onPay={onPay} />}
            {canUndoElimination && (
              <Button variant="secondary" onClick={onUndoElimination}>
                <Undo2 className="h-4 w-4" /> Desfazer eliminação
              </Button>
            )}
          </div>
        )
      )}

      {organizerActions && <div className="mb-4">{organizerActions}</div>}

      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
        Histórico do jogador
      </h3>
      <HistoryList
        tournamentId={tournamentId}
        entryId={entry.id}
        onUndo={onUndo}
        paymentsLocked={historyPaymentsLocked}
        entries={entries}
      />
    </div>
  )
}
