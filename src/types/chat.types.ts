/**
 * Mensagens 1 para 1 e denúncias (SPEC-20261108-1638): espelho de `ChatResponses.cs` (`me/conversations*`,
 * `conversations/{id}*`, `messages/{id}`, `reports`, `admin/reports`) e dos eventos do `ChatHub` (`/hubs/chat`). Mesma
 * regra do perfil público: da outra pessoa chegam só id, handle, apelido (ou primeiro nome) e foto. A Administração
 * (`AdminReport`) é a exceção: vê o nome completo de quem denunciou e do denunciado.
 */

export type ConversationType = 'Direct' | 'TournamentRequest'

/** A outra conta de uma conversa */
export interface ChatUser {
  id: string
  handle: string
  /** Apelido; sem apelido, o primeiro nome; conta excluída: "Conta excluída" */
  displayName: string
  photoUrl: string | null
  /** Falso para conta desativada ou excluída (dá para ler, não para mandar) */
  isActive: boolean
}

/** Uma mensagem; apagada pelo autor → `isDeleted` e `body` nulo ("mensagem apagada") */
export interface ChatMessage {
  id: string
  conversationId: string
  senderId: string
  body: string | null
  sentAt: string
  isDeleted: boolean
  deletedAt: string | null
}

/** Uma conversa da conta (`GET me/conversations`, `GET conversations/{id}`) */
export interface Conversation {
  id: string
  type: ConversationType
  tournamentId: string | null
  tournamentName: string | null
  other: ChatUser
  lastMessage: ChatMessage | null
  lastMessageAt: string | null
  /** Mensagens da outra conta depois de `myLastReadAt` */
  unreadCount: number
  myLastReadAt: string | null
  /** Até quando a outra conta leu (o "lida ✓✓" das suas mensagens) */
  otherLastReadAt: string | null
  createdAt: string
}

/** `POST conversations` */
export interface OpenConversationResult {
  conversation: Conversation
  /** A conversa acabou de ser criada */
  created: boolean
}

/**
 * `GET me/conversations/with/{userId}`: o botão "Enviar mensagem" do perfil e a caixa de envio da conversa. Conversa
 * existente com a regra já inválida (amizade desfeita, privacidade mudou) vem com `canOpen false`, o `conversationId` e
 * o motivo de conversa encerrada.
 */
export interface CanMessage {
  canOpen: boolean
  conversationId: string | null
  /** Por que não pode (privacidade de quem recebe — genérico quando o perfil dele é privado para você); null quando pode */
  reason: string | null
}

/** `GET conversations/{id}/messages?before=&limit=`: em ordem cronológica */
export interface MessagePage {
  items: ChatMessage[]
  /** Há mensagens mais antigas antes da primeira desta página */
  hasMore: boolean
}

/** `POST conversations/{id}/read` */
export interface ConversationReadResult {
  readAt: string
  unreadConversations: number
}

export interface UnreadConversations {
  /** Conversas com mensagem não lida */
  count: number
}

/** Motivo da denúncia (lista fixa do backend) */
export type ReportReason = 'Spam' | 'Harassment' | 'Scam' | 'Inappropriate' | 'Other'

export type ReportStatus = 'Open' | 'Reviewed'

/** `POST reports`: a mensagem OU a conversa */
export interface CreateReportRequest {
  conversationId?: string
  messageId?: string
  reason: ReportReason
  details?: string
}

export interface ReportResult {
  id: string
  status: ReportStatus
  createdAt: string
}

/** Uma conta na denúncia (Administração: nome completo) */
export interface AdminReportUser {
  id: string
  fullName: string
  handle: string
  photoUrl: string | null
  isActive: boolean
}

/** `GET admin/reports` */
export interface AdminReport {
  id: string
  reason: ReportReason | string
  details: string | null
  /** Cópia do texto no momento da denúncia */
  reportedText: string | null
  conversationId: string | null
  messageId: string | null
  status: ReportStatus
  createdAt: string
  reviewedAt: string | null
  reviewedByName: string | null
  reporter: AdminReportUser
  reported: AdminReportUser
}

export type AdminReportStatusFilter = 'open' | 'reviewed' | 'all'

// ---------------------------------------------------------------- eventos do ChatHub (grupo user_{id})

/** `MessageReceived`: mensagem nova numa conversa da conta (vai também ao remetente, para as outras abas dele) */
export interface MessageReceivedEvent {
  conversationId: string
  message: ChatMessage
  /** Conversas com não lida de QUEM RECEBE o evento */
  unreadConversations: number
}

/** `MessageRead`: `userId` leu a conversa até `readAt` */
export interface MessageReadEvent {
  conversationId: string
  userId: string
  readAt: string
  /** Conversas com não lida de QUEM RECEBE o evento */
  unreadConversations: number
}

/** `MessageDeleted`: quem enviou apagou a mensagem */
export interface MessageDeletedEvent {
  conversationId: string
  messageId: string
}

/** `Typing`: a outra conta está digitando */
export interface TypingEvent {
  conversationId: string
  userId: string
}

export interface ChatSocketEvents {
  MessageReceived: MessageReceivedEvent
  MessageRead: MessageReadEvent
  MessageDeleted: MessageDeletedEvent
  Typing: TypingEvent
}
