import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import * as notificationsApi from '../../api/notifications.api'
import { NOTIFICATION_PREFERENCES_QUERY_KEY } from '../../api/notifications.api'
import { Button } from '../../components/ui/Button'
import { Switch } from '../../components/ui/Switch'
import { ProfileSection } from './ProfileSection'
import type { NotificationPreferences } from '../../types/notification.types'

interface PreferenceRow {
  key: keyof NotificationPreferences
  title: string
  description: string
}

const ROWS: readonly PreferenceRow[] = [
  {
    key: 'notifyByEmail',
    title: 'Receber por e-mail',
    description: 'Um resumo por hora, no máximo, com o que você ainda não viu no sino.',
  },
  {
    key: 'notifyTournament',
    title: 'Torneios',
    description: 'Quando um torneio em que você está inscrito começa, quando sai o resultado e convites.',
  },
  {
    key: 'notifyRequests',
    title: 'Pedidos e avisos',
    description: 'Pedidos de vínculo de jogadores e avisos do seu clube.',
  },
  {
    key: 'notifySocial',
    title: 'Social',
    description: 'Amigos e mensagens.',
  },
]

/**
 * Seção "Notificações" do Meu perfil (SPEC-20261108-1635): o e-mail resumo e as três categorias. Cada interruptor salva
 * na hora (otimista; volta e avisa se falhar). O e-mail resumo aponta para `/meu-perfil#notificacoes`.
 */
export function NotificationsSection() {
  const queryClient = useQueryClient()
  const { hash } = useLocation()
  const prefs = useQuery({
    queryKey: NOTIFICATION_PREFERENCES_QUERY_KEY,
    queryFn: notificationsApi.getNotificationPreferences,
    staleTime: 30_000,
  })

  const update = useMutation({
    mutationFn: notificationsApi.updateNotificationPreferences,
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATION_PREFERENCES_QUERY_KEY })
      const previous = queryClient.getQueryData<NotificationPreferences>(NOTIFICATION_PREFERENCES_QUERY_KEY)
      if (previous) queryClient.setQueryData(NOTIFICATION_PREFERENCES_QUERY_KEY, { ...previous, ...patch })
      return { previous }
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) queryClient.setQueryData(NOTIFICATION_PREFERENCES_QUERY_KEY, context.previous)
      toast.error('Não foi possível salvar a preferência. Tente de novo.')
    },
    onSuccess: (data) => {
      queryClient.setQueryData(NOTIFICATION_PREFERENCES_QUERY_KEY, data)
    },
  })

  // Link do e-mail resumo (#notificacoes): rola até a seção quando ela aparece
  useEffect(() => {
    if (hash !== '#notificacoes' || !prefs.data) return
    document.getElementById('notificacoes')?.scrollIntoView({ block: 'start' })
  }, [hash, prefs.data])

  return (
    <ProfileSection
      id="notificacoes"
      icon={Bell}
      title="Notificações"
      description="O sino do topo avisa sempre que algo acontece; aqui você escolhe o que entra e se quer o resumo por e-mail."
    >
      {prefs.isLoading && (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-6 w-6 animate-spin text-text-secondary" aria-label="Carregando" />
        </div>
      )}

      {prefs.isError && !prefs.data && (
        <div className="rounded-lg border border-accent-red/30 bg-accent-red-soft p-4 text-center">
          <p className="text-sm text-text-primary">Não foi possível carregar as preferências.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => void prefs.refetch()}>
            Tentar de novo
          </Button>
        </div>
      )}

      {prefs.data && (
        <ul role="list" className="divide-y divide-border-default">
          {ROWS.map((row) => {
            const labelId = `pref-${row.key}`
            return (
              <li key={row.key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p id={labelId} className="text-sm font-medium text-text-primary">
                    {row.title}
                  </p>
                  <p className="mt-0.5 text-sm text-text-secondary">{row.description}</p>
                </div>
                <Switch
                  checked={prefs.data[row.key]}
                  onChange={(next) => update.mutate({ [row.key]: next })}
                  labelledBy={labelId}
                  disabled={update.isPending}
                />
              </li>
            )
          })}
        </ul>
      )}
    </ProfileSection>
  )
}
