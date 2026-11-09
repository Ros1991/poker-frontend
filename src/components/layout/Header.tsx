import { Crown, LogOut, Menu, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../hooks/useAuth'
import { Avatar } from '../ui/Avatar'
import { ROUTES } from '../../constants/routes'
import { ROLE_LABELS } from '../../constants/roles'
import { BrandLogo } from '../brand/BrandLogo'
import { Badge } from '../ui/Badge'
import { usePlan } from '../../hooks/usePlan'
import { useAccountNav } from '../../hooks/useAccountNav'
import { HomeGameSelector } from './HomeGameSelector'
import { NotificationBell } from './NotificationBell'
import { MessagesBadge } from './MessagesBadge'

interface HeaderProps {
  onMenuToggle?: () => void
}

export function Header({ onMenuToggle }: HeaderProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { myPlan } = usePlan()
  const plan = myPlan?.effectivePlan ?? user?.effectivePlan ?? user?.plan
  // Seletor de home game (SPEC-20261029-1724): só na Liga ou para quem acessa mais de um home game
  const { showSelector } = useAccountNav()

  const handleLogout = async () => {
    await logout()
    queryClient.clear() // Limpa TODO o cache do React Query
    navigate(ROUTES.LOGIN, { replace: true })
  }

  return (
    <header className="flex h-16 items-center justify-between gap-2 border-b border-border-default bg-bg-secondary px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          onClick={onMenuToggle}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        {/* No celular a sidebar está fechada: a marca aparece aqui — menos quando o seletor ocupa o lugar dela. Abaixo de
            sm (celular em pé) só o símbolo: com o envelope das mensagens (SPEC-20261108-1638) o lado direito tem cinco
            toques de 44 px e o lockup não cabia mais a 375 px sem sobrepor */}
        {!showSelector && <BrandLogo variant="mark" className="h-8 sm:hidden" />}
        <BrandLogo variant="lockup" className="hidden h-8 sm:block lg:hidden" />
        {showSelector && <HomeGameSelector className="max-w-[9.5rem] sm:max-w-xs" />}
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-3">
        {user && (
          <>
            {/* Envelope das mensagens (SPEC-20261108-1638): conversas com não lida, ao lado do sino */}
            <MessagesBadge />
            {/* Sino das notificações da conta (SPEC-20261108-1635): computador e celular */}
            <NotificationBell />
            {/* Meu plano (SPEC-20261023-1205): no celular só o ícone */}
            <Link
              to={ROUTES.MY_PLAN}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-2 rounded-lg px-2 text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
              aria-label={plan ? `Meu plano: ${plan}` : 'Meu plano'}
              title="Meu plano"
            >
              <Crown className="h-5 w-5 text-accent-gold-deep" aria-hidden />
              <span className="hidden md:inline">Meu plano</span>
              {plan && (
                <Badge color={plan === 'Mesa' ? 'gray' : 'gold'} className="hidden sm:inline-flex">
                  {plan}
                </Badge>
              )}
            </Link>
            {/* Meu perfil (SPEC-20261023-1211): ao lado de "Meu plano"; no celular o próprio avatar leva ao perfil */}
            <Link
              to={ROUTES.MY_PROFILE}
              className="hidden min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg px-2 text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors sm:inline-flex"
              aria-label="Meu perfil"
              title="Meu perfil"
            >
              <UserRound className="h-5 w-5" aria-hidden />
              <span className="hidden md:inline">Meu perfil</span>
            </Link>
            <Link
              to={ROUTES.MY_PROFILE}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-3 rounded-lg px-1 hover:bg-bg-tertiary transition-colors"
              aria-label={`Meu perfil: ${user.name}`}
              title="Meu perfil"
            >
              <span className="hidden sm:flex flex-col items-end">
                <span className="max-w-[12rem] truncate text-sm font-medium text-text-primary">
                  {user.name}
                </span>
                <span className="text-xs text-text-secondary">{ROLE_LABELS[user.role] ?? user.role}</span>
              </span>
              <Avatar src={user.photoUrl} name={user.name} size="sm" />
            </Link>
          </>
        )}
        <button
          onClick={() => void handleLogout()}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-text-secondary hover:text-accent-red hover:bg-accent-red-soft transition-colors"
          aria-label="Sair"
          title="Sair"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  )
}
