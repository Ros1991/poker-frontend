import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, ChevronLeft, Flag, Loader2, MoreVertical, SendHorizontal, Trophy, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import * as chatApi from '../../api/chat.api'
import { CONVERSATIONS_QUERY_KEY, canMessageQueryKey, conversationMessagesQueryKey, conversationQueryKey } from '../../api/chat.api'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { ROUTES, playerProfilePath } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { useChatEvent, useChatSocket } from '../../hooks/useChatSocket'
import { useFriendshipActions } from '../../hooks/useFriendshipActions'
import { cn } from '../../utils/cn'
import { errorCode, errorMessage, errorStatus } from '../../utils/httpErrors'
import type { ChatMessage, Conversation } from '../../types/chat.types'
import { appendMessage, markDeleted } from './chatCache'
import type { MessagePages as Pages } from './chatCache'
import { MESSAGE_MAX_LENGTH, dayDivider, dayKey } from './chatFormat'
import { MessageBubble } from './MessageBubble'
import { ReportDialog } from './ReportDialog'

// Enter envia só onde há teclado físico; no toque (celular) Enter quebra a linha e o botão envia
const COARSE_POINTER = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches
const TYPING_SHOWN_MS = 3000
const NEAR_BOTTOM_PX = 120
/** `code` do 400 quando a conversa foi encerrada (amizade desfeita, privacidade mudou, pedido de vaga fechado) */
const CONVERSATION_CLOSED = 'conversation_closed'
const CLOSED_FALLBACK = 'Esta conversa foi encerrada: vocês não são mais amigos, ou este jogador mudou quem pode mandar mensagem a ele.'

/**
 * A conversa aberta (SPEC-20261108-1638): cabeçalho com a outra pessoa (foto, apelido, @handle ou "digitando…", menu
 * "⋯" com abrir o perfil, denunciar e bloquear), histórico paginado (as 50 mais recentes; rolar para cima carrega as
 * anteriores sem pular), bolhas com "lida ✓✓" e o campo de envio (Enter envia no computador; Shift+Enter quebra a
 * linha). Enquanto está aberta nesta aba o hub sabe (OpenConversation): as mensagens que chegam não viram notificação
 * e são marcadas como lidas na hora. Reconectou? O histórico e o cabeçalho são recarregados por REST.
 */
