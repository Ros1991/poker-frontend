/**
 * Mensagens 1 para 1 e denúncias (SPEC-20261108-1638): sempre da conta logada (qualquer papel); token de dealer recebe
 * 403. Enviar, ler e apagar são REST; o tempo real chega pelo `ChatHub` (`useChatSocket`). 404 = conversa inexistente, de
 * outra conta OU bloqueio em qualquer direção (a API não distingue); 429 = 60 mensagens/hora ou 20 conversas novas/dia.
 */
import apiClient from './client'
import type { PaginatedResponse } from '../types/common.types'
import type {
  AdminReport,
  AdminReportStatusFilter,
  CanMessage,
  Conversation,
  ConversationReadResult,
  CreateReportRequest,
  MessagePage,
  OpenConversationResult,
  ReportResult,
  UnreadConversations,
  ChatMessage,
} from '../types/chat.types'

export const CONVERSATIONS_QUERY_KEY = ['me', 'conversations'] as const
export const UNREAD_CONVERSATIONS_QUERY_KEY = ['me', 'conversations', 'unread-count'] as const
export const conversationQueryKey = (id: string) => ['conversation', id] as const
export const conversationMessagesQueryKey = (id: string) => ['conversation', id, 'messages'] as const
export const canMessageQueryKey = (userId: string) => ['me', 'conversations', 'with', userId] as const
export const ADMIN_REPORTS_QUERY_KEY = ['admin-reports'] as const

/** Tamanho da página do histórico (a API aceita até 100) */
export const MESSAGES_PAGE_SIZE = 50

export async function getConversations(): Promise<Conversation[]> {
  const response = await apiClient.get<Conversation[]>('/me/conversations')
  return response.data ?? []
}

export async function getUnreadConversations(): Promise<UnreadConversations> {
  const response = await apiClient.get<UnreadConversations>('/me/conversations/unread-count')
  return response.data
}

/** Pode abrir conversa com a conta? Sem criar nada. */
export async function canMessage(userId: string): Promise<CanMessage> {
  const response = await apiClient.get<CanMessage>(`/me/conversations/with/${userId}`)
  return response.data
}

/** Abre (ou devolve) a conversa direta. 400 com a mensagem quando a regra não deixa; 404 conta inexistente/bloqueio. */
export async function openConversation(userId: string): Promise<OpenConversationResult> {
  const response = await apiClient.post<OpenConversationResult>('/conversations', { userId })
  return response.data
}

/** Conversa do pedido de vaga (SPEC-20261108-1639). */
export async function openTournamentRequestConversation(tournamentRequestId: string): Promise<OpenConversationResult> {
  const response = await apiClient.post<OpenConversationResult>('/conversations', { tournamentRequestId })
  return response.data
}

export async function getConversation(id: string): Promise<Conversation> {
  const response = await apiClient.get<Conversation>(`/conversations/${id}`)
  return response.data
}

/** As `limit` mais recentes antes de `before` (ISO), em ordem cronológica. */
export async function getMessages(id: string, before?: string | null, limit = MESSAGES_PAGE_SIZE): Promise<MessagePage> {
  const response = await apiClient.get<MessagePage>(`/conversations/${id}/messages`, {
    params: { before: before ?? undefined, limit },
  })
  return response.data
}

export async function sendMessage(id: string, body: string): Promise<ChatMessage> {
  const response = await apiClient.post<ChatMessage>(`/conversations/${id}/messages`, { body })
  return response.data
}

export async function markConversationRead(id: string): Promise<ConversationReadResult> {
  const response = await apiClient.post<ConversationReadResult>(`/conversations/${id}/read`)
  return response.data
}

/** Só quem enviou apaga; vira "mensagem apagada" para os dois. */
export async function deleteMessage(id: string): Promise<void> {
  await apiClient.delete(`/messages/${id}`)
}

export async function createReport(data: CreateReportRequest): Promise<ReportResult> {
  const response = await apiClient.post<ReportResult>('/reports', data)
  return response.data
}

/** Administração (só Admin): denúncias por situação, mais recentes primeiro. */
export async function getAdminReports(
  params: { status?: AdminReportStatusFilter; page?: number; pageSize?: number } = {},
): Promise<PaginatedResponse<AdminReport>> {
  const response = await apiClient.get<PaginatedResponse<AdminReport>>('/admin/reports', {
    params: { status: params.status ?? 'open', page: params.page ?? 1, pageSize: params.pageSize ?? 20 },
  })
  return response.data
}

export async function reviewReport(id: string): Promise<AdminReport> {
  const response = await apiClient.post<AdminReport>(`/admin/reports/${id}/review`)
  return response.data
}
