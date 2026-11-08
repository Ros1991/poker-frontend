/**
 * Consulta de CEP (SPEC-20261108-1634): `GET cep/{cep}` — o servidor pergunta ao ViaCEP (cache em memória por CEP); o
 * navegador nunca chama o ViaCEP. 400 CEP fora de formato; 404 não encontrado; 503 ViaCEP fora do ar (a tela libera
 * preencher à mão nos dois casos).
 */
import apiClient from './client'
import type { CepLookup } from '../types/homeGame.types'

export async function lookupCep(cep: string): Promise<CepLookup> {
  const digits = cep.replace(/\D/g, '')
  const response = await apiClient.get<CepLookup>(`/cep/${digits}`)
  return response.data
}
