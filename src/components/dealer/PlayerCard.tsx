import { CheckCircle2, ChevronRight, Coins, CreditCard, Crosshair, GripVertical, PlusCircle, RefreshCw, Skull, Swords } from 'lucide-react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { Avatar } from '../ui/Avatar'
import { cn } from '../../utils/cn'
import { isCardBackgroundClick } from '../../utils/cardClick'
import type { KnockoutType } from '../../utils/knockout'
import type { TournamentEntry } from '../../types/entry.types'
import { DUE_TONE_CLASS, bonusChipsText, dueStatus, entryStatusLine } from '../../utils/entryStatusLine'
import { eliminationsText, formatCurrency, isPaidUp, playerName } from './terminalFormat'

export interface PlayerActionRules {
  canRebuy: boolean
  canAddon: boolean
}

interface PlayerCardProps {
  entry: TournamentEntry
  rules: PlayerActionRules
  onOpen: () => void
  onRebuy: () => void
  onAddon: () => void
  onPay: () => void
  onEliminate: () => void
  /** Plano do dono com Payments: botão "Pagar" e "Deve/Pago" (SPEC-20261023-1205, D3) */
  showPayment?: boolean
  /** Plano do dono com Tables: etiqueta com o número do lugar sobre a foto */
  showSeat?: boolean
  /** Formato do torneio (SPEC-20261026-1909): no knockout, os bounties ganhos e (PKO) a cabeça */
  knockout?: KnockoutType
  /**
   * Arrastar pela alça (SPEC-20261105-1707, terminal com o recurso de mesas): a alça no canto de cima à esquerda, acima
   * da foto, começa o arrasto na hora (sem segurar); o card vira um lugar onde soltar (`data-seat`/`data-table-id`, o
   * que o `useSeatDrag` procura). Sem isto não há alça.
   */
  drag?: {
    tableId: string
    seatNumber: number
    onHandlePointerDown: (e: ReactPointerEvent<HTMLElement>) => void
    /** Este card é o que está sendo arrastado / o que está sob o dedo (soltar troca os dois) */
    state?: 'source' | 'target' | null
  }
}

/**
 * "Deve R$ 50,00" em vermelho, "Pagou a mais R$ 20,00" em azul (pago acima do devido — a mesma conta do `amountDue`,
 * SPEC-20261023-1217, L13) ou "Pago" em verde. O texto vem do `dueStatus` compartilhado com o telão (SPEC-20261029-1720).
 */
export function DueLabel({ entry, className }: { entry: TournamentEntry; className?: string }) {
  const due = dueStatus(entry.totalDue - entry.totalPaid)
  return <span className={cn(DUE_TONE_CLASS[due.tone], className)}>{due.text}</span>
}

/**
 * "Eliminou 2 jogadores" (SPEC-20261026-1908) — card e linha do painel e do terminal; nada quando ainda não eliminou
 * ninguém (o zero fica na Ficha)
 */
export function EliminationsLabel({ entry, className }: { entry: TournamentEntry; className?: string }) {
  const count = entry.eliminationsCount ?? 0
  if (count <= 0) return null
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1 text-text-secondary', className)} data-eliminations={count}>
      <Swords className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden />
      <span className="truncate">{eliminationsText(count)}</span>
    </span>
  )
}

/**
 * Bônus de fichas por posição no ranking no final da temporada (SPEC-20261210-1400) — card e linha do painel e do terminal,
 * Ficha e lista Jogadores: "+5.000 fichas (2º da temporada)" em dourado; nada sem bônus.
 */
export function BonusChipsLabel({ entry, className }: { entry: Pick<TournamentEntry, 'bonusChips' | 'bonusPosition'>; className?: string }) {
  const text = bonusChipsText(entry.bonusChips, entry.bonusPosition)
  if (!text) return null
  return (
    <span className={cn('inline-flex min-w-0 items-start gap-1 tabular-nums text-accent-gold-deep', className)} data-bonus-chips={entry.bonusChips}>
      <Coins className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="min-w-0 leading-snug">{text}</span>
    </span>
  )
}

/**
 * Bounties do jogador no torneio knockout (SPEC-20261026-1909) — card e linha do painel e do terminal, lista do "Mais":
 * "Bounties R$ 50,00" (o que ganhou eliminando, só quando > 0) e, no PKO, "Cabeça R$ 75,00" de quem ainda joga. Nada no
 * torneio Normal.
 */
