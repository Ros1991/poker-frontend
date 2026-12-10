// Notificações da conta (SPEC-20261108-1635): espelho dos DTOs de me/notifications* (NotificationResponses.cs).

/** Nome do `NotificationKind` do backend. Os tipos de mensagem e vaga chegam nas SPECs seguintes. */
export type NotificationKind =
  | 'TournamentStarted'
  | 'TournamentFinished'
  | 'ResultPublished'
  | 'TournamentInvite'
  | 'PlayerLinkRequested'
  | 'PlayerLinkAnswered'
  | 'AddressIncomplete'
  // Amigos (SPEC-20261108-1637): pedido recebido (→ /amigos?aba=pedidos) e pedido aceito (→ o perfil de quem aceitou)
  | 'FriendRequestReceived'
  | 'FriendRequestAccepted'
  // Mensagens (SPEC-20261108-1638): mensagem nova numa conversa fechada (→ /mensagens/:id); uma não lida por conversa
  | 'MessageReceived'
  // Pedido de vaga em torneio público (SPEC-20261108-1639): recebido (organizador → painel), aprovado/recusado/na
  // espera/promovido (interessado → Meus torneios › Próximos) e o lembrete do dia
  | 'JoinRequestReceived'
  | 'JoinRequestApproved'
  | 'JoinRequestDeclined'
  | 'JoinRequestWaitlisted'
  | 'JoinRequestPromoted'
  | 'TournamentReminder'
  // Final da temporada (SPEC-20261210-1358): final marcado (→ /r/:slug) e "você está classificado para o final"
  | 'SeasonFinalScheduled'
  | 'SeasonFinalQualified'
  // Satélite do final (SPEC-20261210-1359): "<satélite> enviou R$ Z para o final" (→ /meus-torneios/:finalId)
  | 'SatelliteTransferred'
  // Revisão da SPEC-20261210-1400: ao organizador, vagas não usadas entraram na premiação do final depois da confirmação
  // (→ painel do final)
  | 'PrizesOutOfSync'

/** Um item do sino (`GET me/notifications`). */
export interface AccountNotification {
  id: string
  kind: NotificationKind | string
  title: string
  body: string
  /** Caminho relativo do site (null = só informativo) */
  link: string | null
  createdAt: string
  readAt: string | null
}

export interface NotificationList {
  /** As 20 últimas, mais recente primeiro */
  items: AccountNotification[]
  unreadCount: number
}

/** Evento `NotificationCreated` do hub (grupo `user_{id}`): a notificação nova + quantas não lidas ficaram. */
export interface NotificationCreatedEvent extends AccountNotification {
  unreadCount: number
}

/** `POST me/notifications/{id}/read` e `read-all`. */
export interface NotificationReadResult {
  unreadCount: number
  marked: number
}

/** `GET/PUT me/notification-preferences`. */
export interface NotificationPreferences {
  /** E-mail resumo (no máximo um por hora, só com não lidas) */
  notifyByEmail: boolean
  /** Torneio começou, resultado, convite */
  notifyTournament: boolean
  /** Pedidos de vínculo e avisos do clube */
  notifyRequests: boolean
  /** Amigos e mensagens */
  notifySocial: boolean
}
