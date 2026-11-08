import { useEffect } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Award, ChevronLeft, Eye, Loader2, Lock, MapPin, Pencil, Trophy, Users } from 'lucide-react'
import * as playersApi from '../../api/players.api'
import { PLAYER_PROFILE_QUERY_KEY } from '../../api/players.api'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { PROFILE_PREVIEW_PARAM, ROUTES, playerProfilePath, publicRankingPath } from '../../constants/routes'
import { useAuth } from '../../hooks/useAuth'
import { cn } from '../../utils/cn'
import { errorStatus } from '../../utils/httpErrors'
import type { PlayerProfile, PlayerProfileHomeGame, PlayerSeasonStats } from '../../types/playerProfile.types'

const linkButton =
  'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-border-input bg-bg-card px-3 text-sm font-medium text-text-primary transition-colors hover:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue'

/**
 * Perfil público do jogador (SPEC-20261108-1636): `/jogador/:handle`, dentro do AppLayout (qualquer papel logado).
 * Foto, apelido (ou primeiro nome), @handle, cidade/UF, bio, clubes em comum com quem vê (os rankings públicos levam
 * a /r/slug), os números da temporada do ano e as conquistas (placeholder "em breve"). A visibilidade é decidida pela
 * API: `isPrivate` mostra só foto e apelido com "perfil privado". `?preview=visitante` (a dona, vindo do Meu perfil)
 * pede à API a regra de desconhecido e mostra a faixa de pré-visualização. Nome completo, e-mail, WhatsApp e dinheiro
 * de terceiros nunca chegam aqui — nem no DTO.
 */
export function PlayerProfilePage() {
  const { handle = '' } = useParams<{ handle: string }>()
  const [params] = useSearchParams()
  const preview = params.get('preview') === PROFILE_PREVIEW_PARAM
  const { user } = useAuth()

  const profile = useQuery({
    queryKey: [...PLAYER_PROFILE_QUERY_KEY, handle.toLowerCase(), preview ? 'preview' : 'view', user?.id ?? 'anon'],
    queryFn: () => playersApi.getPlayerProfile(handle, { preview }),
    enabled: handle.length > 0,
    staleTime: 30_000,
    retry: (count, error) => errorStatus(error) !== 404 && count < 2,
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [handle])

  const notFound = profile.isError && errorStatus(profile.error) === 404

  return (
    <div className="mx-auto max-w-3xl space-y-6" data-player-profile={handle}>
      {profile.isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-text-muted" aria-label="Carregando" />
        </div>
      )}

      {notFound && (
        <div className="rounded-xl border border-border-default bg-bg-card p-8 text-center" data-player-profile-state="not-found">
          <h1 className="text-xl font-bold text-text-primary">Jogador não encontrado</h1>
          <p className="mt-2 text-sm text-text-secondary">
            Confira o endereço: o apelido pode ter mudado ou a conta não existe mais.
          </p>
          <Link to={ROUTES.INICIO} className={cn(linkButton, 'mt-4')}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
            Voltar ao Início
          </Link>
        </div>
      )}

      {profile.isError && !notFound && (
        <div className="rounded-xl border border-accent-red/30 bg-accent-red-soft p-6 text-center">
          <p className="text-text-primary">Não foi possível carregar o perfil.</p>
          <button type="button" className={cn(linkButton, 'mt-3')} onClick={() => void profile.refetch()}>
            Tentar de novo
          </button>
        </div>
      )}

      {profile.data && <ProfileContent profile={profile.data} />}
    </div>
  )
}

