// "Meu perfil" (SPEC-20261023-1211): espelho dos DTOs de me/* (ProfileRequests.cs / ProfileResponses.cs).
import type { PlanName } from './plan.types'
import type { ExternalProviderName } from './auth.types'

/** `GET/PUT me`, `POST/DELETE me/photo`. */
export interface Profile {
  id: string
  email: string
  /** Nome da conta (é o `name` do usuário da sessão) */
  fullName: string
  nickname: string | null
  /** 55 + DDD + número, só dígitos (ou o valor antigo até a pessoa salvar) */
  whatsapp: string | null
  photoUrl: string | null
  role: string
  /** Falso = a conta só entra pelo Google (pode definir senha pelo link) */
  hasPassword: boolean
  /** E-mail de retransmissão da Apple: o perfil oferece "Copiar" */
  emailIsPrivateRelay: boolean
  emailConfirmedAt: string | null
  createdAt: string
  lastLoginAt: string | null
  /**
   * Home games dos quais a conta é dona ALÉM do principal (com algum, excluir a conta fica bloqueado). O principal
   * (SPEC-20261029-1723) não conta: ele é excluído junto com a conta.
   */
  ownedHomeGames: number
  effectivePlan: PlanName
  // Boas-vindas (SPEC-20261023-1212). Opcionais para não quebrar quem monta Profile à mão.
  /** Verdadeiro = a conta ainda não passou pelas boas-vindas: o site leva a /boas-vindas */
  needsOnboarding?: boolean
  onboardedAt?: string | null
  /** A foto atual veio do Google (não foi enviada pelo site): as boas-vindas perguntam se fica */
  photoFromProvider?: boolean
  /** Plano pago pedido (Clube/Liga) — o plano só muda pelo Admin */
  requestedPlan?: PlanName | null
  requestedPlanAt?: string | null
  // Perfil público e privacidade (SPEC-20261108-1636)
  /** Apelido da URL do perfil público (`/jogador/<handle>`), único, minúsculas */
  handle: string
  city: string | null
  /** UF (2 letras) */
  state: string | null
  bio: string | null
  profileVisibility: ProfileVisibility
  /** Vale a partir da SPEC-20261108-1637 (amigos) */
  friendRequestsFrom: FriendRequestsFrom
  /** Vale a partir da SPEC-20261108-1638 (mensagens) */
  messagesFrom: MessagesFrom
  /** Aparecer no "jogou com você" dos outros (e ver o próprio) */
  showInPlayedWith: boolean
  /** Mostrar o WhatsApp da conta aos jogadores dos torneios que ela organiza ("Chamar o organizador"); padrão desligado */
  showWhatsappToPlayers: boolean
}

/** Quem vê o perfil público completo */
export type ProfileVisibility = 'Everyone' | 'Friends' | 'Nobody'
/** De quem a conta aceita pedido de amizade */
export type FriendRequestsFrom = 'Everyone' | 'PlayedWith' | 'Nobody'
/** De quem a conta aceita mensagem */
export type MessagesFrom = 'Friends' | 'FriendsAndOrganizers'

/** `PUT me/public-profile` (SPEC-20261108-1636): vazio = apaga; 400 com a mensagem quando o handle não serve ou já é usado */
export interface UpdatePublicProfileRequest {
  handle: string
  city?: string | null
  state?: string | null
  bio?: string | null
}

/** `PUT me/privacy` (SPEC-20261108-1636): campo ausente = não mexe */
export interface UpdatePrivacyRequest {
  profileVisibility?: ProfileVisibility
  friendRequestsFrom?: FriendRequestsFrom
  messagesFrom?: MessagesFrom
  showInPlayedWith?: boolean
  showWhatsappToPlayers?: boolean
}

export interface UpdateProfileRequest {
  fullName: string
  nickname?: string | null
  /** Com ou sem 55/máscara; o servidor grava 55 + DDD + número. Vazio = sem WhatsApp */
  whatsapp?: string | null
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface ChangePasswordResponse {
  message: string
  otherSessionsRevoked: number
}

export interface PasswordSetupLinkResponse {
  message: string
  /** Para onde foi o link, mascarado ("ro***@gmail.com") */
  email: string
}

export interface ExternalLoginAccount {
  email: string | null
  connectedAt: string
  lastUsedAt: string | null
}

export interface ExternalLoginItem {
  provider: ExternalProviderName
  displayName: string
  /** Ligado no servidor (dá para conectar agora) */
  enabled: boolean
  clientId: string | null
  connected: boolean
  accounts: ExternalLoginAccount[]
  /** Falso = é a única forma de entrar: desconectar é bloqueado */
  canDisconnect: boolean
}

/** `GET me/logins` (e a resposta de conectar/desconectar). */
export interface ExternalLogins {
  hasPassword: boolean
  providers: ExternalLoginItem[]
}

export interface ConnectExternalLoginRequest {
  idToken: string
  nonce: string
}

export type DeviceType = 'desktop' | 'mobile' | 'tablet' | 'unknown'

/** `GET me/sessions`: um aparelho conectado. */
export interface DeviceSession {
  id: string
  /** "Chrome no Windows", "Safari no iPhone"… */
  label: string
  browser: string
  platform: string
  deviceType: DeviceType
  createdAt: string
  lastUsedAt: string | null
  /** Como entrou: "Password", "Passkey" (biometria), "Google"…; nulo nas sessões anteriores (SPEC-20261210-1401) */
  method?: string | null
  /** É este aparelho */
  current: boolean
}

/**
 * `DELETE me`: "EXCLUIR" + a senha (conta com senha) ou, sem senha, o ID token de um login com o Google feito agora
 * (com o nonce que a API emitiu para o botão).
 */
export interface DeleteAccountRequest {
  confirmation: string
  password?: string
  idToken?: string
  nonce?: string
}

/** Texto que a pessoa digita para confirmar a exclusão. */
export const DELETE_CONFIRMATION_WORD = 'EXCLUIR'
