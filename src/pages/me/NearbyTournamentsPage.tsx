import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Loader2, LocateFixed, MapPinOff, Radar, UserRoundPen } from 'lucide-react'
import * as nearbyApi from '../../api/nearbyTournaments.api'
import { NEARBY_TOURNAMENTS_KEY } from '../../api/nearbyTournaments.api'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Pagination } from '../../components/ui/Pagination'
import { Select } from '../../components/ui/Select'
import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { useGeolocation } from '../../hooks/useGeolocation'
import type { NearbyFilters } from '../../types/nearbyTournaments.types'
import { NearbyTournamentCard } from './NearbyTournamentCard'

const PAGE_SIZE = 20
const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

/**
 * /torneios-perto (SPEC-20261108-1639, D4): torneios públicos futuros num raio de 30 km (100 com um toque) da localização
 * da conta — a do navegador, pedida SÓ quando a pessoa toca em "Usar minha localização" e nunca guardada, ou a cidade/UF
 * do perfil. Filtros na URL: buy-in máximo (`?buyin=`), dia da semana (`?dia=`), formato (`?formato=`), raio (`?raio=`)
 * e página. Sem localização nenhuma, pede para completar o perfil.
 */
export function NearbyTournamentsPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const geo = useGeolocation()
  const radius: 30 | 100 = params.get('raio') === '100' ? 100 : 30
  const maxBuyIn = params.get('buyin') ? Number(params.get('buyin')) : null
  const weekday = params.get('dia') !== null && params.get('dia') !== '' ? Number(params.get('dia')) : null
  const format = (params.get('formato') as NearbyFilters['format']) || null
  const page = Math.max(1, Number(params.get('pagina')) || 1)
  const [buyInText, setBuyInText] = useState(params.get('buyin') ?? '')

  const filters: NearbyFilters = {
    lat: geo.point?.lat ?? null,
    lng: geo.point?.lng ?? null,
    radiusKm: radius,
    maxBuyIn: maxBuyIn != null && !Number.isNaN(maxBuyIn) ? maxBuyIn : null,
    weekday: weekday != null && !Number.isNaN(weekday) ? weekday : null,
    format,
    page,
    pageSize: PAGE_SIZE,
  }
  const query = useQuery({
    queryKey: [...NEARBY_TOURNAMENTS_KEY, user?.id ?? 'anon', filters],
    queryFn: () => nearbyApi.getNearby(filters),
    enabled: !!user?.id,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
  const data = query.data

  function update(next: Record<string, string | null>) {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) {
      if (v === null || v === '') p.delete(k)
      else p.set(k, v)
    }
    if (!('pagina' in next)) p.delete('pagina')
    setParams(p, { replace: !('pagina' in next) })
  }

  const noLocation = data?.locationSource === 'none'
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  return (
    <div className="mx-auto max-w-3xl space-y-5" data-nearby-page>
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary">
          <Radar className="h-6 w-6 text-accent-blue" aria-hidden />
          Torneios perto de mim
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Torneios públicos de hoje em diante num raio de {radius} km. Abra um para ver os detalhes e pedir vaga.
        </p>
      </div>

      {/* De onde: a cidade do perfil ou a localização do navegador (só nesta tela) */}
      <div className="flex flex-col gap-2 rounded-xl border border-border-default bg-bg-secondary p-3 sm:flex-row sm:items-center sm:justify-between" data-nearby-location>
        <p className="text-sm text-text-secondary">
          {geo.status === 'granted' ? (
            <>
              Perto de <span className="font-medium text-text-primary">sua localização</span> (não guardamos)
            </>
          ) : data?.locationLabel ? (
            <>
              Perto de <span className="font-medium text-text-primary">{data.locationLabel}</span> (cidade do seu perfil)
            </>
          ) : (
            'Sem localização ainda'
          )}
          {geo.error && <span className="block text-xs">{geo.error}</span>}
        </p>
        {geo.status === 'granted' ? (
          <Button variant="ghost" size="sm" onClick={geo.clear} data-nearby-geo-clear>
            Voltar à cidade do perfil
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={geo.request} disabled={geo.status === 'asking' || !geo.supported} data-nearby-geo>
            {geo.status === 'asking' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <LocateFixed className="h-4 w-4" aria-hidden />}
            Usar minha localização
          </Button>
        )}
      </div>

      {/* Filtros */}
      <form
        className="grid gap-3 sm:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault()
          update({ buyin: buyInText.trim() })
        }}
        data-nearby-filters
      >
        <Input
          id="perto-buyin"
          label="Buy-in até (R$)"
          type="number"
          inputMode="decimal"
          min={0}
          step="1"
          value={buyInText}
          onChange={(e) => setBuyInText(e.target.value)}
          onBlur={() => update({ buyin: buyInText.trim() })}
          placeholder="Qualquer"
        />
        <Select
          id="perto-dia"
          label="Dia da semana"
          value={weekday == null ? '' : String(weekday)}
          onChange={(e) => update({ dia: e.target.value })}
          options={[{ value: '', label: 'Qualquer dia' }, ...WEEKDAYS.map((d, i) => ({ value: String(i), label: d }))]}
        />
        <Select
          id="perto-formato"
          label="Formato"
          value={format ?? ''}
          onChange={(e) => update({ formato: e.target.value })}
          options={[
            { value: '', label: 'Todos' },
            { value: 'None', label: 'Normal' },
            { value: 'Knockout', label: 'Knockout (simples ou PKO)' },
          ]}
        />
        <Select
          id="perto-raio"
          label="Raio"
          value={String(radius)}
          onChange={(e) => update({ raio: e.target.value === '100' ? '100' : null })}
          options={[
            { value: '30', label: '30 km' },
            { value: '100', label: '100 km' },
          ]}
        />
        <button type="submit" className="sr-only">
          Filtrar
        </button>
      </form>

      {query.isLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-text-muted" />
        </div>
      )}

      {query.isError && !data && (
        <div className="rounded-xl border border-border-default bg-bg-secondary p-6 text-center">
          <p className="text-text-secondary">Não foi possível buscar os torneios.</p>
          <Button variant="secondary" className="mt-3" onClick={() => void query.refetch()}>
            Tentar de novo
          </Button>
        </div>
      )}

      {data && noLocation && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border-input bg-bg-secondary p-6 text-center" data-nearby-no-location>
          <UserRoundPen className="h-10 w-10 text-accent-blue" aria-hidden />
          <p className="text-sm font-semibold text-text-primary">Diga de onde você é</p>
          <p className="text-sm text-text-secondary">
            Informe a cidade e a UF no seu perfil para vermos os torneios perto de você — ou use a localização do navegador.
          </p>
          <Link to={ROUTES.MY_PROFILE} className="inline-flex min-h-[44px] items-center rounded-lg bg-accent-blue px-4 text-sm font-medium text-white hover:bg-accent-blue-hover" data-nearby-complete-profile>
            Completar o perfil
          </Link>
        </div>
      )}

      {data && !noLocation && data.geocodeFailed && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-border-default bg-bg-secondary p-6 text-center" data-nearby-geocode-failed>
          <MapPinOff className="h-10 w-10 text-text-muted" aria-hidden />
          <p className="text-sm font-semibold text-text-primary">Não achamos a cidade do seu perfil no mapa</p>
          <p className="text-sm text-text-secondary">Confira a grafia da cidade e a UF em Meu perfil, ou use a localização do navegador.</p>
        </div>
      )}

      {data && !noLocation && !data.geocodeFailed && (
        <>
          <p className="text-xs text-text-secondary" data-nearby-total>
            {data.total === 0 ? 'Nenhum torneio público' : data.total === 1 ? '1 torneio público' : `${data.total} torneios públicos`} num raio de {data.radiusKm} km
          </p>
          {data.items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border-input bg-bg-secondary p-6 text-center" data-nearby-empty>
              <Radar className="h-10 w-10 text-text-muted" aria-hidden />
              <p className="text-sm text-text-secondary">
                {radius === 30 ? 'Nada por perto ainda. Que tal ampliar a busca?' : 'Nenhum torneio público nos próximos dias nesta região.'}
              </p>
              {radius === 30 && (
                <Button variant="secondary" onClick={() => update({ raio: '100' })} data-nearby-widen>
                  Ampliar para 100 km
                </Button>
              )}
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-2" data-nearby-list>
                {data.items.map((item) => (
                  <NearbyTournamentCard key={item.tournamentId} item={item} />
                ))}
              </ul>
              {radius === 30 && data.total <= data.pageSize && (
                <div className="text-center">
                  <Button variant="ghost" onClick={() => update({ raio: '100' })} data-nearby-widen>
                    Ampliar para 100 km
                  </Button>
                </div>
              )}
              <Pagination page={data.page} totalPages={totalPages} onPageChange={(p) => update({ pagina: p > 1 ? String(p) : null })} className="pb-2" />
            </>
          )}
        </>
      )}
    </div>
  )
}
