// Separa una respuesta en las partes que el mod dibuja distinto. Todo lo demás
// queda como `prose` y lo dibuja el motor, con sus enlaces y sus colores.

export type Span = { text: string; isBold?: boolean; isItalic?: boolean; isCode?: boolean }

export type Block =
  | { kind: 'prose'; text: string }
  | { kind: 'code'; lang: string; text: string; source: string }
  | { kind: 'table'; head: string[]; rows: string[][]; source: string }
  | { kind: 'answer'; text: string }
  /** `isOpen`: algo que solo la persona puede dar, sin opciones para elegir. */
  | { kind: 'decision'; title: string; text: string; isOpen?: true }

export type Section = { title?: string; blocks: Block[] }

const FENCE = /^\s{0,3}(`{3,}|~{3,})/
const TOPIC = /^#{1,2}\s+(.+?)\s*#*\s*$/
const DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/
const CALLOUT = /^\*\*\s*(respuesta|answer|decisi[oó]n|decision|te toca|your turn)\s*:?\s*\*\*\s*:?\s*(.*)$/i

const SUBTOPIC = /^###\s+(.+?)\s*#*\s*$/
const BOLD_LINE = /^\*\*([^*]{2,60}?)\s*:?\*\*\s*:?\s*$/
const LEAD = /^\*\*\s*(?:respuesta|resultado|conclusi[oó]n|recomendaci[oó]n|answer|result|conclusion|recommendation)(?:\s+principal)?\s*:?\s*\*\*\s*:?\s+(\S.*)$/i
const BARE_DECISION = /^\*\*\s*(decisi[oó]n|decision|te toca|your turn)\s*:?\s*\*\*\s*:?\s+(\S.*)$/i
const OPEN = /^(te toca|your turn)$/i
const ITEM = /^\s{0,3}(?:[-*•]|(\d{1,2}|[A-Za-z])[.)])\s+(\S.*)$/
const CHOICE = /\b(cu[aá]l(?:es)?|prefieres|eliges|escoges|opci[oó]n|which|prefer|choose|option)(?![\p{L}])/iu

/**
 * Claude no siempre usa las marcas pedidas. Si una respuesta no trae títulos
 * `##`, valen como temas sus `###` o sus líneas en negrita, siempre que haya
 * al menos dos.
 */
function topicMark(lines: string[]): RegExp {
  const open: string[] = []
  let fence: string | undefined
  for (const [n, line] of lines.entries()) {
    const mark = FENCE.exec(line)?.[1]
    if (fence === undefined && mark === undefined) open.push(BOLD_LINE.test(line) && (lines[n - 1] ?? '').trim() !== '' ? '' : line)
    else if (fence === undefined) fence = mark
    else if (line.trim().startsWith(fence) && /^[`~]+$/.test(line.trim())) fence = undefined
  }
  if (open.some(line => TOPIC.test(line))) return TOPIC
  return [SUBTOPIC, BOLD_LINE].find(mark => open.filter(line => mark.test(line)).length >= 2) ?? TOPIC
}

/** Una pregunta final que pide elegir entre las opciones de la lista de arriba. */
function askedAtEnd(text: string): { before: string; title: string; options: string } | undefined {
  if (/^\s{0,3}(`{3,}|~{3,})/m.test(text)) return undefined
  const parts = text.split(/\n\s*\n/)
  const title = parts.pop()!.trim()
  if (title.includes('\n') || !/\?\**$/.test(title) || !CHOICE.test(title)) return undefined
  const options: string[] = []
  while (parts.length > 0 && ITEM.test(parts[parts.length - 1]!.split('\n')[0]!)) options.unshift(...parts.pop()!.split('\n'))
  const items = options.filter(line => ITEM.test(line)).length
  if (items < 2 || items > 6) return undefined
  const marked = options.map(line => line.replace(ITEM, (_, name: string | undefined, rest: string) => (name ? `- **${name}.** ${rest}` : `- ${rest}`)))
  return { before: parts.join('\n\n'), title: plain(title), options: marked.join('\n') }
}

export function parse(text: string): Section[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const mark = topicMark(lines)
  const sections: Section[] = [{ blocks: [] }]
  let prose: string[] = []

  const current = () => sections[sections.length - 1]!
  const flush = () => {
    const body = prose.join('\n').replace(/^\n+|\s+$/g, '')
    prose = []
    if (body !== '') current().blocks.push({ kind: 'prose', text: body })
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const fence = FENCE.exec(line)

    if (fence) {
      const mark = fence[1]!
      const start = i
      let isClosed = false
      while (!isClosed && ++i < lines.length) {
        const end = lines[i]!.trim()
        isClosed = end.startsWith(mark) && /^[`~]+$/.test(end)
      }
      const block = lines.slice(start, i + 1)
      // Dentro de una lista, o mientras se está escribiendo, sigue siendo texto.
      if (!isClosed || /^\s/.test(line)) {
        prose.push(...block)
        continue
      }
      flush()
      const lang = line.slice(mark.length).trim().split(/\s+/)[0] ?? ''
      current().blocks.push({ kind: 'code', lang, text: block.slice(1, -1).join('\n'), source: block.join('\n') })
      continue
    }

    const topic = mark === BOLD_LINE && (lines[i - 1] ?? '').trim() !== '' ? null : mark.exec(line)
    if (topic) {
      flush()
      sections.push({ title: plain(topic[1]!), blocks: [] })
      continue
    }

    if (line.includes('|') && DIVIDER.test(lines[i + 1] ?? '') && (lines[i + 1] ?? '').includes('-')) {
      const head = cells(line)
      if (head.length > 1 && cells(lines[i + 1]!).length === head.length) {
        flush()
        const start = i
        const rows: string[][] = []
        i += 2
        while (i < lines.length && lines[i]!.includes('|') && lines[i]!.trim() !== '') {
          const row = cells(lines[i]!)
          rows.push(head.map((_, n) => row[n] ?? ''))
          i++
        }
        i--
        current().blocks.push({ kind: 'table', head, rows, source: lines.slice(start, i + 1).join('\n') })
        continue
      }
    }

    if (/^\s{0,3}>/.test(line)) {
      const quote: string[] = []
      const start = i
      while (i < lines.length && /^\s{0,3}>/.test(lines[i]!)) quote.push(lines[i++]!.replace(/^\s{0,3}>\s?/, ''))
      i--
      const call = CALLOUT.exec(quote[0]!.trim())
      if (!call) {
        prose.push(...lines.slice(start, i + 1))
        continue
      }
      flush()
      const rest = quote.slice(1).join('\n').replace(/^\n+|\s+$/g, '')
      if (OPEN.test(call[1]!)) current().blocks.push({ kind: 'decision', title: asTitle(call[2]!), text: rest, isOpen: true })
      else if (/^d/i.test(call[1]!)) {
        current().blocks.push({ kind: 'decision', title: asTitle(call[2]!), text: rest })
      } else {
        current().blocks.push({ kind: 'answer', text: [call[2]!, rest].filter(Boolean).join('\n') })
      }
      continue
    }

    // Lo mismo sin el `>` pedido: la etiqueta, la pregunta y sus opciones, si las lleva.
    const ask = (lines[i - 1] ?? '').trim() === '' ? BARE_DECISION.exec(line) : null
    if (ask) {
      const options: string[] = []
      let at = i + 1
      if ((lines[at] ?? '').trim() === '' && ITEM.test(lines[at + 1] ?? '')) at++
      while (at < lines.length && lines[at]!.trim() !== '' && !mark.test(lines[at]!)) options.push(lines[at++]!)
      const isOpen = OPEN.test(ask[1]!)
      if (isOpen || options.some(one => ITEM.test(one))) {
        flush()
        current().blocks.push({ kind: 'decision', title: asTitle(ask[2]!), text: options.join('\n'), ...(isOpen && { isOpen }) })
        i = at - 1
        continue
      }
    }

    // Un resultado que abre la respuesta en negrita, sin el recuadro pedido.
    const lead = sections.length === 1 && current().blocks.length === 0 && prose.every(one => one.trim() === '') ? LEAD.exec(line) : null
    if (lead) {
      const body = [lead[1]!]
      while (i + 1 < lines.length && lines[i + 1]!.trim() !== '' && !ITEM.test(lines[i + 1]!)) body.push(lines[++i]!)
      prose = []
      current().blocks.push({ kind: 'answer', text: body.join('\n') })
      continue
    }

    prose.push(line)
  }
  flush()

  const last = current().blocks[current().blocks.length - 1]
  const asked = last?.kind === 'prose' && !sections.some(one => one.blocks.some(block => block.kind === 'decision')) ? askedAtEnd(last.text) : undefined
  if (asked) {
    current().blocks.pop()
    if (asked.before !== '') current().blocks.push({ kind: 'prose', text: asked.before })
    current().blocks.push({ kind: 'decision', title: asked.title, text: asked.options })
  }

  return sections.filter(one => one.title !== undefined || one.blocks.length > 0)
}

/** Si no hay nada que dibujar distinto, el mod deja la respuesta al motor. */
export function isPlain(sections: Section[]): boolean {
  return sections.every(one => one.title === undefined && one.blocks.every(block => block.kind === 'prose'))
}

function cells(line: string): string[] {
  const out: string[] = []
  let cell = ''
  let isCode = false
  const body = line.trim().replace(/^\|/, '')
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]!
    if (ch === '\\' && body[i + 1] === '|') {
      cell += '|'
      i++
    } else if (ch === '|' && !isCode) {
      out.push(cell.trim())
      cell = ''
    } else {
      if (ch === '`') isCode = !isCode
      cell += ch
    }
  }
  if (cell.trim() !== '') out.push(cell.trim())
  return out
}

/** Las marcas de una línea: negrita, cursiva, código y enlaces (solo su texto). */
export function spans(text: string): Span[] {
  const out: Span[] = []
  const mark = /`([^`]+)`|\*\*(.+?)\*\*|__(.+?)__|\*([^*\s][^*]*?)\*|\[([^\]]+)\]\([^)\s]+\)/g
  let at = 0
  for (let hit = mark.exec(text); hit; hit = mark.exec(text)) {
    if (hit.index > at) out.push({ text: text.slice(at, hit.index) })
    if (hit[1] !== undefined) out.push({ text: hit[1], isCode: true })
    else if (hit[2] !== undefined || hit[3] !== undefined) {
      out.push(...spans((hit[2] ?? hit[3])!).map(one => ({ ...one, isBold: true })))
    } else if (hit[4] !== undefined) out.push({ text: hit[4], isItalic: true })
    else out.push(...spans(hit[5]!))
    at = hit.index + hit[0].length
  }
  if (at < text.length) out.push({ text: text.slice(at) })
  return out
}

/** Lo que seguía a una etiqueta, ahora solo en su línea: empieza con mayúscula. */
const asTitle = (text: string): string => plain(text).replace(/^[¿¡("“]*\p{Ll}/u, start => (text.startsWith('`') ? start : start.toUpperCase()))

export const plain = (text: string): string => spans(text).map(one => one.text).join('')

/** Columnas que ocupa un texto en la terminal. */
export function width(text: string): number {
  let n = 0
  for (const ch of text) {
    const code = ch.codePointAt(0)!
    if (code === 0x200d || (code >= 0x300 && code <= 0x36f) || (code >= 0xfe00 && code <= 0xfe0f)) continue
    const isWide =
      (code >= 0x1100 && code <= 0x115f) ||
      (code >= 0x2e80 && code <= 0xa4cf) ||
      (code >= 0xac00 && code <= 0xd7a3) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xff60) ||
      (code >= 0x1f300 && code <= 0x1faff) ||
      [0x2705, 0x274c, 0x2728, 0x2b50, 0x26a1, 0x2753, 0x2757].includes(code)
    n += isWide ? 2 : 1
  }
  return n
}

/** Reparte el ancho: cada columna lo que pide, y si no cabe ceden las más anchas. */
export function columnWidths(head: string[], rows: string[][], room: number): number[] | undefined {
  const wanted = head.map((cell, n) => Math.max(...[cell, ...rows.map(row => row[n] ?? '')].map(one => width(plain(one)))))
  const least = wanted.map(one => Math.min(one, 8))
  if (least.reduce((a, b) => a + b, 0) > room) return undefined
  const out = [...wanted]
  let over = out.reduce((a, b) => a + b, 0) - room
  while (over > 0) {
    const widest = out.indexOf(Math.max(...out))
    out[widest] = out[widest]! - 1
    over--
  }
  return out
}

/** Una clave corta y estable para un texto. */
export function hash(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0
  return h.toString(36)
}