export function ConversationPane({ conversationId }: { conversationId: string }) {
  const { user } = useAuth()
  const myId = user?.id
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const socket = useChatSocket()

  const conversation = useQuery({
    queryKey: conversationQueryKey(conversationId),
    queryFn: () => chatApi.getConversation(conversationId),
    staleTime: 30_000,
    retry: (count, error) => errorStatus(error) !== 404 && count < 2,
  })
  const messages = useInfiniteQuery({
    queryKey: conversationMessagesQueryKey(conversationId),
    queryFn: ({ pageParam }) => chatApi.getMessages(conversationId, pageParam),
    initialPageParam: null as string | null,
    // A página seguinte é a mais antiga: começa antes da primeira mensagem já carregada
    getNextPageParam: (lastPage) => (lastPage.hasMore && lastPage.items.length > 0 ? lastPage.items[0].sentAt : undefined),
    staleTime: 30_000,
    retry: (count, error) => errorStatus(error) !== 404 && count < 2,
  })

  const notFound = (conversation.isError && errorStatus(conversation.error) === 404) || (messages.isError && errorStatus(messages.error) === 404)

  // Presença no hub enquanto a tela está aberta
  useEffect(() => {
    socket.openConversation(conversationId)
    return () => socket.closeConversation(conversationId)
  }, [socket, conversationId])

  // Reconectou: o que chegou no intervalo não veio pelo socket
  useEffect(
    () =>
      socket.onReconnected(() => {
        void queryClient.invalidateQueries({ queryKey: conversationQueryKey(conversationId) })
        void queryClient.invalidateQueries({ queryKey: conversationMessagesQueryKey(conversationId) })
      }),
    [socket, queryClient, conversationId],
  )

  // Lida: ao abrir e a cada mensagem que chega com a tela visível
  const markRead = useMutation({
    mutationFn: () => chatApi.markConversationRead(conversationId),
    onSuccess: (result) => {
      queryClient.setQueryData<Conversation>(conversationQueryKey(conversationId), (old) =>
        old ? { ...old, myLastReadAt: result.readAt, unreadCount: 0 } : old,
      )
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
    },
  })
  // `mutate` do TanStack Query é estável: dá para depender dele sem ref
  const mutateRead = markRead.mutate
  const readTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const scheduleRead = useCallback(() => {
    if (document.visibilityState !== 'visible') return
    if (readTimer.current) clearTimeout(readTimer.current)
    readTimer.current = setTimeout(() => mutateRead(), 250)
  }, [mutateRead])
  useEffect(() => {
    scheduleRead()
    const onVisible = () => scheduleRead()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      if (readTimer.current) clearTimeout(readTimer.current)
    }
  }, [conversationId, scheduleRead])

  // Rolagem: embaixo ao abrir e quando chega mensagem estando perto do fim; ao carregar as antigas, fica no mesmo lugar
  const listRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)
  const pendingOlder = useRef<{ height: number; top: number } | null>(null)
  const firstPage = messages.data?.pages[0]
  const pageCount = messages.data?.pages.length ?? 0
  const lastId = firstPage?.items[firstPage.items.length - 1]?.id
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    if (pendingOlder.current) {
      list.scrollTop = pendingOlder.current.top + (list.scrollHeight - pendingOlder.current.height)
      pendingOlder.current = null
      return
    }
    if (stickToBottom.current) list.scrollTop = list.scrollHeight
  }, [lastId, pageCount, conversationId])

  const loadOlder = useCallback(() => {
    const list = listRef.current
    if (!list || !messages.hasNextPage || messages.isFetchingNextPage) return
    pendingOlder.current = { height: list.scrollHeight, top: list.scrollTop }
    void messages.fetchNextPage()
  }, [messages])

  function onScroll() {
    const list = listRef.current
    if (!list) return
    stickToBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_BOTTOM_PX
    if (list.scrollTop < 40) loadOlder()
  }

  // Eventos do hub desta conversa (o cache do histórico e o "lida" do outro já são atualizados pelo ChatSocketProvider;
  // aqui ficam só os efeitos de tela: marcar lida e o "digitando…")
  const [typingUntil, setTypingUntil] = useState(0)
  useChatEvent(
    'MessageReceived',
    useCallback(
      (event) => {
        if (event.conversationId !== conversationId || event.message.senderId === myId) return
        setTypingUntil(0)
        scheduleRead()
      },
      [conversationId, myId, scheduleRead],
    ),
  )
  useChatEvent(
    'Typing',
    useCallback(
      (event) => {
        if (event.conversationId === conversationId && event.userId !== myId) setTypingUntil(Date.now() + TYPING_SHOWN_MS)
      },
      [conversationId, myId],
    ),
  )
  useEffect(() => {
    if (!typingUntil) return
    const delay = Math.max(0, typingUntil - Date.now())
    const timer = setTimeout(() => setTypingUntil(0), delay)
    return () => clearTimeout(timer)
  }, [typingUntil])

  // Enviar
  const [draft, setDraft] = useState('')
  const [closedBySend, setClosedBySend] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const send = useMutation({
    mutationFn: (body: string) => chatApi.sendMessage(conversationId, body),
    onSuccess: (message) => {
      queryClient.setQueryData<Pages>(conversationMessagesQueryKey(conversationId), (old) => appendMessage(old, message))
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
      stickToBottom.current = true
      setDraft('')
      const el = textareaRef.current
      if (el) {
        el.style.height = 'auto'
        el.focus()
      }
    },
    onError: (error) => {
      if (errorStatus(error) === 404) toast.error('Esta conversa não está mais disponível.')
      else if (errorCode(error) === CONVERSATION_CLOSED) {
        // A regra de quem pode deixou de valer (amizade desfeita, privacidade mudou, pedido fechado): a caixa fecha com o motivo
        const reason = errorMessage(error) ?? CLOSED_FALLBACK
        setClosedBySend(reason)
        toast.error(reason)
      } else toast.error(errorMessage(error) ?? 'Não foi possível enviar a mensagem.')
    },
  })
  // Conversa encerrada: pelo 400 do envio (acima), ou já ao abrir (a API diz se ainda dá para falar com a conta — só nas diretas)
  const otherId = conversation.data?.other.id
  const canStillTalk = useQuery({
    queryKey: canMessageQueryKey(otherId ?? ''),
    queryFn: () => chatApi.canMessage(otherId!),
    enabled: !!otherId && conversation.data?.type === 'Direct' && conversation.data.other.isActive,
    staleTime: 30_000,
  })
  const closedReason = closedBySend ?? (canStillTalk.data && !canStillTalk.data.canOpen && canStillTalk.data.reason ? canStillTalk.data.reason : null)
  function submit(e?: FormEvent) {
    e?.preventDefault()
    const text = draft.trim()
    if (!text || send.isPending || closedReason) return
    send.mutate(text)
  }
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !COARSE_POINTER && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }
  function onDraftChange(value: string) {
    setDraft(value.slice(0, MESSAGE_MAX_LENGTH))
    const el = textareaRef.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = `${Math.min(el.scrollHeight, 160)}px`
    }
    if (value.trim()) socket.typing(conversationId)
  }

  // Apagar, denunciar, bloquear
  const [deleting, setDeleting] = useState<ChatMessage | null>(null)
  const [reporting, setReporting] = useState<{ messageId: string | null } | null>(null)
  const [blocking, setBlocking] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuBox = useRef<HTMLDivElement>(null)
  const actions = useFriendshipActions()
  const remove = useMutation({
    mutationFn: (message: ChatMessage) => chatApi.deleteMessage(message.id),
    onSuccess: (_r, message) => {
      queryClient.setQueryData<Pages>(conversationMessagesQueryKey(conversationId), (old) => markDeleted(old, message.id, new Date().toISOString()))
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
      toast.success('Mensagem apagada.')
    },
    onError: (error) => toast.error(errorMessage(error) ?? 'Não foi possível apagar a mensagem.'),
    onSettled: () => setDeleting(null),
  })
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: PointerEvent) => {
      if (menuBox.current && !menuBox.current.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const other = conversation.data?.other
  const otherName = other?.displayName ?? 'este jogador'
  const otherLastReadAt = conversation.data?.otherLastReadAt ?? null
  const otherLastRead = otherLastReadAt ? new Date(otherLastReadAt).getTime() : 0
  const items = messages.data ? [...messages.data.pages].reverse().flatMap((p) => p.items) : []
  const typing = typingUntil > 0

  if (notFound) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center" data-conversation-state="not-found">
        <h2 className="text-lg font-bold text-text-primary">Conversa não encontrada</h2>
        <p className="max-w-sm text-sm text-text-secondary">Ela pode ter sido encerrada por um bloqueio, ou o endereço está errado.</p>
        <Link to={ROUTES.MESSAGES} className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-border-input bg-bg-card px-3 text-sm font-medium text-text-primary hover:bg-bg-tertiary">
          <ChevronLeft className="h-4 w-4" aria-hidden />
          Voltar às mensagens
        </Link>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col" data-conversation-pane={conversationId}>
      {/* Cabeçalho */}
      <header className="flex shrink-0 items-center gap-2 border-b border-border-default bg-bg-card px-2 py-2 sm:px-3">
        <Link
          to={ROUTES.MESSAGES}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-text-secondary hover:bg-bg-tertiary hover:text-text-primary lg:hidden"
          aria-label="Voltar às conversas"
          data-conversation-back
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </Link>
        {other ? (
          <>
            <Link to={playerProfilePath(other.handle)} className="shrink-0" aria-label={`Perfil de ${other.displayName}`}>
              <Avatar src={other.photoUrl} name={other.displayName} size="md" />
            </Link>
            <div className="min-w-0 flex-1">
              <Link to={playerProfilePath(other.handle)} className="block truncate font-semibold text-text-primary hover:underline" data-conversation-other>
                {other.displayName}
              </Link>
              <p className="truncate text-xs text-text-secondary" aria-live="polite" data-conversation-status={typing ? 'typing' : 'idle'}>
                {typing ? (
                  <span className="text-accent-blue">digitando…</span>
                ) : conversation.data?.type === 'TournamentRequest' ? (
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="h-3 w-3" aria-hidden />
                    Pedido de vaga · {conversation.data.tournamentName ?? 'torneio'}
                  </span>
                ) : (
                  `@${other.handle}`
                )}
              </p>
            </div>
          </>
        ) : (
          <div className="min-w-0 flex-1">
            <div className="h-4 w-32 animate-pulse rounded bg-bg-tertiary" />
          </div>
        )}
        <div ref={menuBox} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Mais ações"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue"
            data-conversation-menu
          >
            <MoreVertical className="h-5 w-5" aria-hidden />
          </button>
          {menuOpen && other && (
            <div role="menu" aria-label="Ações da conversa" className="absolute right-0 top-full z-40 mt-1 w-56 rounded-xl border border-border-default bg-bg-secondary p-1 shadow-lg">
              <Link
                to={playerProfilePath(other.handle)}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-text-primary transition-colors hover:bg-bg-tertiary"
                data-conversation-profile
              >
                <UserRound className="h-4 w-4 text-text-secondary" aria-hidden />
                Abrir o perfil
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  setReporting({ messageId: null })
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-text-primary transition-colors hover:bg-bg-tertiary"
                data-conversation-report
              >
                <Flag className="h-4 w-4 text-text-secondary" aria-hidden />
                Denunciar conversa
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  setBlocking(true)
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-accent-red-deep transition-colors hover:bg-accent-red-soft"
                data-conversation-block
              >
                <Ban className="h-4 w-4" aria-hidden />
                Bloquear
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Histórico */}
      <div ref={listRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-bg-primary px-3 py-3" data-conversation-messages>
        {messages.isLoading && (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-text-secondary" aria-label="Carregando" />
          </div>
        )}
        {messages.isError && !messages.data && (
          <div className="py-8 text-center">
            <p className="text-sm text-text-primary">Não foi possível carregar as mensagens.</p>
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => void messages.refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}
        {messages.hasNextPage && (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              onClick={loadOlder}
              disabled={messages.isFetchingNextPage}
              className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-border-input bg-bg-card px-3 text-xs font-medium text-text-secondary hover:bg-bg-tertiary disabled:opacity-60"
              data-conversation-load-older
            >
              {messages.isFetchingNextPage && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
              Mensagens anteriores
            </button>
          </div>
        )}
        {messages.data && items.length === 0 && (
          <p className="py-10 text-center text-sm text-text-secondary" data-conversation-empty>
            Diga oi para {otherName}. Só vocês dois veem esta conversa.
          </p>
        )}
        <ol className="flex flex-col gap-1.5">
          {items.map((m, i) => {
            const prev = items[i - 1]
            const newDay = !prev || dayKey(prev.sentAt) !== dayKey(m.sentAt)
            const mine = m.senderId === myId
            return (
              <MessageGroup key={m.id} divider={newDay ? dayDivider(m.sentAt) : null}>
                <MessageBubble
                  message={m}
                  mine={mine}
                  read={mine && otherLastRead >= new Date(m.sentAt).getTime()}
                  onDelete={(msg) => setDeleting(msg)}
                  onReport={(msg) => setReporting({ messageId: msg.id })}
                />
              </MessageGroup>
            )
          })}
        </ol>
      </div>

      {/* Envio */}
      {closedReason && (
        <p role="status" className="shrink-0 border-t border-border-default bg-bg-secondary px-3 py-2 text-center text-xs text-text-secondary" data-conversation-closed>
          {closedReason}
        </p>
      )}
      <form onSubmit={submit} className="flex shrink-0 items-end gap-2 border-t border-border-default bg-bg-card px-2 py-2 sm:px-3" data-conversation-composer>
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder={closedReason ? 'Conversa encerrada' : other && !other.isActive ? 'Esta conta não está mais ativa.' : 'Escreva uma mensagem'}
          disabled={!!closedReason || (!!other && !other.isActive)}
          aria-label="Mensagem"
          className={cn(
            'min-h-[44px] max-h-40 flex-1 resize-none rounded-xl border border-border-input bg-bg-input px-3 py-2.5 text-sm text-text-primary',
            'placeholder:text-text-muted focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-border-focus disabled:opacity-50',
          )}
          data-conversation-input
        />
        <Button type="submit" size="md" className="min-w-[44px] px-3" disabled={!draft.trim() || !!closedReason || (!!other && !other.isActive)} loading={send.isPending} aria-label="Enviar" data-conversation-send>
          <SendHorizontal className="h-5 w-5" aria-hidden />
        </Button>
      </form>

      <ConfirmDialog
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting)}
        title="Apagar mensagem"
        message={`A mensagem some para vocês dois e fica “${'Mensagem apagada'}” no lugar. ${otherName} pode já ter lido.`}
        confirmLabel="Apagar"
        variant="danger"
        loading={remove.isPending}
      />
      <ReportDialog
        isOpen={!!reporting}
        onClose={() => setReporting(null)}
        conversationId={conversationId}
        messageId={reporting?.messageId ?? null}
        otherName={otherName}
      />
      <ConfirmDialog
        isOpen={blocking}
        onClose={() => setBlocking(false)}
        onConfirm={() => {
          if (!other) return
          actions.block.mutate(
            { handle: other.handle, displayName: other.displayName },
            {
              onSuccess: () => {
                void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
                navigate(ROUTES.MESSAGES, { replace: true })
              },
              onSettled: () => setBlocking(false),
            },
          )
        }}
        title={`Bloquear ${otherName}?`}
        message="Esta conversa some para vocês dois e nenhum manda mais mensagem ao outro. Vocês deixam de ver o perfil um do outro e a amizade acaba. Ele não é avisado. Só você pode desbloquear, em Meu perfil › Privacidade."
        confirmLabel="Bloquear"
        variant="danger"
        loading={actions.block.isPending}
      />
    </div>
  )
}

function MessageGroup({ divider, children }: { divider: string | null; children: React.ReactNode }) {
  return (
    <>
      {divider && (
        <li className="my-2 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wide text-text-secondary" aria-hidden data-day-divider>
          <span className="h-px flex-1 bg-border-default" />
          {divider}
          <span className="h-px flex-1 bg-border-default" />
        </li>
      )}
      {children}
    </>
  )
}
