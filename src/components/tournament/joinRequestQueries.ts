import type { QueryClient } from '@tanstack/react-query'
import { JOIN_REQUESTS_KEY, RESERVATIONS_KEY } from '../../api/joinRequests.api'
import { INICIO_QUERY_KEY } from '../../api/inicio.api'

/** Invalida o que muda com um pedido de vaga decidido (SPEC-20261108-1639): a lista do painel, a fila Reservas, o Início e as inscrições */
export function invalidateJoinRequests(queryClient: QueryClient, tournamentId: string) {
  void queryClient.invalidateQueries({ queryKey: JOIN_REQUESTS_KEY(tournamentId) })
  void queryClient.invalidateQueries({ queryKey: RESERVATIONS_KEY(tournamentId) })
  void queryClient.invalidateQueries({ queryKey: INICIO_QUERY_KEY })
  void queryClient.invalidateQueries({ queryKey: ['entries', tournamentId] })
  void queryClient.invalidateQueries({ queryKey: ['availablePlayers', tournamentId] })
}
