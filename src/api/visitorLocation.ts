/** Cabeçalho com a localização do visitante, nos dois endpoints que calculam distância (SPEC-20261108-1639, revisão) */
export const VISITOR_LOCATION_HEADER = 'X-Visitor-Location'

/**
 * `{ 'X-Visitor-Location': 'lat,lng' }` quando a pessoa permitiu a localização; vazio sem ela. Sempre no cabeçalho, nunca
 * na query string (que fica no histórico do navegador, em logs e em referers).
 */
export function visitorLocationHeaders(lat?: number | null, lng?: number | null): Record<string, string> {
  if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return {}
  return { [VISITOR_LOCATION_HEADER]: `${lat},${lng}` }
}
