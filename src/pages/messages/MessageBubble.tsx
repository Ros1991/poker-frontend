import { useEffect, useRef, useState } from 'react'
import { Check, CheckCheck, Flag, MoreHorizontal, Trash2 } from 'lucide-react'
import { cn } from '../../utils/cn'
import type { ChatMessage } from '../../types/chat.types'
import { DELETED_MESSAGE_TEXT, formatTime } from './chatFormat'
import { Linkified } from './Linkified'

interface MessageBubbleProps {
  message: ChatMessage
  mine: boolean
  /** A outra conta já leu até aqui (só nas minhas) */
  read: boolean
  onDelete?: (message: ChatMessage) => void
  onReport?: (message: ChatMessage) => void
}

/**
 * Uma mensagem (SPEC-20261108-1638): as minhas à direita em azul com a hora e o "lida" (✓ enviada, ✓✓ lida); as da
 * outra pessoa à esquerda em cartão. Texto puro escapado pelo React, com links http/https clicáveis (`Linkified`) e as
 * quebras de linha preservadas. Apagada: "Mensagem apagada" em itálico, sem menu. Menu "⋯": Apagar (só as minhas) ou
 * Denunciar (só as da outra pessoa).
 */
export function MessageBubble({ message, mine, read, onDelete, onReport }: MessageBubbleProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const action = message.isDeleted ? null : mine ? onDelete : onReport

  return (
    <li
      className={cn('group flex w-full items-end gap-1', mine ? 'justify-end' : 'justify-start')}
      data-message={message.id}
      data-message-mine={mine ? 'true' : 'false'}
      data-message-deleted={message.isDeleted ? 'true' : 'false'}
    >
      {mine && action && <BubbleMenu side="left" box={box} open={menuOpen} setOpen={setMenuOpen} mine onAction={() => action(message)} />}
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm sm:max-w-[70%]',
          mine ? 'rounded-br-md bg-accent-blue text-white' : 'rounded-bl-md border border-border-default bg-bg-card text-text-primary',
        )}
      >
        {message.isDeleted ? (
          <p className={cn('italic', mine ? 'text-accent-blue-soft' : 'text-text-secondary')} data-message-body>
            {DELETED_MESSAGE_TEXT}
          </p>
        ) : (
          <p className="whitespace-pre-wrap break-words" data-message-body>
            <Linkified text={message.body ?? ''} />
          </p>
        )}
        <p
          className={cn('mt-1 flex items-center justify-end gap-1 text-[11px] leading-none', mine ? 'text-accent-blue-soft' : 'text-text-secondary')}
        >
          <time dateTime={message.sentAt}>{formatTime(message.sentAt)}</time>
          {mine && !message.isDeleted && (
            <span aria-label={read ? 'Lida' : 'Enviada'} title={read ? 'Lida' : 'Enviada'} data-message-read={read ? 'true' : 'false'}>
              {read ? <CheckCheck className="h-3.5 w-3.5" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />}
            </span>
          )}
        </p>
      </div>
      {!mine && action && <BubbleMenu side="right" box={box} open={menuOpen} setOpen={setMenuOpen} mine={false} onAction={() => action(message)} />}
    </li>
  )
}

function BubbleMenu({
  side,
  box,
  open,
  setOpen,
  mine,
  onAction,
}: {
  side: 'left' | 'right'
  box: React.RefObject<HTMLDivElement | null>
  open: boolean
  setOpen: (v: boolean) => void
  mine: boolean
  onAction: () => void
}) {
  return (
    <div ref={box} className="relative shrink-0 self-center">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={mine ? 'Opções da mensagem' : 'Opções da mensagem recebida'}
        className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-bg-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue"
        data-message-menu
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          className={cn(
            'absolute bottom-full z-30 mb-1 w-44 rounded-xl border border-border-default bg-bg-secondary p-1 shadow-lg',
            side === 'left' ? 'right-0' : 'left-0',
          )}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onAction()
            }}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-accent-red-deep transition-colors hover:bg-accent-red-soft"
            data-message-action={mine ? 'delete' : 'report'}
          >
            {mine ? <Trash2 className="h-4 w-4" aria-hidden /> : <Flag className="h-4 w-4" aria-hidden />}
            {mine ? 'Apagar mensagem' : 'Denunciar'}
          </button>
        </div>
      )}
    </div>
  )
}
