/**
 * Página "Meu perfil" (`/meu-perfil`, SPEC-20261023-1211; pesquisa §11).
 *
 * Seções: Foto e dados (nome, apelido, WhatsApp — o cabeçalho reflete na hora), E-mail (só leitura), Senha (trocar,
 * ou definir pelo link do e-mail na conta só-Google), Segurança (biometria/passkeys — SPEC-20261210-1401), Contas conectadas (Google), Aparelhos conectados, Plano (atalho
 * para "Meu plano") e, no fim, Excluir conta. Tudo vem de `me/*` com a sessão do usuário.
 * No plano Mesa, logo depois de Foto e dados, "Onde você joga" (SPEC-20261108-1634): o endereço do clube da conta, que
 * no Mesa não tem Configurações. Depois de Foto e dados vem "Perfil público" e, depois de Notificações, "Privacidade"
 * (SPEC-20261108-1636).
 */
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Crown, Loader2 } from 'lucide-react'
import * as meApi from '../../api/me.api'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { ROUTES } from '../../constants/routes'
import { ConnectedAccountsSection } from './ConnectedAccountsSection'
import { DeleteAccountSection } from './DeleteAccountSection'
import { NotificationsSection } from './NotificationsSection'
import { PasswordSection } from './PasswordSection'
import { PrivacySection } from './PrivacySection'
import { ProfileDataSection, ProfileEmailSection } from './ProfileDataSection'
import { ProfileSection } from './ProfileSection'
import { PublicProfileSection } from './PublicProfileSection'
import { SecuritySection } from './SecuritySection'
import { SessionsSection } from './SessionsSection'
import { WherePlaySection } from './WherePlaySection'
import { useAuth } from '../../hooks/useAuth'
import { useHomeGame } from '../../hooks/useHomeGame'
import { LOGINS_QUERY_KEY, PROFILE_QUERY_KEY, SESSIONS_QUERY_KEY } from './profileFormat'
import type { Profile } from '../../types/profile.types'

export function MyProfilePage() {
  const profile = useQuery({ queryKey: PROFILE_QUERY_KEY, queryFn: meApi.getProfile, staleTime: 30_000 })
  const logins = useQuery({ queryKey: LOGINS_QUERY_KEY, queryFn: meApi.getLogins, staleTime: 30_000 })
  const sessions = useQuery({ queryKey: SESSIONS_QUERY_KEY, queryFn: meApi.getSessions, staleTime: 15_000 })
  // Mesa: o clube da conta (principal) não tem Configurações, então o endereço dele fica aqui (SPEC-20261108-1634)
  const { user } = useAuth()
  const { homeGames } = useHomeGame()
  const primary = (user && homeGames.find((h) => h.isPrimary && h.ownerId === user.id)) || null
  const showWherePlay = profile.data?.effectivePlan === 'Mesa' && !!primary
  // Link com âncora (ex.: "Abrir Meu perfil" do aviso do endereço, /meu-perfil#onde-voce-joga): rola até a seção quando
  // ela existe — a navegação do React Router não rola sozinha
  const { hash } = useLocation()
  const loaded = !!profile.data
  useEffect(() => {
    if (!hash || !loaded) return
    const el = document.getElementById(hash.slice(1))
    if (el) el.scrollIntoView({ block: 'start' })
  }, [hash, loaded, showWherePlay])

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* No celular, com o perfil carregado, o título vai para a barra fixa do topo (X, título e ✓ — SPEC-20261027-2132) */}
      <div className={profile.data ? 'hidden sm:block' : undefined}>
        <h1 className="text-2xl font-bold text-text-primary">Meu perfil</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Seus dados, sua senha e onde a sua conta está aberta.
        </p>
      </div>

      {profile.isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-text-muted" aria-label="Carregando" />
        </div>
      )}

      {profile.isError && !profile.data && (
        <div className="rounded-lg border border-accent-red/30 bg-accent-red-soft p-6 text-center">
          <p className="text-text-primary">Não foi possível carregar o seu perfil.</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => void profile.refetch()}>
            Tentar de novo
          </Button>
        </div>
      )}

      {profile.data && (
        <>
          {/* key: o formulário recomeça com os dados salvos se o perfil for de outra conta (troca de sessão) */}
          <ProfileDataSection key={profile.data.id} profile={profile.data} />
          {/* Perfil público (SPEC-20261108-1636): handle, cidade/UF, bio e "ver como os outros veem" */}
          <PublicProfileSection key={`publico-${profile.data.id}`} profile={profile.data} />
          {showWherePlay && primary && <WherePlaySection key={`endereco-${primary.id}`} homeGame={primary} />}
          <ProfileEmailSection profile={profile.data} />
          <PasswordSection profile={profile.data} />
          {/* Segurança (SPEC-20261210-1401): aparelhos com biometria (passkeys) */}
          <SecuritySection profile={profile.data} />
          <ConnectedAccountsSection
            logins={logins.data}
            isLoading={logins.isLoading}
            isError={logins.isError}
            onRetry={() => void logins.refetch()}
          />
          <SessionsSection
            sessions={sessions.data}
            isLoading={sessions.isLoading}
            isError={sessions.isError}
            onRetry={() => void sessions.refetch()}
          />
          {/* Notificações (SPEC-20261108-1635): e-mail resumo e categorias do sino */}
          <NotificationsSection />
          {/* Privacidade (SPEC-20261108-1636): visibilidade do perfil, "jogou com você", amizade e mensagens */}
          <PrivacySection profile={profile.data} />
          <PlanShortcut profile={profile.data} />
          <DeleteAccountSection profile={profile.data} logins={logins.data} />
        </>
      )}
    </div>
  )
}

function PlanShortcut({ profile }: { profile: Profile }) {
  return (
    <ProfileSection
      id="plano"
      icon={Crown}
      title="Plano"
      description="O plano é da sua conta e vale para tudo o que você organiza."
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-sm text-text-secondary">
          Plano atual
          <Badge color={profile.effectivePlan === 'Mesa' ? 'gray' : 'gold'}>{profile.effectivePlan}</Badge>
        </p>
        <Link
          to={ROUTES.MY_PLAN}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-border-input bg-bg-card px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue sm:w-auto"
        >
          <Crown className="h-4 w-4 text-accent-gold-deep" aria-hidden="true" /> Ver meu plano
        </Link>
      </div>
    </ProfileSection>
  )
}
