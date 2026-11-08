/**
 * Notificações da conta (SPEC-20261108-1635): o sino do cabeçalho e as preferências do Meu perfil, sempre da conta
 * logada (`me/notifications*`, sessão do usuário; token de dealer recebe 403). O tempo real vem pelo `useAccountSocket`.
 */
import apiClient from './client'
import type {
  NotificationList,
  NotificationPreferences,
  NotificationReadResult,
} from '../types/notification.types'

export const NOTIFICATIONS_QUERY_KEY = ['me', 'notifications'] as const
export const NOTIFICATION_PREFERENCES_QUERY_KEY = ['me', 'notification-preferences'] as const

export async function getNotifications(): Promise<NotificationList> {
  const response = await apiClient.get<NotificationList>('/me/notifications')
  return response.data
}

/** Idempotente; 404 se a notificação não é desta conta. */
export async function markNotificationRead(id: string): Promise<NotificationReadResult> {
  const response = await apiClient.post<NotificationReadResult>(`/me/notifications/${id}/read`)
  return response.data
}

export async function markAllNotificationsRead(): Promise<NotificationReadResult> {
  const response = await apiClient.post<NotificationReadResult>('/me/notifications/read-all')
  return response.data
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  const response = await apiClient.get<NotificationPreferences>('/me/notification-preferences')
  return response.data
}

/** Campo ausente não mexe; devolve como ficaram. */
export async function updateNotificationPreferences(
  data: Partial<NotificationPreferences>,
): Promise<NotificationPreferences> {
  const response = await apiClient.put<NotificationPreferences>('/me/notification-preferences', data)
  return response.data
}