export function BountyLabel({
  entry,
  knockout = 'None',
  className,
}: {
  entry: TournamentEntry
  knockout?: KnockoutType
  className?: string
}) {
  if (knockout === 'None') return null
  const won = entry.bountyWon ?? 0
  const head = knockout === 'Progressive' && !entry.eliminatedAt ? (entry.bountyHead ?? 0) : 0
  if (won <= 0 && head <= 0) return null
  return (
    <span className={cn('inline-flex min-w-0 flex-wrap items-center gap-x-2 text-accent-purple-deep', className)} data-bounty>
      <Crosshair className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {won > 0 && (
        <span className="tabular-nums" data-bounty-won={won}>
          Bounties <span className="font-semibold">{formatCurrency(won)}</span>
        </span>
      )}
      {head > 0 && (
        <span className="tabular-nums" data-bounty-head={head}>
          Cabeça <span className="font-semibold">{formatCurrency(head)}</span>
        </span>
      )}
    </span>
  )
}

function ActionButton({
  label,
  ariaLabel,
  icon,
  onClick,
  disabled,
  tone,
  className,
}: {
  label: string
  ariaLabel: string
  icon: ReactNode
  onClick: () => void
  disabled?: boolean
  tone: 'rebuy' | 'addon' | 'pay' | 'paid' | 'danger'
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        'flex min-h-[48px] min-w-0 flex-row items-center justify-center gap-1.5 rounded-lg px-1 text-sm font-semibold transition-colors',
        // Abaixo de 360 px o rótulo não cabe ao lado do ícone: volta a ícone sobre rótulo
        'max-[359px]:flex-col max-[359px]:gap-0.5 max-[359px]:text-xs',
        'touch-manipulation active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-35',
        // Cores cheias por ação (usado com o polegar e à meia-luz). Rótulo pequeno: verde e
        // vermelho preenchem com a variante -deep, a única que passa AA com texto branco nesse
        // tamanho (a base só serve para texto grande); dourado nunca leva texto branco.
        tone === 'rebuy' && 'bg-accent-blue text-white',
        tone === 'addon' && 'bg-accent-gold text-text-primary',
        tone === 'pay' && 'bg-accent-green-deep text-white',
        // "Pago" (SPEC-20261105-1707): contorno verde, sem preencher — dá para ver de longe que não deve nada
        tone === 'paid' && 'border-2 border-accent-green-deep bg-accent-green-soft text-accent-green-deep',
        tone === 'danger' && 'bg-accent-red-deep text-white',
        className,
      )}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  )
}

/**
 * Card do jogador na tela da mesa (SPEC-20261023-1216, C1–C5): foto redonda grande ocupando a
 * coluna esquerda inteira (iniciais grandes sem foto) com o lugar numa etiqueta sobre ela; à
 * direita o nome, "rebuys · add-on", "Eliminou N jogadores" (só quando já eliminou alguém — SPEC-20261026-1908),
 * "Deve/Pago" e a botoeira 2×2 (Rebuy | Add-on / Pagar |
 * Eliminar). Tocar em qualquer lugar do card fora dos botões abre a Ficha (SPEC-20261103-1928; antes, só a foto e o
 * nome): a foto e o nome continuam botões (teclado e leitor de tela) e a seta fica como enfeite. Sem Payments no plano,
 * some "Pagar" e "Deve/Pago" e Eliminar ocupa a linha de baixo inteira.
 * Sem dívida e com algum pagamento feito (SPEC-20261105-1707, `isPaidUp`, também quem pagou a mais), o "Pagar" vira
 * "Pago" (contorno verde, ícone de confirmado) e abre o mesmo `onPay` — o PaymentModal mostra como e para quem foi pago.
 * Com `drag` (terminal com mesas), a alça acima da foto arrasta o jogador para trocar de lugar com outro da mesa.
 */
