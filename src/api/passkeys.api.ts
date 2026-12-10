import apiClient from './client'
import type { LoginResponse } from '../types/auth.types'
import type {
  Passkey,
  PasskeyLoginOptionsRequest,
  PasskeyLoginRequest,
  PasskeyOptions,
  PasskeyRegisterOptionsRequest,
  PasskeyRegisterRequest,
} from '../types/passkey.types'
import type { CreationOptionsJson, RequestOptionsJson } from '../utils/webauthn'

// Acesso por biometria — passkeys / WebAuthn (SPEC-20261210-1401)

/**
 * Conta logada: opções para `navigator.credentials.create`. Sessão aberta há mais de 10 min → 403 `reauth_required`;
 * aí repete com `{ password }` (errada → 400 "Senha incorreta."; demais → 429).
 */
export async function getRegisterOptions(
  body: PasskeyRegisterOptionsRequest = {},
): Promise<PasskeyOptions<CreationOptionsJson>> {
  const response = await apiClient.post<PasskeyOptions<CreationOptionsJson>>('/auth/passkeys/register-options', body)
  return response.data
}

/** Grava a credencial criada pelo aparelho: 201 com o aparelho; 400 quando o desafio venceu ou a credencial já existe. */
export async function registerPasskey(body: PasskeyRegisterRequest): Promise<Passkey> {
  const response = await apiClient.post<Passkey>('/auth/passkeys/register', body)
  return response.data
}

/** Anônimo: opções para `navigator.credentials.get`; o e-mail, se enviado, é ignorado (allowCredentials sempre vazio — as passkeys são residentes). */
export async function getLoginOptions(body: PasskeyLoginOptionsRequest = {}): Promise<PasskeyOptions<RequestOptionsJson>> {
  const response = await apiClient.post<PasskeyOptions<RequestOptionsJson>>('/auth/passkeys/login-options', body)
  return response.data
}

/** Anônimo: entra com a assinatura do aparelho. 200 = a mesma sessão do login por senha; qualquer recusa → 401 neutro. */
export async function loginWithPasskey(body: PasskeyLoginRequest): Promise<LoginResponse> {
  const response = await apiClient.post<LoginResponse>('/auth/passkeys/login', body)
  return response.data
}

export async function listPasskeys(): Promise<Passkey[]> {
  const response = await apiClient.get<Passkey[]>('/me/passkeys')
  return response.data ?? []
}

export async function renamePasskey(id: string, deviceName: string): Promise<Passkey> {
  const response = await apiClient.put<Passkey>(`/me/passkeys/${id}`, { deviceName })
  return response.data
}

export async function removePasskey(id: string): Promise<void> {
  await apiClient.delete(`/me/passkeys/${id}`)
}
