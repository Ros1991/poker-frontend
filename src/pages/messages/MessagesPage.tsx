import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { MessageCircle } from 'lucide-react'
import * as chatApi from '../../api/chat.api'
import { CONVERSATIONS_QUERY_KEY } from '../../api/chat.api'
import { useAuth } from '../../hooks/useAuth'
import { cn } from '../../utils/cn'
import { ConversationList } from './ConversationList'
import { ConversationPane } from './ConversationPane'

/**
 * /mensagens e /mensagens/:id (SPEC-20261108-1638). Computador (lg+): a lista à esquerda e a conversa à direita (sem
 * conversa, um convite para escolher). Celular: uma tela de cada vez — a lista em /mensagens e a conversa em tela cheia
 * em /mensagens/:id, com o voltar no cabeçalho dela. A lista recarrega a cada evento do hub (o provider invalida).
 */
export function MessagesPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const conversations = useQuery({
    queryKey: CONVERSATIONS_QUERY_KEY,
    queryFn: chatApi.getConversations,
    enabled: !!user?.id,
    refetchOnMount: 'always',
  })
  const activeId = id ?? null

  return (
    <div className="flex h-full min-h-0 flex-col" data-messages-page>
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-xl border border-border-default bg-bg-card shadow-sm">
        {/* Lista: no celular só sem conversa aberta */}
        <section
          aria-label="Conversas"
          className={cn(
            'flex min-h-0 w-full flex-col lg:w-80 lg:shrink-0 lg:border-r lg:border-border-default xl:w-96',
            activeId && 'hidden lg:flex',
          )}
          data-conversations-panel
        >
          <div className="flex shrink-0 items-center gap-2 border-b border-border-default px-4 py-3">
            <MessageCircle className="h-5 w-5 text-text-secondary" aria-hidden />
            <h1 className="text-lg font-bold text-text-primary">Mensagens</h1>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <ConversationList query={conversations} activeId={activeId} />
          </div>
        </section>

        {/* Conversa: no celular só com conversa aberta */}
        <section aria-label="Conversa" className={cn('min-h-0 min-w-0 flex-1', !activeId && 'hidden lg:block')} data-conversation-panel>
          {activeId ? (
            <ConversationPane key={activeId} conversationId={activeId} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-text-secondary" data-conversation-placeholder>
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-bg-tertiary" aria-hidden>
                <MessageCircle className="h-7 w-7" />
              </span>
              <p className="text-sm">Escolha uma conversa ao lado, ou abra o perfil de um amigo e toque em Enviar mensagem.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