function ProfileContent({ profile }: { profile: PlayerProfile }) {
  const place = [profile.city, profile.state].filter(Boolean).join(' · ')
  return (
    <>
      {profile.isPreview && (
        <div
          className="flex items-start gap-3 rounded-xl border border-accent-blue/40 bg-accent-blue-soft p-4"
          data-player-profile-preview
        >
          <Eye className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text-primary">É assim que os outros veem o seu perfil</p>
            <p className="mt-0.5 text-sm text-text-secondary">
              Pré-visualização como um desconhecido: quem não é seu amigo vê exatamente isto.
            </p>
          </div>
          <Link
            to={`${ROUTES.MY_PROFILE}#perfil-publico`}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-sm font-medium text-accent-blue hover:underline"
          >
            <Pencil className="h-4 w-4" aria-hidden />
            Editar
          </Link>
        </div>
      )}

      <header className="rounded-xl border border-border-default bg-bg-card p-5 sm:p-6" data-player-profile-header>
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
          <Avatar src={profile.photoUrl} name={profile.displayName} size="3xl" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold text-text-primary" data-player-profile-name>
              {profile.displayName}
            </h1>
            <p className="mt-0.5 truncate text-sm text-text-secondary" data-player-profile-handle>
              @{profile.handle}
            </p>
            {!profile.isPrivate && place && (
              <p className="mt-2 flex items-center justify-center gap-1 text-sm text-text-secondary sm:justify-start" data-player-profile-place>
                <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                {place}
              </p>
            )}
            {!profile.isPrivate && profile.bio && (
              <p className="mt-3 whitespace-pre-line text-sm text-text-primary" data-player-profile-bio>
                {profile.bio}
              </p>
            )}
            {profile.isPrivate && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-bg-tertiary px-3 py-2 text-sm text-text-secondary" data-player-profile-state="private">
                <Lock className="h-4 w-4 shrink-0" aria-hidden />
                Perfil privado: este jogador mostra só a foto e o apelido.
              </p>
            )}
          </div>
          {profile.isOwner && (
            <div className="flex shrink-0 flex-col gap-2 sm:items-end">
              <Link to={`${ROUTES.MY_PROFILE}#perfil-publico`} className={linkButton} data-player-profile-edit>
                <Pencil className="h-4 w-4" aria-hidden />
                Editar perfil
              </Link>
              <Link to={playerProfilePath(profile.handle, { preview: true })} className={linkButton} data-player-profile-preview-link>
                <Eye className="h-4 w-4" aria-hidden />
                Ver como os outros veem
              </Link>
            </div>
          )}
        </div>
      </header>

      {!profile.isPrivate && (
        <>
          {profile.season && <SeasonSection season={profile.season} />}

          <section aria-labelledby="perfil-clubes" className="space-y-3" data-player-profile-clubs>
            <h2 id="perfil-clubes" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
              <Users className="h-5 w-5 text-text-secondary" aria-hidden />
              {profile.isOwner || profile.isPreview ? 'Clubes' : 'Clubes em comum'}
            </h2>
            {profile.commonHomeGames.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-5 text-center text-sm text-text-secondary">
                {profile.isOwner || profile.isPreview
                  ? 'Quem abre o seu perfil vê aqui os clubes que vocês têm em comum.'
                  : 'Vocês ainda não jogam no mesmo clube.'}
              </p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {profile.commonHomeGames.map((hg) => (
                  <ClubCard key={hg.id} homeGame={hg} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="perfil-conquistas" className="space-y-3" data-player-profile-achievements>
            <h2 id="perfil-conquistas" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
              <Award className="h-5 w-5 text-text-secondary" aria-hidden />
              Conquistas
            </h2>
            <p className="rounded-xl border border-dashed border-border-input bg-bg-secondary px-4 py-5 text-center text-sm text-text-secondary">
              Em breve: as conquistas do jogador aparecem aqui.
            </p>
          </section>
        </>
      )}
    </>
  )
}

/** Os números da temporada do ano corrente (só inscrições vinculadas em torneios finalizados) */
function SeasonSection({ season }: { season: PlayerSeasonStats }) {
  const items = [
    { key: 'torneios', label: 'Torneios', value: String(season.tournaments) },
    { key: 'vitorias', label: 'Vitórias', value: String(season.wins) },
    { key: 'itm', label: 'Na premiação', value: String(season.inTheMoney) },
    { key: 'melhor', label: 'Melhor posição', value: season.bestPosition ? `${season.bestPosition}º` : '—' },
  ]
  return (
    <section aria-labelledby="perfil-temporada" className="space-y-3" data-player-profile-season>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="perfil-temporada" className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          <Trophy className="h-5 w-5 text-text-secondary" aria-hidden />
          Temporada {season.year}
        </h2>
        <Badge color="blue">Torneios finalizados</Badge>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {items.map((item) => (
          <div key={item.key} className="rounded-xl border border-border-default bg-bg-card px-3 py-2" data-player-profile-stat={item.key}>
            <dt className="truncate text-[11px] font-semibold uppercase tracking-wider text-text-secondary">{item.label}</dt>
            <dd className="mt-0.5 text-xl font-bold tabular-nums text-text-primary">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function ClubCard({ homeGame: hg }: { homeGame: PlayerProfileHomeGame }) {
  return (
    <li className="rounded-xl border border-border-default bg-bg-secondary px-4 py-3" data-player-profile-club={hg.id}>
      <h3 className="truncate font-semibold text-text-primary">{hg.label}</h3>
      {hg.publicRankings.length > 0 && (
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
          {hg.publicRankings.map((r) => (
            <li key={r.slug}>
              <Link
                to={publicRankingPath(r.slug)}
                className="inline-flex min-h-[32px] items-center gap-1 text-sm font-medium text-accent-blue hover:underline"
                data-player-profile-ranking={r.slug}
              >
                <Trophy className="h-3.5 w-3.5" aria-hidden />
                {r.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