export function PlayerCard({
  entry,
  rules,
  onOpen,
  onRebuy,
  onAddon,
  onPay,
  onEliminate,
  showPayment = true,
  showSeat = true,
  knockout = 'None',
  drag,
}: PlayerCardProps) {
  const name = playerName(entry)
  const seat = showSeat ? entry.seatNumber : null
  const paid = isPaidUp(entry)
  const photo = (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Abrir ficha de ${name}`}
      className={cn(
        'flex items-center justify-center rounded-lg',
        drag ? 'w-full flex-1' : 'w-[30%] min-w-[88px] max-w-[128px] shrink-0 self-stretch',
      )}
      data-player-photo
    >
      <span className="relative block w-full">
        <Avatar src={entry.person.photoUrl} name={entry.person.fullName} size="fill" />
        {seat != null && (
          <span
            aria-label={`Lugar ${seat}`}
            className="absolute left-0 top-0 rounded-full border border-border-default bg-bg-card px-2 text-xs font-bold tabular-nums text-text-primary"
          >
            {seat}
          </span>
        )}
      </span>
    </button>
  )
  return (
    <div
      // O fundo do card abre a Ficha; os botões de dentro (foto, nome, Rebuy, Add-on, Pagar, Eliminar) fazem só o deles
      onClick={(e) => {
        if (isCardBackgroundClick(e)) onOpen()
      }}
      className={cn(
        'flex cursor-pointer gap-2.5 rounded-xl border border-border-default bg-bg-secondary p-2',
        drag?.state === 'source' && 'border-dashed border-accent-blue opacity-60',
        drag?.state === 'target' && 'border-accent-gold bg-accent-gold-soft ring-2 ring-accent-gold',
      )}
      data-player-card
      {...(drag
        ? {
            'data-seat': drag.seatNumber,
            'data-table-id': drag.tableId,
            'data-drop-target': drag.state === 'target' ? 'swap' : undefined,
          }
        : {})}
    >
      {drag ? (
        <div className="flex w-[30%] min-w-[88px] max-w-[128px] shrink-0 flex-col gap-1 self-stretch">
          {/* Alça: arrasta na hora (touch-action none: o dedo nela não rola a lista); tocar sem arrastar não abre nada
              (data-card-ignore). O ícone de "grip" e o aria-label, sem rótulo visível */}
          <div
            role="button"
            tabIndex={-1}
            aria-label={`Arrastar ${name} para trocar de lugar`}
            title="Arraste até outro jogador da mesa para trocar os dois de lugar"
            onPointerDown={drag.onHandlePointerDown}
            className="flex min-h-[40px] w-full cursor-grab touch-none select-none items-center justify-start rounded-lg border border-border-default bg-bg-card px-2 text-text-secondary [-webkit-touch-callout:none] active:cursor-grabbing"
            data-drag-handle
            data-card-ignore
          >
            <GripVertical className="h-5 w-5" aria-hidden />
          </div>
          {photo}
        </div>
      ) : (
        photo
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 items-center gap-1 rounded-lg text-left"
          data-player-name
        >
          <span className="min-w-0 flex-1 truncate text-lg font-bold leading-tight text-text-primary">{name}</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" />
        </button>
        <div className="flex flex-col text-sm leading-tight">
          {/* "2 rebuys · Add-on": a mesma frase da 2ª linha do telão (utils/entryStatusLine, SPEC-20261029-1720); o bônus de
              fichas do final vai à parte, em dourado (SPEC-20261210-1400) */}
          <span className="text-text-secondary">{entryStatusLine(entry, { showMoney: false, bonus: false })}</span>
          <BonusChipsLabel entry={entry} />
          <EliminationsLabel entry={entry} />
          <BountyLabel entry={entry} knockout={knockout} />
          {showPayment && <DueLabel entry={entry} />}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <ActionButton
            label="Rebuy"
            ariaLabel={`Rebuy para ${name}`}
            icon={<RefreshCw className="h-5 w-5 shrink-0" />}
            onClick={onRebuy}
            disabled={!rules.canRebuy}
            tone="rebuy"
          />
          <ActionButton
            label="Add-on"
            ariaLabel={`Add-on para ${name}`}
            icon={<PlusCircle className="h-5 w-5 shrink-0" />}
            onClick={onAddon}
            disabled={!rules.canAddon}
            tone="addon"
          />
          {showPayment &&
            (paid ? (
              <ActionButton
                label="Pago"
                ariaLabel={`Pago: ver como ${name} pagou`}
                icon={<CheckCircle2 className="h-5 w-5 shrink-0" />}
                onClick={onPay}
                tone="paid"
              />
            ) : (
              <ActionButton
                label="Pagar"
                ariaLabel={`Pagar de ${name}`}
                icon={<CreditCard className="h-5 w-5 shrink-0" />}
                onClick={onPay}
                tone="pay"
              />
            ))}
          <ActionButton
            label="Eliminar"
            ariaLabel={`Eliminar ${name}`}
            icon={<Skull className="h-5 w-5 shrink-0" />}
            onClick={onEliminate}
            tone="danger"
            className={showPayment ? undefined : 'col-span-2'}
          />
        </div>
      </div>
    </div>
  )
}
