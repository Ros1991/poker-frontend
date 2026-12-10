import type { AuthenticationResponseJson, CreationOptionsJson, RegistrationResponseJson, RequestOptionsJson } from '../utils/webauthn'

// Acesso por biometria — passkeys / WebAuthn (SPEC-20261210-1401). Espelha os DTOs de PasskeysController.

/** `POST auth/passkeys/register-options` e `login-options`: o desafio fica no servidor (uso único, 2 min) sob `challengeId`. */
export interface PasskeyOptions<TOptions = CreationOptionsJson | RequestOptionsJson> {
  challengeId: string
  /** Opções do WebAuthn em JSON (bytes em base64url) — ver `toCreationOptions`/`toRequestOptions` */
  options: TOptions
  /** Segundos até o desafio vencer */
  expiresIn: number
}

/** Corpo opcional de `register-options`: a senha, quando a sessão entrou há mais de 10 min (403 `reauth_required`). */
export interface PasskeyRegisterOptionsRequest {
  password?: string
}

export interface PasskeyRegisterRequest {
  challengeId: string
  /** Nome do aparelho; vazio = o servidor usa o navegador/sistema do user agent ("Chrome no Windows") */
  deviceName?: string
  credential: RegistrationResponseJson
}

export interface PasskeyLoginOptionsRequest {
  /** Com e-mail, só as passkeys daquela conta; sem, o aparelho oferece as do site */
  email?: string
}

export interface PasskeyLoginRequest {
  challengeId: string
  credential: AuthenticationResponseJson
}

/** `GET me/passkeys`: um aparelho com biometria cadastrada. */
export interface Passkey {
  id: string
  deviceName: string
  /** "Internal", "Hybrid"… (vazio quando o autenticador não informou) */
  transports: string[]
  createdAt: string
  lastUsedAt: string | null
}

/** Código do 403 de `register-options` quando a sessão não é recente: o site pede a senha e repete com `{ password }`. */
export const REAUTH_REQUIRED_CODE = 'reauth_required'
