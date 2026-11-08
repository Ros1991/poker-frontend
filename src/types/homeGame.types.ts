import type { PlanName } from './plan.types'
import type { PixKeyType } from '../utils/pix'

/** Quem vê o endereço completo do home game (SPEC-20261108-1634): só aprovados (padrão) ou todo mundo */
export type AddressVisibility = 'ApprovedOnly' | 'Public'
/** Nível que achou as coordenadas: o endereço com número, a rua ou só o CEP */
export type GeocodePrecision = 'Address' | 'Street' | 'PostalCode'
export type GeocodeStatus = 'none' | 'pending' | 'located' | 'failed'

/** `GET cep/{cep}`: o endereço do ViaCEP para preencher o formulário */
export interface CepLookup {
  /** Só os 8 dígitos */
  cep: string
  street: string | null
  /** Complemento que o ViaCEP manda (ex.: "de 1000 a 2000 - lado par") — dica, não preenche */
  complement: string | null
  district: string | null
  city: string | null
  state: string | null
}

/** Campos de endereço do home game, como a tela edita (SPEC-20261108-1634) */
export interface HomeGameAddressRequest {
  /** CEP com ou sem máscara (8 dígitos) ou vazio */
  postalCode?: string | null
  street?: string | null
  number?: string | null
  complement?: string | null
  district?: string | null
  city?: string | null
  state?: string | null
  addressVisibility?: AddressVisibility | null
}

export interface HomeGame {
  id: string
  ownerId: string
  name: string
  description: string | null
  location: string | null
  logoUrl: string | null
  pixKey: string | null
  pixBeneficiary: string | null
  timezone: string
  defaultBuyIn: number | null
  defaultRebuy: number | null
  defaultAddon: number | null
  isActive: boolean
  /**
   * Home game principal da conta do dono (SPEC-20261029-1723): toda conta tem um, nunca excluível. No Mesa e no Clube
   * é o único e a interface não fala em "home game" (a conta é o clube); só a Liga cria outros (até 3 com ele).
   */
  isPrimary?: boolean
  /** O principal ainda tem o nome padrão "Clube de <nome do dono>" (dica "Dê um nome ao seu clube"). */
  isNameDefault?: boolean
  /**
   * Nome que a interface mostra: `null` no principal de dono Mesa (= "sem home game": no Mesa não existe nome de
   * clube; use o nome da conta onde precisar de rótulo); senão o nome (o "nome do clube" no Clube/Liga).
   */
  displayName?: string | null
  /**
   * Quem está logado gerencia este home game: dono, membro administrador ou Admin do sistema (SPEC-20261029-1724). O
   * menu usa para mostrar Membros e Configurações.
   */
  canManage?: boolean
  memberCount: number
  tournamentCount: number
  createdAt: string
  // Endereço e coordenadas (SPEC-20261108-1634). Quem gerencia recebe tudo; os outros recebem só cidade, UF e bairro
  // (rua, número e complemento quando `addressVisibility` é Public) e nunca as coordenadas nem o `geocodeStatus`.
  /** CEP só com os 8 dígitos (só para quem gerencia) */
  postalCode?: string | null
  street?: string | null
  number?: string | null
  complement?: string | null
  /** Bairro */
  district?: string | null
  city?: string | null
  /** UF (2 letras) */
  state?: string | null
  latitude?: number | null
  longitude?: number | null
  geocodedAt?: string | null
  /** Nível que achou as coordenadas */
  geocodePrecision?: GeocodePrecision | null
  /** Só para quem gerencia: sem endereço geocodificável, na fila, localizado ou falhou */
  geocodeStatus?: GeocodeStatus | null
  addressVisibility?: AddressVisibility
  /** Tem CEP ou cidade (o aviso "Complete o endereço do clube" some) */
  hasAddress?: boolean
  // SPEC-20261023-1205: o plano que vale aqui é o do DONO (efetivo), não o de quem está logado.
  /** Plano efetivo do dono do home game */
  ownerPlan?: PlanName
  /** Recursos exclusivos liberados pelo plano do dono — use `hasFeature(homeGame.planFeatures, 'Rankings')` */
  planFeatures?: string[]
}

export interface HomeGameMember {
  id: string
  homeGameId: string
  userId: string
  userName: string
  userEmail: string
  userPhotoUrl: string | null
  personId: string | null
  personName: string | null
  personNickname: string | null
  personPhotoUrl: string | null
  isAdmin: boolean
  joinedAt: string
  isActive: boolean
}

export interface AddMemberRequest {
  userId: string
  personId?: string
  isAdmin: boolean
}

export interface CreateHomeGameRequest extends HomeGameAddressRequest {
  name: string
  description?: string
  /** Ponto de referência (texto livre), opcional desde o endereço estruturado */
  location?: string
  logoUrl?: string
  pixKey?: string | null
  /** Tipo escolhido da chave (SPEC-20261023-1218); null = a API detecta */
  pixKeyType?: PixKeyType | null
  pixBeneficiary?: string | null
  timezone?: string
  defaultBuyIn?: number | null
  defaultRebuy?: number | null
  defaultAddon?: number | null
}

export type UpdateHomeGameRequest = Partial<CreateHomeGameRequest>

/**
 * GET HomeGames/{id}/deletion-summary (SPEC-20261026-1126): o que some junto com o home game. Só o dono e o Admin do
 * sistema leem. `blockedMessage` preenchido = a exclusão é recusada: o principal da conta (SPEC-20261029-1723, nunca
 * excluído) ou há torneio em andamento.
 */
export interface HomeGameDeletionSummary {
  homeGameId: string
  name: string
  ownerId: string
  ownerName: string | null
  /** Principal da conta (SPEC-20261029-1723): vem com o `blockedMessage` */
  isPrimary?: boolean
  tournaments: number
  players: number
  rankings: number
  /** Membros além do dono (perdem o acesso) */
  members: number
  blockingTournamentId: string | null
  blockingTournamentName: string | null
  blockedMessage: string | null
}
