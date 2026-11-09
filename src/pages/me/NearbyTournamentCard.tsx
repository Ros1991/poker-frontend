import { Link } from 'react-router-dom'
import { CalendarDays, ChevronRight, MapPin } from 'lucide-react'
import { Badge } from '../../components/ui/Badge'
import { publicTournamentPath } from '../../constants/routes'
import { KNOCKOUT_BADGES } from '../../utils/knockout'
import type { NearbyTournamentItem } from '../../types/nearbyTournaments.types'
import { formatKm, formatMoney, formatTournamentDay } from './myTournamentFormat'

/**
 * Um torneio da lista "perto de mim" (SPEC-20261108-1639): nome, clube, bairro/cidade e distância, quando, buy-in, formato,
 * vagas, "seu clube" e o estado do pedido da conta. O cartão inteiro abre a página pública do torneio.
 */
export function NearbyTournamentCard({ item }: { item: NearbyTournamentItem }) {
  const spots =
    item.maxPlayers == null ? null : item.spotsLeft === 0 ? 'Lista de espera' : `${item.spotsLeft} ${item.spotsLeft === 1 ? 'vaga' : 'vagas'}`
  const mine = item.registered
    ? { label: 'Inscrito', color: 'green' as const }
    : item.myRequestStatus === 'Approved'
      ? { label: 'Vaga reservada', color: 'green' as const }
      : item.myRequestStatus === 'Waitlisted'
        ? { label: 'Na espera', color: 'yellow' as const }
        : item.myRequestStatus === 'Pending'
          ? { label: 'Pedido enviado', color: 'blue' as const }
          : null
  return (
    <li>
      <Link
        to={publicTournamentPath(item.slug)}
        className="flex items-start gap-3 rounded-xl border border-border-default bg-bg-card px-4 py-3 transition-colors hover:bg-bg-tertiary"
        data-nearby={item.tournamentId}
        data-nearby-distance={item.distanceKm}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="truncate text-sm font-semibold text-text-primary" data-nearby-name>
              {item.name}
            </p>
            {item.isMyClub && <Badge color="purple">seu clube</Badge>}
            {mine && <Badge color={mine.color}>{mine.label}</Badge>}
          </div>
          <p className="mt-0.5 flex items-start gap-1 text-xs text-text-secondary">
            <MapPin className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="min-w-0">
              {item.clubName}
              {item.locationSummary ? ` · ${item.locationSummary}` : ''} · <span className="font-medium text-text-primary" data-nearby-km>a {formatKm(item.distanceKm)}</span>
            </span>
          </p>
          <p className="mt-0.5 flex items-start gap-1 text-xs text-text-secondary">
            <CalendarDays className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="min-w-0" data-nearby-when>
              {formatTournamentDay(item.date)}
            </span>
          </p>
          <p className="mt-1 text-xs text-text-secondary" data-nearby-details>
            {[
              formatMoney(item.buyInAmount),
              item.rebuyAmount != null ? `rebuy ${formatMoney(item.rebuyAmount)}` : null,
              item.knockoutType !== 'None' ? KNOCKOUT_BADGES[item.knockoutType] : null,
              spots,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-text-secondary" aria-hidden />
      </Link>
    </li>
  )
}
