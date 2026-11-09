import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Radar } from 'lucide-react'
import * as nearbyApi from '../../api/nearbyTournaments.api'
import { NEARBY_TOURNAMENTS_KEY } from '../../api/nearbyTournaments.api'
import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { NearbyTournamentCard } from '../me/NearbyTournamentCard'

/** Quantos o Início mostra; o resto fica em /torneios-perto */
const SHOWN = 3

/**
 * Bloco "Torneios perto de você" do Início (SPEC-20261108-1639): os 3 próximos torneios públicos num raio de 30 km da
 * cidade do perfil (o Início nunca pede a localização do navegador — isso é só na busca). Sem cidade no perfil, um
 * convite curto para completar; sem torneio por perto, o bloco some.
 */
export function NearbyTournamentsSection() {
  const { user } = useAuth()
  const nearby = useQuery({
    queryKey: [...NEARBY_TOURNAMENTS_KEY, user?.id ?? 'anon', 'inicio'],
    queryFn: () => nearbyApi.getNearby({ radiusKm: 30, pageSize: SHOWN }),
    enabled: !!user?.id,
    staleTime: 60_000,
  })
  const data = nearby.data
  if (!data) return null
  if (data.locationSource === 'none') {
    return (
      <section aria-labelledby="inicio-torneios-perto" data-inicio-section="torneios-perto" className="space-y-3">
        <h2 id="inicio-torneios-perto" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <Radar className="h-5 w-5 text-text-secondary" aria-hidden />
          Torneios perto de você
        </h2>
        <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-4 text-sm sm:flex-row sm:items-center sm:justify-between" data-inicio-nearby-profile>
          <p className="text-text-secondary">Informe a cidade e a UF no seu perfil para ver os torneios públicos perto de você.</p>
          <Link to={ROUTES.MY_PROFILE} className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-sm font-medium text-accent-blue hover:underline">
            Completar o perfil
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    )
  }
  if (data.items.length === 0) return null

  return (
    <section aria-labelledby="inicio-torneios-perto" data-inicio-section="torneios-perto" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="inicio-torneios-perto" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <Radar className="h-5 w-5 text-text-secondary" aria-hidden />
          Torneios perto de você
        </h2>
        <Link to={ROUTES.NEARBY_TOURNAMENTS} className="inline-flex min-h-[36px] items-center gap-1 text-sm font-medium text-accent-blue hover:underline" data-inicio-nearby-all>
          Ver todos{data.total > SHOWN ? ` (${data.total})` : ''}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <ul className="flex flex-col gap-2" data-inicio-nearby>
        {data.items.slice(0, SHOWN).map((item) => (
          <NearbyTournamentCard key={item.tournamentId} item={item} />
        ))}
      </ul>
    </section>
  )
}
