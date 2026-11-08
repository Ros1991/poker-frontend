import { useEffect, useRef, useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../ui/Button'
import { cn } from '../../utils/cn'
import {
  RESULT_CARD_SIZE,
  canvasToBlob,
  drawResultCard,
  resultFileName,
  resultShareText,
} from './resultCardCanvas'
import type { ResultCardData } from './resultCardCanvas'

interface ResultCardProps {
  data: ResultCardData
  className?: string
}

/**
 * Cartão de resultado (SPEC-20261108-1633): imagem gerada no navegador ("3º lugar · R$ 300 · 2 eliminações · Clube ·
 * 01/11") com "Compartilhar" (Web Share com o arquivo, quando o aparelho aceita; senão só o texto; sem Web Share, baixa)
 * e "Baixar imagem" (PNG). Aparece no torneio terminado da área do jogador. O desenho está em resultCardCanvas.ts.
 */
export function ResultCard({ data, className }: ResultCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState<'share' | 'download' | null>(null)
  const shareSupported = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  // Redesenha quando os dados mudam (comparados pelo conteúdo, não pela referência do objeto)
  const key = JSON.stringify(data)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    void drawResultCard(canvas, JSON.parse(key) as ResultCardData).then(() => {
      if (!cancelled) setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [key])

  async function download(): Promise<void> {
    const canvas = canvasRef.current
    if (!canvas) return
    setBusy('download')
    try {
      const blob = await canvasToBlob(canvas)
      if (!blob) throw new Error('sem imagem')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = resultFileName(data)
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      toast.success('Imagem salva.')
    } catch {
      toast.error('Não consegui gerar a imagem. Tente de novo.')
    } finally {
      setBusy(null)
    }
  }

  async function share(): Promise<void> {
    const canvas = canvasRef.current
    if (!canvas) return
    setBusy('share')
    try {
      const blob = await canvasToBlob(canvas)
      const file = blob ? new File([blob], resultFileName(data), { type: 'image/png' }) : null
      const text = resultShareText(data)
      if (file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: data.tournamentName, text })
      } else if (typeof navigator.share === 'function') {
        await navigator.share({ title: data.tournamentName, text })
      } else {
        await download()
      }
    } catch (err) {
      // Fechar o seletor do aparelho não é erro
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        toast.error('Não consegui compartilhar. Baixe a imagem e mande pelo app.')
      }
    } finally {
      setBusy(null)
    }
  }

  return (
    <section
      className={cn('space-y-3 rounded-2xl border border-border-default bg-bg-secondary p-4', className)}
      data-result-card
      data-result-card-ready={ready ? '1' : '0'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-text-primary">Cartão de resultado</h2>
        <span className="text-xs text-text-secondary">Para o WhatsApp e as redes</span>
      </div>
      <canvas
        ref={canvasRef}
        width={RESULT_CARD_SIZE}
        height={RESULT_CARD_SIZE}
        className="mx-auto aspect-square w-full max-w-sm rounded-2xl border border-border-default shadow-sm"
        aria-label="Imagem com o seu resultado neste torneio"
        role="img"
      />
      <div className="flex flex-wrap gap-2">
        {shareSupported && (
          <Button variant="primary" size="sm" onClick={() => void share()} disabled={!ready || busy !== null} data-result-share>
            <Share2 className="h-4 w-4" aria-hidden />
            Compartilhar
          </Button>
        )}
        <Button
          variant={shareSupported ? 'secondary' : 'primary'}
          size="sm"
          onClick={() => void download()}
          disabled={!ready || busy !== null}
          data-result-download
        >
          <Download className="h-4 w-4" aria-hidden />
          Baixar imagem
        </Button>
      </div>
    </section>
  )
}
