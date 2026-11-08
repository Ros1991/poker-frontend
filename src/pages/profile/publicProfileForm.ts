// Regras do formulário "Perfil público" (SPEC-20261108-1636) — fora do componente por causa do react-refresh.
import type { Profile } from '../../types/profile.types'

/** Mesma regra do servidor (HandleGenerator): 3–30, minúsculas sem acento, números e hífen, sem hífen nas pontas */
export const HANDLE_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const HANDLE_MIN = 3
export const HANDLE_MAX = 30
export const CITY_MAX = 100
export const BIO_MAX = 200

export const HANDLE_INVALID_MESSAGE =
  'De 3 a 30 caracteres: letras minúsculas sem acento, números e hífen (sem hífen no começo nem no fim).'

export interface PublicProfileFormValue {
  handle: string
  city: string
  state: string
  bio: string
}

export type PublicProfileFormErrors = Partial<Record<keyof PublicProfileFormValue, string>>

export function publicProfileFormValue(profile: Profile): PublicProfileFormValue {
  return { handle: profile.handle, city: profile.city ?? '', state: profile.state ?? '', bio: profile.bio ?? '' }
}

/** O que a pessoa digita vira o formato do handle enquanto digita: minúsculas, sem espaços nem "@" */
export function handleInput(raw: string): string {
  return raw.toLowerCase().replace(/^@/, '').replace(/\s+/g, '-').slice(0, HANDLE_MAX)
}

export function validatePublicProfile(value: PublicProfileFormValue): PublicProfileFormErrors {
  const errors: PublicProfileFormErrors = {}
  const handle = value.handle.trim()
  if (handle.length < HANDLE_MIN || handle.length > HANDLE_MAX || !HANDLE_PATTERN.test(handle)) errors.handle = HANDLE_INVALID_MESSAGE
  if (value.city.trim().length > CITY_MAX) errors.city = `A cidade deve ter no máximo ${CITY_MAX} caracteres.`
  if (value.bio.trim().length > BIO_MAX) errors.bio = `A bio deve ter no máximo ${BIO_MAX} caracteres.`
  return errors
}
