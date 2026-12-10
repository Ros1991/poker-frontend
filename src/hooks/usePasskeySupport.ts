import { useEffect, useState } from 'react'
import { hasPlatformAuthenticator } from '../utils/webauthn'

/**
 * O aparelho pode usar biometria pelo WebAuthn? `null` enquanto o navegador responde
 * (`isUserVerifyingPlatformAuthenticatorAvailable` é assíncrono); `false` sem suporte — aí os botões nem aparecem.
 */
export function usePasskeySupport(): boolean | null {
  const [supported, setSupported] = useState<boolean | null>(null)
  useEffect(() => {
    let cancelled = false
    void hasPlatformAuthenticator().then((value) => {
      if (!cancelled) setSupported(value)
    })
    return () => {
      cancelled = true
    }
  }, [])
  return supported
}
