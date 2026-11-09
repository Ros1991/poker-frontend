import { Copy, ExternalLink, Globe, Share2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ROUTES, publicTournamentPath } from '../../constants/routes'
import { copyToClipboard } from '../../utils/clipboard'
import { PUBLIC_DESCRIPTION_MAX, publicTournamentUrl, type PublicityErrors, type PublicityValues } from './publicity'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Switch } from '../ui/Switch'
import { Textarea } from '../ui/Textarea'

interface PublicityFieldsProps {
  idPrefix: string
  values: PublicityValues
  onChange: (next: PublicityValues) => void
  /** Slug já gravado: mostra o link público (copiar/compartilhar) quando o torneio está público */
  publicSlug?: string | null
  tournamentName?: string
  disabled?: boolean
  errors?: PublicityErrors
}

/**
 * Divulgação do torneio (SPEC-20261108-1639): o mesmo bloco no cartão "Divulgação" do formulário e no atalho "Divulgar"
 * do painel — público (liga a página /t/:slug e o "perto de mim"), descrição para quem é de fora, vagas e a porta do
 * WhatsApp do organizador (a conta dele também precisa de "Mostrar meu WhatsApp aos jogadores" no Meu perfil).
 */
export function PublicityFields({ idPrefix, values, onChange, publicSlug, tournamentName, disabled, errors }: PublicityFieldsProps) {
  const set = <K extends keyof PublicityValues>(key: K, value: PublicityValues[K]) => onChange({ ...values, [key]: value })
  const publicId = `${idPrefix}-publico`
  const whatsappId = `${idPrefix}-whatsapp`
  const remaining = PUBLIC_DESCRIPTION_MAX - values.publicDescription.length

  return (
    <div className="flex flex-col gap-4" data-publicity>
      <label htmlFor={publicId} className="flex min-h-[44px] cursor-pointer items-start gap-3">
        <input
          id={publicId}
          type="checkbox"
          checked={values.isPublic}
          disabled={disabled}
          onChange={(e) => set('isPublic', e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 rounded border-border-input accent-accent-blue"
          data-publicity-public
        />
        <span className="min-w-0">
          <span className="block text-sm font-medium text-text-primary">Torneio público</span>
          <span className="block text-xs text-text-secondary">
            Qualquer pessoa com o link vê a página do torneio (sem o endereço completo) e quem está perto encontra ele em
            Torneios perto de mim. Quem quiser jogar pede vaga, e você aprova.
          </span>
        </span>
      </label>

      {values.isPublic && (
        <>
          <div>
            <Textarea
              id={`${idPrefix}-descricao`}
              label="Descrição para quem é de fora (opcional)"
              value={values.publicDescription}
              disabled={disabled}
              maxLength={PUBLIC_DESCRIPTION_MAX + 50}
              onChange={(e) => set('publicDescription', e.target.value)}
              placeholder="Como é o jogo, o que levar, regras da casa, estacionamento…"
              error={errors?.publicDescription}
              data-publicity-description
            />
            <p className="mt-1 text-right text-xs tabular-nums text-text-secondary">{remaining} caracteres restantes</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id={`${idPrefix}-vagas`}
              label="Vagas (opcional)"
              type="number"
              inputMode="numeric"
              min={2}
              max={999}
              value={values.maxPlayers}
              disabled={disabled}
              onChange={(e) => set('maxPlayers', e.target.value)}
              placeholder="Sem limite"
              helperText="Reservas aprovadas e inscrições contam; esgotadas, os pedidos entram na lista de espera."
              error={errors?.maxPlayers}
              data-publicity-max-players
            />
            <div className="flex flex-col gap-1.5">
              <span id={`${whatsappId}-label`} className="text-sm font-medium text-text-secondary">
                WhatsApp do organizador na página
              </span>
              <div className="flex min-h-[44px] items-center gap-3">
                <Switch
                  checked={values.showOrganizerWhatsapp}
                  onChange={(v) => set('showOrganizerWhatsapp', v)}
                  labelledBy={`${whatsappId}-label`}
                  disabled={disabled}
                  className="-ml-1"
                />
                <span className="text-xs text-text-secondary">
                  Mostra o botão "Chamar o organizador" para quem abrir a página, sem login. Só funciona se a sua conta também
                  estiver com{' '}
                  <Link to={ROUTES.MY_PROFILE} className="font-medium text-accent-blue hover:underline">
                    Mostrar meu WhatsApp aos jogadores dos meus torneios
                  </Link>{' '}
                  ligado em Meu perfil › Privacidade.
                </span>
              </div>
            </div>
          </div>

          {publicSlug ? (
            <PublicLinkBox slug={publicSlug} tournamentName={tournamentName} />
          ) : (
            <p className="text-xs text-text-secondary" data-publicity-link-pending>
              O link público aparece aqui depois de salvar.
            </p>
          )}
        </>
      )}
    </div>
  )
}

/** O link /t/:slug com Copiar e Compartilhar (Web Share; sem ele, WhatsApp) e Abrir */
export function PublicLinkBox({ slug, tournamentName, className }: { slug: string; tournamentName?: string; className?: string }) {
  const url = publicTournamentUrl(slug)
  const text = tournamentName ? `Bora jogar? ${tournamentName}: ${url}` : url

  async function copy() {
    const ok = await copyToClipboard(url)
    if (ok) toast.success('Link copiado!')
    else toast.error('Não foi possível copiar. Selecione o link e copie.')
  }

  async function share() {
    const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> }
    if (typeof nav.share === 'function') {
      try {
        await nav.share({ title: tournamentName ?? 'Torneio', text: tournamentName ? `Bora jogar? ${tournamentName}` : undefined, url })
        return
      } catch {
        // cancelou a folha de compartilhar: cai no WhatsApp
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  return (
    <div className={className ?? 'rounded-xl border border-accent-blue/30 bg-accent-blue-soft p-3'} data-publicity-link>
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
        <Globe className="h-3.5 w-3.5" aria-hidden />
        Link público
      </p>
      <p className="mt-1 break-all font-mono text-sm text-text-primary" data-publicity-url>
        {url}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => void copy()} data-publicity-copy>
          <Copy className="h-4 w-4" />
          Copiar
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={() => void share()} data-publicity-share>
          <Share2 className="h-4 w-4" />
          Compartilhar
        </Button>
        <a
          href={publicTournamentPath(slug)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[36px] items-center justify-center gap-2 rounded-lg border border-border-input bg-bg-card px-3 text-sm font-medium text-text-primary transition-colors hover:bg-bg-tertiary"
          data-publicity-open
        >
          <ExternalLink className="h-4 w-4" />
          Abrir
        </a>
      </div>
    </div>
  )
}
