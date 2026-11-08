import type { AccountNotification } from '../../types/notification.types'

// Agrupamento por dia da lista do sino (SPEC-20261108-1635) — fora do componente para o Fast Refresh e para a suíte.

const DAY_FORMAT = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' })
const DAY_YEAR_FORMAT = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** "Hoje", "Ontem" ou "3 de novembro" (com o ano quando não é o atual) */
export function dayLabel(iso: string, now = new Date()): string {
  const date = new Date(iso)
  const diffDays = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000)
  if (diffDays === 0) return 'Hoje'
  if (diffDays === 1) return 'Ontem'
  return (date.getFullYear() === now.getFullYear() ? DAY_FORMAT : DAY_YEAR_FORMAT).format(date)
}

export interface NotificationDayGroup {
  key: string
  label: string
  items: AccountNotification[]
}

/** Agrupa por dia (a lista já vem da mais recente para a mais antiga) */
export function groupByDay(items: AccountNotification[], now = new Date()): NotificationDayGroup[] {
  const groups: NotificationDayGroup[] = []
  for (const item of items) {
    const key = String(startOfDay(new Date(item.createdAt)))
    const last = groups[groups.length - 1]
    if (last && last.key === key) last.items.push(item)
    else groups.push({ key, label: dayLabel(item.createdAt, now), items: [item] })
  }
  return groups
}
