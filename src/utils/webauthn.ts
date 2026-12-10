/**
 * Apoio ao WebAuthn no navegador (SPEC-20261210-1401): suporte, base64url ↔ ArrayBuffer, conversão das opções que a API
 * devolve (JSON, bytes em base64url — o formato da Fido2NetLib) para `navigator.credentials.create/get`, e da credencial de
 * volta para o JSON que a API espera. Feito à mão (sem `PublicKeyCredential.parseCreationOptionsFromJSON`/`toJSON`): esses
 * atalhos faltam em iPhones com iOS 17 e em Chromes anteriores ao 129.
 */

/** `PublicKeyCredentialCreationOptions` em JSON, como a API manda em `register-options`. */
export interface CreationOptionsJson {
  rp: { id?: string; name: string }
  user: { id: string; name: string; displayName: string }
  challenge: string
  pubKeyCredParams: { type: 'public-key'; alg: number }[]
  timeout?: number
  excludeCredentials?: DescriptorJson[]
  authenticatorSelection?: AuthenticatorSelectionCriteria
  attestation?: AttestationConveyancePreference
  extensions?: Record<string, unknown>
}

/** `PublicKeyCredentialRequestOptions` em JSON, como a API manda em `login-options`. */
export interface RequestOptionsJson {
  challenge: string
  timeout?: number
  rpId?: string
  allowCredentials?: DescriptorJson[]
  userVerification?: UserVerificationRequirement
  extensions?: Record<string, unknown>
}

interface DescriptorJson {
  type: 'public-key'
  id: string
  transports?: string[]
}

/** Credencial criada por `navigator.credentials.create`, no JSON de `POST auth/passkeys/register`. */
export interface RegistrationResponseJson {
  id: string
  rawId: string
  type: string
  response: {
    attestationObject: string
    clientDataJSON: string
    transports: string[]
  }
  clientExtensionResults: Record<string, unknown>
}

/** Assinatura de `navigator.credentials.get`, no JSON de `POST auth/passkeys/login`. */
export interface AuthenticationResponseJson {
  id: string
  rawId: string
  type: string
  response: {
    authenticatorData: string
    clientDataJSON: string
    signature: string
    userHandle: string | null
  }
  clientExtensionResults: Record<string, unknown>
}

/** O navegador tem WebAuthn (`PublicKeyCredential` e `navigator.credentials`). */
export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'PublicKeyCredential' in window &&
    typeof navigator !== 'undefined' &&
    !!navigator.credentials &&
    typeof navigator.credentials.create === 'function' &&
    typeof navigator.credentials.get === 'function'
  )
}

/** O aparelho tem autenticador de plataforma com verificação da pessoa (digital, rosto, PIN do sistema). */
export async function hasPlatformAuthenticator(): Promise<boolean> {
  if (!isWebAuthnSupported()) return false
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  } catch {
    return false
  }
}

