import type { ReactNode } from 'react'

// Só http(s) explícito; pontuação final comum fica fora do link
const URL_RE = /https?:\/\/[^\s<>"']+/g
const TRAILING = /[.,;:!?)\]}]+$/

/**
 * Texto puro da mensagem (SPEC-20261108-1638) com os links http/https clicáveis. Nada de HTML: cada pedaço é texto
 * escapado pelo React e os links saem com `rel="noopener noreferrer"` e `target="_blank"`. Quebras de linha são
 * preservadas pelo `whitespace-pre-wrap` de quem usa.
 */
export function Linkified({ text }: { text: string }) {
  const parts: ReactNode[] = []
  let last = 0
  let key = 0
  for (const match of text.matchAll(URL_RE)) {
    const start = match.index ?? 0
    let url = match[0]
    const trailing = TRAILING.exec(url)
    if (trailing) url = url.slice(0, url.length - trailing[0].length)
    if (start > last) parts.push(text.slice(last, start))
    parts.push(
      <a
        key={key++}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all underline underline-offset-2 hover:opacity-80"
        data-message-link
      >
        {url}
      </a>,
    )
    last = start + url.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}
