import { publicTournamentPath } from '../../constants/routes'

// Regras da divulgação do torneio (SPEC-20261108-1639) fora do componente (Fast Refresh): as mesmas do servidor
// (TournamentPublicity) — descrição até 1.000 e vagas de 2 a 999 (vazio = sem limite).

export const PUBLIC_DESCRIPTION_MAX = 1000

export interface PublicityValues {
  isPublic: boolean
  publicDescription: string
  /** Texto do campo ("" = sem limite) */
  maxPlayers: string
  showOrganizerWhatsapp: boolean
}

export interface PublicityErrors {
  publicDescription?: string
  maxPlayers?: string
}

export const EMPTY_PUBLICITY: PublicityValues = { isPublic: false, publicDescription: '', maxPlayers: '', showOrganizerWhatsapp: false }

/** Erros dos campos da divulgação, com as mesmas regras do servidor */
export function publicityFieldErrors(values: PublicityValues): PublicityErrors {
  const errors: PublicityErrors = {}
  if (values.publicDescription.trim().length > PUBLIC_DESCRIPTION_MAX)
    errors.publicDescription = 'A descrição pública pode ter no máximo 1.000 caracteres.'
  const raw = values.maxPlayers.trim()
  if (raw !== '') {
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 2 || n > 999) errors.maxPlayers = 'Use de 2 a 999, ou deixe em branco para não limitar.'
  }
  return errors
}

/** O corpo que a API espera (`maxPlayers` null = sem limite) */
export function publicityPayload(values: PublicityValues) {
  const raw = values.maxPlayers.trim()
  return {
    isPublic: values.isPublic,
    publicDescription: values.publicDescription.trim() || null,
    maxPlayers: raw === '' ? null : Number(raw),
    showOrganizerWhatsapp: values.showOrganizerWhatsapp,
  }
}

/** O link público completo (o site onde a página está aberta) */
export function publicTournamentUrl(slug: string): string {
  return `${window.location.origin}${publicTournamentPath(slug)}`
}