export function bufferToBase64Url(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function base64UrlToBuffer(value: string): ArrayBuffer {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

function toDescriptors(items: DescriptorJson[] | undefined): PublicKeyCredentialDescriptor[] | undefined {
  if (!items || items.length === 0) return undefined
  return items.map((item) => ({
    type: 'public-key',
    id: base64UrlToBuffer(item.id),
    transports: item.transports as AuthenticatorTransport[] | undefined,
  }))
}

export function toCreationOptions(json: CreationOptionsJson): PublicKeyCredentialCreationOptions {
  return {
    rp: json.rp,
    user: {
      id: base64UrlToBuffer(json.user.id),
      name: json.user.name,
      displayName: json.user.displayName,
    },
    challenge: base64UrlToBuffer(json.challenge),
    pubKeyCredParams: json.pubKeyCredParams,
    timeout: json.timeout,
    excludeCredentials: toDescriptors(json.excludeCredentials),
    authenticatorSelection: json.authenticatorSelection,
    attestation: json.attestation,
    extensions: json.extensions as AuthenticationExtensionsClientInputs | undefined,
  }
}

export function toRequestOptions(json: RequestOptionsJson): PublicKeyCredentialRequestOptions {
  return {
    challenge: base64UrlToBuffer(json.challenge),
    timeout: json.timeout,
    rpId: json.rpId,
    allowCredentials: toDescriptors(json.allowCredentials),
    userVerification: json.userVerification,
    extensions: json.extensions as AuthenticationExtensionsClientInputs | undefined,
  }
}

type AttestationWithTransports = AuthenticatorAttestationResponse & { getTransports?: () => string[] }

/** A credencial recém-criada no JSON que `POST auth/passkeys/register` espera (todos os campos que a API exige). */
export function registrationToJson(credential: PublicKeyCredential): RegistrationResponseJson {
  const response = credential.response as AttestationWithTransports
  return {
    id: credential.id,
    rawId: bufferToBase64Url(credential.rawId),
    type: credential.type,
    response: {
      attestationObject: bufferToBase64Url(response.attestationObject),
      clientDataJSON: bufferToBase64Url(response.clientDataJSON),
      transports: typeof response.getTransports === 'function' ? response.getTransports() : [],
    },
    clientExtensionResults: (credential.getClientExtensionResults() ?? {}) as Record<string, unknown>,
  }
}

/** A assinatura do login no JSON que `POST auth/passkeys/login` espera. */
export function authenticationToJson(credential: PublicKeyCredential): AuthenticationResponseJson {
  const response = credential.response as AuthenticatorAssertionResponse
  return {
    id: credential.id,
    rawId: bufferToBase64Url(credential.rawId),
    type: credential.type,
    response: {
      authenticatorData: bufferToBase64Url(response.authenticatorData),
      clientDataJSON: bufferToBase64Url(response.clientDataJSON),
      signature: bufferToBase64Url(response.signature),
      userHandle: response.userHandle ? bufferToBase64Url(response.userHandle) : null,
    },
    clientExtensionResults: (credential.getClientExtensionResults() ?? {}) as Record<string, unknown>,
  }
}

/** Erro do navegador (cancelou, não suportado, origem errada…) em português, sem travar o login por senha. */
export function describeWebAuthnError(error: unknown, action: 'create' | 'get'): string {
  const name = error instanceof DOMException ? error.name : (error as { name?: string } | null)?.name
  switch (name) {
    case 'NotAllowedError':
      return action === 'create'
        ? 'Cadastro cancelado ou sem resposta do aparelho. Se quiser, tente de novo.'
        : 'Leitura cancelada ou sem resposta do aparelho. Tente de novo ou entre com a senha.'
    case 'InvalidStateError':
      return 'Este aparelho já tem a biometria cadastrada nesta conta.'
    case 'NotSupportedError':
      return 'Este navegador não permite usar a biometria.'
    case 'SecurityError':
      return 'A biometria só funciona no endereço oficial do site (HTTPS).'
    case 'AbortError':
      return 'Pedido cancelado.'
    default:
      return action === 'create'
        ? 'Não foi possível cadastrar a biometria. Tente de novo.'
        : 'Não foi possível ler a biometria. Tente de novo ou entre com a senha.'
  }
}

/** Depois de um login por biometria o app lembra e destaca o botão na próxima vez. */
export const PREFER_PASSKEY_KEY = 'poker_prefer_passkey'

export function readPreferPasskey(): boolean {
  try {
    return localStorage.getItem(PREFER_PASSKEY_KEY) === '1'
  } catch {
    return false
  }
}

export function writePreferPasskey(value: boolean): void {
  try {
    if (value) localStorage.setItem(PREFER_PASSKEY_KEY, '1')
    else localStorage.removeItem(PREFER_PASSKEY_KEY)
  } catch {
    // navegador sem armazenamento: só não lembra
  }
}
