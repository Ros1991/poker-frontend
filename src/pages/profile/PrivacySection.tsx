import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import * as meApi from '../../api/me.api'
import { PLAYED_WITH_QUERY_KEY } from '../../api/players.api'
import { Select } from '../../components/ui/Select'
import { Switch } from '../../components/ui/Switch'
import type { FriendRequestsFrom, MessagesFrom, Profile, ProfileVisibility, UpdatePrivacyRequest } from '../../types/profile.types'
import { errorMessage } from '../../utils/httpErrors'
import { BlockedUsersList } from './BlockedUsersList'
import { ProfileSection } from './ProfileSection'
import { FRIEND_REQUESTS_OPTIONS, MESSAGES_FROM_OPTIONS, PROFILE_VISIBILITY_OPTIONS } from './privacyOptions'
import { PROFILE_QUERY_KEY } from './profileFormat'

/**
 * Seção "Privacidade" do Meu perfil (SPEC-20261108-1636, D12): os quatro controles do plano mais o opt-in do WhatsApp
 * do organizador (revisão independente da onda 1), cada um salvando na hora (otimista; volta e avisa se falhar).
 * "Quem pode me pedir amizade" vale desde a SPEC-20261108-1637 (que também traz a lista de bloqueados, com Desbloquear);
 * mensagens ficam gravadas e passam a valer com a SPEC de mensagens — o texto diz isso.
 */
export function PrivacySection({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient()
  const update = useMutation({
    mutationFn: meApi.updatePrivacy,
    onMutate: async (patch: UpdatePrivacyRequest) => {
      await queryClient.cancelQueries({ queryKey: PROFILE_QUERY_KEY })
      const previous = queryClient.getQueryData<Profile>(PROFILE_QUERY_KEY)
      if (previous) queryClient.setQueryData(PROFILE_QUERY_KEY, { ...previous, ...patch })
      return { previous }
    },
    onError: (error, _patch, context) => {
      if (context?.previous) queryClient.setQueryData(PROFILE_QUERY_KEY, context.previous)
      toast.error(errorMessage(error) ?? 'Não foi possível salvar a privacidade. Tente de novo.')
    },
    onSuccess: (data) => {
      queryClient.setQueryData(PROFILE_QUERY_KEY, data)
      // "Jogou com você" do Início segue a opção
      void queryClient.invalidateQueries({ queryKey: PLAYED_WITH_QUERY_KEY })
    },
  })
  const busy = update.isPending

  return (
    <ProfileSection
      id="privacidade"
      icon={ShieldCheck}
      title="Privacidade"
      description="Você decide o que aparece para as outras pessoas. Os padrões são os mais reservados que ainda deixam a rede funcionar."
    >
      <ul role="list" className="divide-y divide-border-default" data-privacy-controls>
        <li className="flex flex-col gap-2 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0 sm:flex-1">
            <p id="privacidade-visibilidade" className="text-sm font-medium text-text-primary">
              Quem vê o meu perfil completo
            </p>
            <p className="mt-0.5 text-sm text-text-secondary">
              Cidade, bio, clubes em comum e números da temporada. Foto e apelido aparecem sempre para quem está logado.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <Select
              id="privacidade-visibilidade-select"
              aria-labelledby="privacidade-visibilidade"
              value={profile.profileVisibility}
              disabled={busy}
              options={PROFILE_VISIBILITY_OPTIONS}
              onChange={(e) => update.mutate({ profileVisibility: e.target.value as ProfileVisibility })}
              data-privacy="profileVisibility"
            />
          </div>
        </li>
        <li className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <p id="privacidade-jogou-com" className="text-sm font-medium text-text-primary">
              Aparecer em “Jogou com você”
            </p>
            <p className="mt-0.5 text-sm text-text-secondary">
              Quem jogou um torneio com você vê o seu perfil nas sugestões do Início — e você vê o de quem jogou com você.
              Desligado, nenhum dos dois acontece.
            </p>
          </div>
          <Switch
            checked={profile.showInPlayedWith}
            onChange={(next) => update.mutate({ showInPlayedWith: next })}
            labelledBy="privacidade-jogou-com"
            disabled={busy}
          />
        </li>
        <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0 sm:flex-1">
            <p id="privacidade-amizade" className="text-sm font-medium text-text-primary">
              Quem pode me pedir amizade
            </p>
            <p className="mt-0.5 text-sm text-text-secondary">
              Quem não puder pedir não vê o botão “Adicionar” no seu perfil. Pedido cruzado (vocês dois pedindo) vira amizade
              na hora.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <Select
              id="privacidade-amizade-select"
              aria-labelledby="privacidade-amizade"
              value={profile.friendRequestsFrom}
              disabled={busy}
              options={FRIEND_REQUESTS_OPTIONS}
              onChange={(e) => update.mutate({ friendRequestsFrom: e.target.value as FriendRequestsFrom })}
              data-privacy="friendRequestsFrom"
            />
          </div>
        </li>
        <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0 sm:flex-1">
            <p id="privacidade-mensagens" className="text-sm font-medium text-text-primary">
              Quem pode me mandar mensagem
            </p>
            <p className="mt-0.5 text-sm text-text-secondary">
              Só quem pode começa uma conversa com você em Mensagens. “Organizadores” são o dono e os administradores dos
              clubes em que você está cadastrado como jogador. Bloquear alguém encerra a conversa nos dois lados.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <Select
              id="privacidade-mensagens-select"
              aria-labelledby="privacidade-mensagens"
              value={profile.messagesFrom}
              disabled={busy}
              options={MESSAGES_FROM_OPTIONS}
              onChange={(e) => update.mutate({ messagesFrom: e.target.value as MessagesFrom })}
              data-privacy="messagesFrom"
            />
          </div>
        </li>
        {/* Opt-in do WhatsApp do organizador (revisão independente da onda 1): padrão desligado. Vale também para a página
            pública do torneio, mas só nos torneios em que quem gerencia ligou a porta da divulgação (revisão da 1639) */}
        <li className="flex items-center justify-between gap-4 py-3 last:pb-0">
          <div className="min-w-0">
            <p id="privacidade-whatsapp" className="text-sm font-medium text-text-primary">
              Mostrar meu WhatsApp aos jogadores dos meus torneios e, quando eu liberar na divulgação de um torneio público, na
              página pública dele
            </p>
            <p className="mt-0.5 text-sm text-text-secondary">
              Aparece como “Chamar o organizador” na área do jogador dos torneios que você cria (ou dos seus clubes) e, só nos
              torneios públicos em que você ligar “WhatsApp do organizador na página”, para quem abrir a página pública — sem
              login. Desligado, o botão não aparece em lugar nenhum.
            </p>
          </div>
          <Switch
            checked={profile.showWhatsappToPlayers}
            onChange={(next) => update.mutate({ showWhatsappToPlayers: next })}
            labelledBy="privacidade-whatsapp"
            disabled={busy}
          />
        </li>
      </ul>
      {/* Bloqueados (SPEC-20261108-1637): só quem bloqueou desbloqueia */}
      <BlockedUsersList />
    </ProfileSection>
  )
}
