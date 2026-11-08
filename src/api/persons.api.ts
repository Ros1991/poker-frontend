import apiClient from './client'
import type {
  AccountLookup,
  Person,
  CreatePersonRequest,
  UpdatePersonRequest,
} from '../types/person.types'

export async function getByHomeGame(
  homeGameId: string,
  type?: 'Jogador' | 'Dealer',
): Promise<Person[]> {
  const response = await apiClient.get<Person[]>('/Persons', {
    params: { homeGameId, type },
  })
  return response.data
}

export async function getById(id: string): Promise<Person> {
  const response = await apiClient.get<Person>(`/Persons/${id}`)
  return response.data
}

export async function create(data: CreatePersonRequest): Promise<Person> {
  const response = await apiClient.post<Person>('/Persons', data)
  return response.data
}

export async function update(
  id: string,
  data: UpdatePersonRequest,
): Promise<Person> {
  const response = await apiClient.put<Person>(`/Persons/${id}`, data)
  return response.data
}

export async function remove(id: string): Promise<void> {
  await apiClient.delete(`/Persons/${id}`)
}

/** Foto já recortada (JPEG 512 × 512) — SPEC-20261023-1213 */
export async function uploadPhoto(id: string, photo: Blob): Promise<Person> {
  const formData = new FormData()
  formData.append('file', photo, 'foto.jpg')
  const response = await apiClient.post<Person>(
    `/Persons/${id}/photo`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  )
  return response.data
}

/** Remove a foto (só o organizador) */
/** Solta o vínculo do jogador com a conta (SPEC-20261108-1632): só quem gerencia o home game (ou o Admin) */
export async function unlinkUser(id: string): Promise<Person> {
  const response = await apiClient.delete<Person>(`/Persons/${id}/user-link`)
  return response.data
}

export async function removePhoto(id: string): Promise<Person> {
  const response = await apiClient.delete<Person>(`/Persons/${id}/photo`)
  return response.data
}

export interface PlayerHistoryItem {
  tournamentId: string
  tournamentName: string
  date: string
  position: number
  prize: number
  points: number
}

export async function getHistory(id: string): Promise<PlayerHistoryItem[]> {
  const response = await apiClient.get<PlayerHistoryItem[]>(
    `/Persons/${id}/history`,
  )
  return response.data
}

/**
 * "Já conhecemos este jogador" (SPEC-20261029-1725): conta confirmada com o e-mail (nome, apelido e foto). Só quem
 * gerencia o home game (dono, membro administrador ou Admin); fora disso 403. Escopo pelo home game ou pelo torneio.
 */
export async function lookupEmail(
  email: string,
  scope: { homeGameId?: string; tournamentId?: string },
): Promise<AccountLookup> {
  const response = await apiClient.get<AccountLookup>('/Persons/lookup-email', {
    params: { email, ...scope },
  })
  return response.data
}
