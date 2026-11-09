import { useCallback, useState } from 'react'

export interface GeoPoint {
  lat: number
  lng: number
}

export type GeolocationState =
  | { status: 'idle'; point: null; error: null }
  | { status: 'asking'; point: null; error: null }
  | { status: 'granted'; point: GeoPoint; error: null }
  | { status: 'denied' | 'unavailable' | 'error'; point: null; error: string }

const IDLE: GeolocationState = { status: 'idle', point: null, error: null }

/**
 * Localização do navegador (SPEC-20261108-1639, D4): pedida SÓ quando a pessoa toca em "Usar minha localização" (nunca
 * ao abrir a tela), guardada só na memória desta tela e enviada só na consulta — nada vai para o localStorage nem para o
 * servidor além da própria busca. Negada ou indisponível: a tela cai na cidade/UF do perfil.
 */
export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>(IDLE)
  const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator

  const request = useCallback(() => {
    if (!supported) {
      setState({ status: 'unavailable', point: null, error: 'Este navegador não informa a localização.' })
      return
    }
    setState({ status: 'asking', point: null, error: null })
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setState({
          status: 'granted',
          point: { lat: Math.round(position.coords.latitude * 1e5) / 1e5, lng: Math.round(position.coords.longitude * 1e5) / 1e5 },
          error: null,
        })
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED)
          setState({ status: 'denied', point: null, error: 'Você não permitiu a localização. Usamos a cidade do seu perfil.' })
        else setState({ status: 'error', point: null, error: 'Não deu para achar a sua localização agora. Usamos a cidade do seu perfil.' })
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    )
  }, [supported])

  const clear = useCallback(() => setState(IDLE), [])

  return { ...state, supported, request, clear }
}
