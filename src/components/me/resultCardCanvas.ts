// Desenho do cartão de resultado (SPEC-20261108-1633) num canvas 1080×1080: marca, clube, torneio, data, posição, prêmio e
// eliminações. Separado do componente (ResultCard.tsx) para o arquivo do componente só exportar componente (fast refresh).

/** O que o cartão desenha: só números da própria conta e o que é público do torneio */
export interface ResultCardData {
  clubName: string
  tournamentName: string
  /** ISO da data do torneio */
  date: string
  /** Posição final da conta (null = terminou sem posição registrada) */
  position: number | null
  totalEntries: number
  /** Prêmio em reais (null/0 = sem prêmio) */
  prizeAmount: number | null
  /** Bounties ganhos (só no knockout) */
  bountyWon: number | null
  eliminations: number
  rebuyCount: number
  addonCount: number
}

export const RESULT_CARD_SIZE = 1080
const LOGO_SRC = '/brand/logo-completa.png'

export const RESULT_BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
export const RESULT_DATE = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })

/** Lê um token de cor do tema (`--color-…` de globals.css): nada de cor crua no código */
function token(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/** Quebra o texto em até `maxLines` linhas que cabem em `maxWidth`; a última ganha "…" se sobrar */
function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/)
  const lines: string[] = []
  let current = ''
  let overflow = false
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate
    } else {
      if (lines.length === maxLines - 1) {
        overflow = true
        break
      }
      lines.push(current)
      current = word
    }
  }
  if (current && lines.length < maxLines) lines.push(current)
  if (overflow) {
    let last = lines[maxLines - 1]
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1)
    lines[maxLines - 1] = `${last.trimEnd()}…`
  }
  return lines.slice(0, maxLines)
}

function positionLabel(position: number | null): { big: string; small: string } {
  if (position === 1) return { big: 'Campeão', small: '1º lugar' }
  if (position == null) return { big: 'Joguei', small: 'sem posição registrada' }
  return { big: `${position}º`, small: 'lugar' }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Texto do compartilhamento: "Torneio: 3º lugar · R$ 300 · 2 eliminações · Clube · 01/11/2026" */
export function resultShareText(data: ResultCardData): string {
  const parts = [
    data.position === 1 ? 'Campeão' : data.position != null ? `${data.position}º lugar` : 'Joguei',
    data.prizeAmount ? RESULT_BRL.format(data.prizeAmount) : null,
    `${data.eliminations} ${data.eliminations === 1 ? 'eliminação' : 'eliminações'}`,
    data.clubName,
    RESULT_DATE.format(new Date(data.date)),
  ].filter(Boolean)
  return `${data.tournamentName}: ${parts.join(' · ')}`
}

/** Nome do arquivo PNG: "resultado-<torneio>-<data>.png", sem acentos */
export function resultFileName(data: ResultCardData): string {
  const base = `${data.tournamentName} ${RESULT_DATE.format(new Date(data.date))}`
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
  return `resultado-${base || 'torneio'}.png`
}

/**
 * Desenha o cartão (1080×1080) no canvas. As cores vêm dos tokens do tema (brand-navy, brand-gold, bg-card…) lidos do
 * CSS, nunca cruas; a marca do rodapé é a imagem da logo (que já traz o nome — sem repetir em texto).
 */
export async function drawResultCard(canvas: HTMLCanvasElement, data: ResultCardData): Promise<void> {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const size = RESULT_CARD_SIZE
  canvas.width = size
  canvas.height = size

  const navy = token('--color-brand-navy', token('--color-text-primary', 'currentColor'))
  const gold = token('--color-brand-gold', token('--color-accent-gold', 'currentColor'))
  const paper = token('--color-bg-card', token('--color-bg-primary', 'currentColor'))
  const muted = token('--color-bg-tertiary', paper)
  const family = getComputedStyle(document.body).fontFamily || 'sans-serif'
  const font = (weight: number, px: number) => `${weight} ${px}px ${family}`

  // Fundo marinho com uma faixa dourada no topo
  ctx.fillStyle = navy
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = gold
  ctx.fillRect(0, 0, size, 14)

  // Clube e torneio
  ctx.fillStyle = gold
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.font = font(700, 34)
  ctx.fillText(data.clubName.toUpperCase(), size / 2, 120, size - 160)

  ctx.fillStyle = paper
  ctx.font = font(800, 60)
  const nameLines = wrapLines(ctx, data.tournamentName, size - 160, 2)
  nameLines.forEach((line, i) => ctx.fillText(line, size / 2, 200 + i * 70))
  const afterName = 200 + (nameLines.length - 1) * 70

  ctx.fillStyle = muted
  ctx.font = font(500, 34)
  ctx.fillText(RESULT_DATE.format(new Date(data.date)), size / 2, afterName + 56)

  // Posição (o centro do cartão)
  const label = positionLabel(data.position)
  ctx.fillStyle = gold
  ctx.font = font(900, data.position === 1 ? 150 : data.position == null ? 130 : 230)
  ctx.fillText(label.big, size / 2, 600)
  ctx.fillStyle = paper
  ctx.font = font(600, 40)
  ctx.fillText(
    data.position != null ? `${label.small} · ${data.totalEntries} ${data.totalEntries === 1 ? 'jogador' : 'jogadores'}` : label.small,
    size / 2,
    660,
  )

  // Números: prêmio, eliminações, bounties, rebuys/add-ons (até 3)
  const facts: { value: string; label: string }[] = []
  if (data.prizeAmount != null && data.prizeAmount > 0) facts.push({ value: RESULT_BRL.format(data.prizeAmount), label: 'prêmio' })
  facts.push({ value: String(data.eliminations), label: data.eliminations === 1 ? 'eliminação' : 'eliminações' })
  if (data.bountyWon != null && data.bountyWon > 0) facts.push({ value: RESULT_BRL.format(data.bountyWon), label: 'em bounties' })
  if (facts.length < 3 && data.rebuyCount > 0) facts.push({ value: String(data.rebuyCount), label: data.rebuyCount === 1 ? 'rebuy' : 'rebuys' })
  if (facts.length < 3 && data.addonCount > 0) facts.push({ value: String(data.addonCount), label: data.addonCount === 1 ? 'add-on' : 'add-ons' })
  const slot = (size - 160) / facts.length
  facts.forEach((fact, i) => {
    const x = 80 + slot * i + slot / 2
    ctx.fillStyle = paper
    ctx.font = font(800, 52)
    ctx.fillText(fact.value, x, 790, slot - 24)
    ctx.fillStyle = muted
    ctx.font = font(500, 28)
    ctx.fillText(fact.label, x, 832, slot - 24)
  })
  ctx.fillStyle = gold
  ctx.globalAlpha = 0.6
  ctx.fillRect(200, 716, size - 400, 2)
  ctx.globalAlpha = 1

  // Marca no rodapé, numa caixa clara (a logo é desenhada para fundo claro)
  const logo = await loadImage(LOGO_SRC)
  if (logo && logo.naturalWidth > 0) {
    const h = 110
    const w = Math.min(size - 160, (logo.naturalWidth / logo.naturalHeight) * h)
    const hh = (w / logo.naturalWidth) * logo.naturalHeight
    const pad = 22
    ctx.fillStyle = paper
    roundRect(ctx, (size - w) / 2 - pad, 1000 - hh - pad, w + pad * 2, hh + pad * 2, 24)
    ctx.fill()
    ctx.drawImage(logo, (size - w) / 2, 1000 - hh, w, hh)
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'))
}
