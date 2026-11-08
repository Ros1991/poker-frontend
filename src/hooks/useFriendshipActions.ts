import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import * as friendsApi from '../api/friends.api'
import { BLOCKS_QUERY_KEY, FRIENDS_QUERY_KEY, FRIEND_REQUESTS_QUERY_KEY } from '../api/friends.api'
import { PLAYED_WITH_QUERY_KEY, PLAYER_PROFILE_QUERY_KEY } from '../api/players.api'
import { errorMessage, errorStatus } from '../utils/httpErrors'

/**
 * As ações de amizade (SPEC-20261108-1637) num lugar só — pedir, aceitar, recusar, cancelar, desfazer, bloquear e
 * desbloquear —, cada uma com o toast e a invalidação das consultas que mudam (amigos, pedidos, "jogou com você",
 * perfil e bloqueios). Quem usa: o perfil público, a lista /amigos, o bloco do Início e a seção Privacidade.
 */
export function useFriendshipActions() {
  const queryClient = useQueryClient()

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: FRIENDS_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: FRIEND_REQUESTS_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: PLAYED_WITH_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: PLAYER_PROFILE_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: BLOCKS_QUERY_KEY })
  }

  const fail = (fallback: string) => (error: unknown) => {
    toast.error(errorMessage(error) ?? fallback)
    // 400/404: o estado no servidor já mudou (o outro respondeu, bloqueou…): as listas acompanham
    refresh()
  }

  const request = useMutation({
    mutationFn: ({ handle }: { handle: string; displayName: string }) => friendsApi.requestFriendship(handle),
    onSuccess: (result, { displayName }) => {
      toast.success(
        result.becameFriends
          ? `${displayName} já tinha pedido a sua amizade: vocês agora são amigos.`
          : `Pedido enviado para ${displayName}.`,
      )
      refresh()
    },
    onError: (error) => {
      if (errorStatus(error) === 404) toast.error('Jogador não encontrado.')
      else toast.error(errorMessage(error) ?? 'Não foi possível enviar o pedido de amizade.')
      refresh()
    },
  })

  const accept = useMutation({
    mutationFn: ({ id }: { id: string; displayName: string }) => friendsApi.acceptFriendRequest(id),
    onSuccess: (_result, { displayName }) => {
      toast.success(`Você e ${displayName} agora são amigos.`)
      refresh()
    },
    onError: fail('Não foi possível aceitar o pedido.'),
  })

  const decline = useMutation({
    mutationFn: ({ id }: { id: string; displayName: string }) => friendsApi.declineFriendRequest(id),
    onSuccess: (_result, { displayName }) => {
      toast.success(`Pedido de ${displayName} recusado. Ele não é avisado.`)
      refresh()
    },
    onError: fail('Não foi possível recusar o pedido.'),
  })

  const cancel = useMutation({
    mutationFn: ({ id }: { id: string; displayName: string }) => friendsApi.cancelFriendRequest(id),
    onSuccess: (_result, { displayName }) => {
      toast.success(`Pedido para ${displayName} cancelado.`)
      refresh()
    },
    onError: fail('Não foi possível cancelar o pedido.'),
  })

  const remove = useMutation({
    mutationFn: ({ userId }: { userId: string; displayName: string }) => friendsApi.removeFriend(userId),
    onSuccess: (_result, { displayName }) => {
      toast.success(`Você e ${displayName} não são mais amigos.`)
      refresh()
    },
    onError: fail('Não foi possível desfazer a amizade.'),
  })

  const block = useMutation({
    mutationFn: ({ handle }: { handle: string; displayName: string }) => friendsApi.blockUser(handle),
    onSuccess: (_result, { displayName }) => {
      toast.success(`${displayName} bloqueado. Vocês não se veem mais no site.`)
      refresh()
    },
    onError: fail('Não foi possível bloquear.'),
  })

  const unblock = useMutation({
    mutationFn: ({ handle }: { handle: string; displayName: string }) => friendsApi.unblockUser(handle),
    onSuccess: (_result, { displayName }) => {
      toast.success(`${displayName} desbloqueado.`)
      refresh()
    },
    onError: fail('Não foi possível desbloquear.'),
  })

  const busy =
    request.isPending || accept.isPending || decline.isPending || cancel.isPending || remove.isPending || block.isPending || unblock.isPending

  return { request, accept, decline, cancel, remove, block, unblock, busy, refresh }
}
