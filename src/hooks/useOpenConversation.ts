import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import * as chatApi from '../api/chat.api'
import { CONVERSATIONS_QUERY_KEY } from '../api/chat.api'
import { conversationPath } from '../constants/routes'
import { errorMessage, errorStatus } from '../utils/httpErrors'

/**
 * "Enviar mensagem" (SPEC-20261108-1638), no perfil e na lista de amigos: abre (ou reaproveita) a conversa direta com a
 * conta e vai para ela. 400 (a privacidade de quem recebe não deixa) e 429 (20 conversas novas no dia) mostram a mensagem
 * da API; 404 = conta inexistente ou bloqueio.
 */
export function useOpenConversation() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId }: { userId: string; displayName?: string }) => chatApi.openConversation(userId),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_QUERY_KEY, exact: true })
      navigate(conversationPath(result.conversation.id))
    },
    onError: (error) => {
      if (errorStatus(error) === 404) toast.error('Jogador não encontrado.')
      else toast.error(errorMessage(error) ?? 'Não foi possível abrir a conversa.')
    },
  })
}
