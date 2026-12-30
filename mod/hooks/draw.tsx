// Dibuja una respuesta en uno de los tres estilos.
import type { Elements, RenderElement } from 'claude-code'

import type { HighlightName, StyleName } from '../types'
import { cut } from './actions'
import type { GlowLine } from './glow'
import { type Block, type Section, type Span, columnWidths, hash, plain, spans, width } from './markdown'
import type { Palette } from './palette'
import type { TapAction, TapPart } from './tap'
import { t } from './texts'

export type Look = {
  ui: Elements['terminal']
  palette: Palette
  style: StyleName
  highlight: HighlightName
  /** Columnas que hay para dibujar. */
  columns: number
  /** El brillo solo se mueve en pantalla completa y mientras la decisión espera. */
  canGlow: boolean
  pendingKey?: string
  /** Número de cada tema de este bloque en la conversación, en orden. */
  numbers: (number | undefined)[]
  topicKeys: string[]
  /** El tema elegido: los de antes van en una línea. */
  focusKey?: string
  /** La fila que se dibuja, y cuál de sus botones acaba de copiar. */
  row: string
  copiedKey?: string
  /** Guarda lo que copia cada botón. Sin esto no se dibujan: el ratón solo llega en pantalla completa. */
  offer?: (key: string, text: string) => void
  /** Distingue las piezas de dos respuestas dibujadas a la vez. */
  id: string
}

const MAX_COLUMNS = 100

export const decisionKey = (title: string, text: string) => hash(`${title}\n${text}`)
export const topicKey = (blockText: string, n: number) => `${hash(blockText.trim())}-${n}`

export function drawMessage(sections: Section[], look: Look): RenderElement {
  const { Box } = look.ui
  const room = Math.max(24, Math.min(look.columns, MAX_COLUMNS))
  let topic = -1
  let isFolded = look.focusKey !== undefined && look.topicKeys.includes(look.focusKey)

  return (
    <Box flexDirection="column" width={room} gap={1}>
      {sections.map((section, n) => {
        if (section.title !== undefined) topic++
        const parts = { number: look.numbers[topic], key: look.topicKeys[topic] ?? `${look.id}-${n}` }
        if (isFolded && parts.key === look.focusKey && section.title !== undefined) isFolded = false
        if (isFolded) return section.title === undefined ? null : folded(section.title, look, room, parts)
        if (section.title === undefined) return loose(section, look, room, n)
        if (look.style === 'tarjetas') return card(section, look, room, parts)
        if (look.style === 'editorial') return editorial(section, look, room, parts)
        return timeline(section, look, room, parts)
      })}
    </Box>
  )
}

type Heading = { number?: number; key: string }

function loose(section: Section, look: Look, room: number, n: number): RenderElement {
  const { Box } = look.ui
  const indent = look.style === 'tarjetas' ? 1 : look.style === 'editorial' ? 4 : 3
  return (
    <Box key={`${look.id}-suelto-${n}`} flexDirection="column" paddingLeft={indent} gap={1}>
      {section.blocks.map(block => drawBlock(block, look, room - indent))}
    </Box>
  )
}

function folded(title: string, look: Look, room: number, { number, key }: Heading): RenderElement {
  const name = `${number === undefined ? '' : `${number}  `}${title}`
  const parts = [{ text: '  ▸ ', color: look.palette.topic }, { text: cut(name, room - 6), isDim: true }]
  return tap(look.ui, `abrir-${key}`, parts, { do: 'focus', row: look.row, key })
}

function card(section: Section, look: Look, room: number, { number, key }: Heading): RenderElement {
  const { Box, Text } = look.ui
  if (section.blocks.some(block => block.kind === 'code')) {
    // Con código, la tarjeta queda abierta a los lados.
    const name = cut(`${number === undefined ? '' : `${number}  `}${section.title}`, room - 6)
    return (
      <Box key={`tema-${key}`} flexDirection="column" width={room}>
        <Text color={look.palette.line}>
          {'── '}
          <Text bold color={look.palette.topic}>
            {name}
          </Text>
          {` ${'─'.repeat(Math.max(0, room - 4 - width(name)))}`}
        </Text>
        <Box flexDirection="column" paddingX={3} paddingY={1} gap={1}>
          {section.blocks.map(block => drawBlock(block, look, room - 6))}
        </Box>
        <Text color={look.palette.line}>{'─'.repeat(room)}</Text>
      </Box>
    )
  }
  return (
    <Box key={`tema-${key}`} flexDirection="column-reverse" width={room}>
      <Box flexDirection="column" borderStyle="round" borderColor={look.palette.line} paddingX={2} paddingY={1} marginTop={-1} gap={1} width={room}>
        {section.blocks.map(block => drawBlock(block, look, room - 6))}
      </Box>
      {onBorder(look, `${number === undefined ? '' : `${number}  `}${section.title}`, look.palette.topic, room)}
    </Box>
  )
}

function editorial(section: Section, look: Look, room: number, { number, key }: Heading): RenderElement {
  const { Box, Text } = look.ui
  const fill = Math.max(0, room - 5 - width(section.title!))
  return (
    <Box key={`tema-${key}`} flexDirection="column" gap={1} width={room}>
      <Text wrap="truncate-end">
        <Text color={look.palette.topic}>{(number === undefined ? '' : String(number)).padEnd(4)}</Text>
        <Text bold color={look.palette.topic}>
          {section.title}
        </Text>
        <Text color={look.palette.line}>{` ${'─'.repeat(fill)}`}</Text>
      </Text>
      {section.blocks.length > 0 && (
        <Box flexDirection="column" paddingLeft={4} gap={1}>
          {section.blocks.map(block => drawBlock(block, look, room - 6))}
        </Box>
      )}
    </Box>
  )
}

function timeline(section: Section, look: Look, room: number, { number, key }: Heading): RenderElement {
  const { Box, Text } = look.ui
  return (
    <Box key={`tema-${key}`} flexDirection="column" width={room}>
      {rail(look, look.palette.line, '│', 1)}
      <Text wrap="truncate-end">
        <Text color={look.palette.topic}>●</Text>
        <Text bold color={look.palette.topic}>{`  ${number === undefined ? '' : `${number}. `}${section.title}`}</Text>
      </Text>
      <Box flexDirection="column" paddingLeft={3} paddingTop={1} gap={1}>
        {section.blocks.map(block => drawBlock(block, look, room - 4))}
      </Box>
    </Box>
  )
}

/**
 * Un título sobre el borde de arriba de la caja que lo sigue en un
 * `column-reverse` y sube una fila con `marginTop={-1}`: así se pinta después
 * que la caja y se desplaza con ella.
 */
function onBorder(look: Look, title: string, color: string, room: number): RenderElement {
  const { Box, Text } = look.ui
  return (
    <Box height={1} marginLeft={2} width={Math.min(width(title) + 2, room - 4)}>
      <Text bold color={color} wrap="truncate-end">{` ${title} `}</Text>
    </Box>
  )
}

/** Una línea vertical tan alta como lo que tiene al lado. */
function rail(look: Look, color: string, mark: string, top: number): RenderElement {
  const { Box, Text } = look.ui
  return (
    <Box position="absolute" top={top} bottom={0} left={0} width={1} overflow="hidden">
      <Text color={color}>{Array(400).fill(mark).join('\n')}</Text>
    </Box>
  )
}

/** Una línea que se pulsa con el ratón. */
export function tap({ Client }: Look['ui'], key: string, parts: TapPart[], action: TapAction): RenderElement {
  const columns = parts.reduce((sum, one) => sum + width(one.text), 0)
  return <Client key={key} module="./tap.tsx" width={columns} height={1} props={{ parts, action }} />
}

/** Un botón que copia `text` y lo confirma en su lugar. */
export function copyButton(look: Pick<Look, 'ui' | 'palette' | 'row' | 'copiedKey' | 'offer'>, key: string, label: string, text: string): RenderElement | null {
  if (look.offer === undefined) return null
  look.offer(key, text)
  const isCopied = look.copiedKey === key
  const part = isCopied ? { text: `[ ✓ ${t().copied} ]`, color: look.palette.ok } : { text: `[ ${label} ]`, color: look.palette.code }
  return tap(look.ui, key, [part], { do: 'copy', row: look.row, key })
}

/** Código entre dos líneas, sin nada a los lados que se cuele al seleccionarlo. */
function code(block: Extract<Block, { kind: 'code' }>, look: Look, room: number): RenderElement {
  const { Box, Markdown, Text } = look.ui
  const name = block.lang === '' ? '' : `${cut(block.lang, 20)} `
  const { line } = look.palette
  if (look.offer === undefined) return <Markdown text={block.source} />
  return (
    <Box flexDirection="column" width={room}>
      <Box flexDirection="row" columnGap={1}>
        {copyButton(look, `copiar-${look.id}-${hash(block.source)}`, t().copy, block.text)}
        <Text color={line} wrap="truncate-end">{`${name}${'─'.repeat(Math.max(0, room - width(t().copy) - 9 - width(name)))}`}</Text>
      </Box>
      <Markdown text={block.source} />
      <Text color={line}>{'─'.repeat(room)}</Text>
    </Box>
  )
}

function drawBlock(block: Block, look: Look, room: number): RenderElement {
  const { Markdown } = look.ui
  switch (block.kind) {
    case 'code':
      return code(block, look, room)
    case 'prose':
      return <Markdown text={block.text} />
    case 'table':
      return table(block, look, room)
    case 'answer':
      return answer(block.text, look, room)
    case 'decision':
      return decision(block, look, room)
  }
}

function answer(text: string, look: Look, room: number): RenderElement {
  const { Box, Text } = look.ui
  const { ok } = look.palette
  const isCard = look.style === 'tarjetas'
  return (
    <Box flexDirection="column" width={room} paddingLeft={isCard ? 0 : 2}>
      {!isCard && rail(look, ok, '┃', 0)}
      {isCard ? (
        <Text>
          <Text bold color={ok} inverse>
            {` ${t().answer} `}
          </Text>
        </Text>
      ) : (
        <Text color={ok}>{t().answer}</Text>
      )}
      {text.split('\n').map(line => (
        <Text bold>{line === '' ? ' ' : inline(spans(line.replace(/^\s*[-*]\s+/, '• ')), look)}</Text>
      ))}
    </Box>
  )
}

function decision({ title, text, isOpen }: Extract<Block, { kind: 'decision' }>, look: Look, room: number): RenderElement {
  const { Box, Client, Text } = look.ui
  const { decision: color, decisionLight: light, decisionCore: core, decisionBg, decisionInk, code } = look.palette
  const key = decisionKey(title, text)
  const isPending = look.pendingKey === key
  const lines = glowLines(text)
  const label = isOpen ? t().yourTurn : t().yourDecision

  if (look.highlight === 'brillo' && isPending && look.canGlow) {
    return (
      <Client
        key={`brillo-${look.id}-${key}`}
        module="./glow.tsx"
        width={room}
        props={{ label, title, lines, width: room, color, light, core, code, isBar: false }}
      />
    )
  }

  const ink = look.highlight === 'fondo' ? decisionInk : undefined
  const body = lines.map(line => (
    <Box flexDirection="row">
      {line.bullet !== '' && (
        <Box width={2} flexShrink={0}>
          <Text color={color}>{line.bullet}</Text>
        </Box>
      )}
      <Text color={ink}>
        {line.parts.map(part => (
          <Text bold={part.isBold} color={part.isCode ? code : ink}>
            {part.text}
          </Text>
        ))}
      </Text>
    </Box>
  ))

  if (look.highlight === 'fondo') {
    return (
      <Box flexDirection="column" backgroundColor={decisionBg} paddingX={2} paddingY={1} width={room}>
        <Text bold color={color}>
          {label.toUpperCase()}
        </Text>
        {title !== '' && (
          <Text bold color={decisionInk}>
            {title}
          </Text>
        )}
        {title !== '' && lines.length > 0 && <Text> </Text>}
        {body}
      </Box>
    )
  }

  if (look.highlight === 'etiqueta') {
    return (
      <Box flexDirection="column" width={room}>
        <Text>
          <Text bold color={color} inverse>
            {` ${label.toUpperCase()} `}
          </Text>
          <Text bold>{`  ${title}`}</Text>
        </Text>
        {lines.length > 0 && <Text> </Text>}
        <Box flexDirection="column" paddingLeft={2}>
          {body}
        </Box>
      </Box>
    )
  }

  return (
    <Box flexDirection="column-reverse" width={room}>
      <Box flexDirection="column" borderStyle="round" borderColor={color} paddingX={1} marginTop={-1} width={room}>
        {title !== '' && <Text bold>{title}</Text>}
        {title !== '' && lines.length > 0 && <Text> </Text>}
        {body}
      </Box>
      {onBorder(look, label, color, room)}
    </Box>
  )
}

export function glowLines(text: string): GlowLine[] {
  return text
    .split('\n')
    .filter(line => line.trim() !== '')
    .map(line => {
      const item = /^\s*(?:[-*]|(\d+[.)]))\s+(.*)$/.exec(line)
      const text = item ? `${item[1] ? `**${item[1]}** ` : ''}${item[2]!}` : line.trim()
      return {
        bullet: item ? '›' : '',
        parts: spans(text).map(one => ({
          text: one.text,
          isBold: one.isBold === true,
          isCode: one.isCode === true,
        })),
      }
    })
}

function inline(parts: Span[], look: Look): RenderElement[] {
  const { Text } = look.ui
  return parts.map(one => (
    <Text bold={one.isBold} italic={one.isItalic} color={one.isCode ? look.palette.code : undefined}>
      {one.text}
    </Text>
  ))
}

/** Parte unas marcas en renglones de `room` columnas, sin cortar palabras. */
export function wrapSpans(parts: Span[], room: number): Span[][] {
  const rows: Span[][] = [[]]
  let used = 0
  const push = (text: string, from: Span) => {
    const row = rows[rows.length - 1]!
    const last = row[row.length - 1]
    if (last && last.isBold === from.isBold && last.isCode === from.isCode && last.isItalic === from.isItalic) last.text += text
    else row.push({ ...from, text })
    used += width(text)
  }
  for (const part of parts) {
    for (let word of part.text.split(/(\s+)/)) {
      if (word === '') continue
      if (/^\s+$/.test(word)) {
        if (used > 0 && used < room) push(' ', part)
        continue
      }
      if (used > 0 && used + width(word) > room) {
        rows.push([])
        used = 0
      }
      while (width(word) > room) {
        let head = ''
        for (const ch of word) {
          if (width(head + ch) > room) break
          head += ch
        }
        if (head === '') break
        push(head, part)
        rows.push([])
        used = 0
        word = word.slice(head.length)
      }
      push(word, part)
    }
  }
  return rows
}

function table(block: Extract<Block, { kind: 'table' }>, look: Look, room: number): RenderElement {
  const { Box, Markdown, Text } = look.ui
  const { line, topic } = look.palette
  const n = block.head.length
  const isGrid = look.style === 'tarjetas'
  const chrome = isGrid ? n * 3 + 1 : (n - 1) * 3 + 2
  const sizes = columnWidths(block.head, block.rows, room - chrome)
  if (!sizes) return <Markdown text={block.source} />

  const isNumeric = block.head.map((_, c) => block.rows.length > 0 && block.rows.every(row => /^[~$€-]?[\d.,]+\s?[%kM]?$/.test(plain(row[c]!))))

  // Cada fila puede ocupar varios renglones: la celda más alta manda.
  const lay = (cells: string[], isHead: boolean): RenderElement[] => {
    const wrapped = cells.map((cell, c) => wrapSpans(spans(cell), sizes[c]!))
    const height = Math.max(...wrapped.map(rows => rows.length))
    return Array.from({ length: height }, (_, r) => (
      <Text wrap="clip">
        {isGrid ? <Text color={line}>│ </Text> : ' '}
        {cells.map((_, c) => {
          const parts = wrapped[c]![r] ?? []
          const gap = ' '.repeat(Math.max(0, sizes[c]! - parts.reduce((sum, one) => sum + width(one.text), 0)))
          return (
            <Text>
              {isNumeric[c] && !isHead ? gap : ''}
              {isHead ? (
                <Text bold={isGrid} color={isGrid ? topic : undefined} dimColor={!isGrid}>
                  {parts.map(one => one.text).join('')}
                </Text>
              ) : (
                inline(parts, look)
              )}
              {isNumeric[c] && !isHead ? '' : gap}
              {isGrid ? <Text color={line}>{c === n - 1 ? ' │' : ' │ '}</Text> : c === n - 1 ? ' ' : '   '}
            </Text>
          )
        })}
      </Text>
    ))
  }

  if (isGrid) {
    const rule = (left: string, middle: string, right: string) => (
      <Text color={line} wrap="clip">{`${left}${sizes.map(one => '─'.repeat(one + 2)).join(middle)}${right}`}</Text>
    )
    const isTall = block.rows.some(row => row.some((cell, c) => width(plain(cell)) > sizes[c]!))
    return (
      <Box flexDirection="column">
        {rule('╭', '┬', '╮')}
        {lay(block.head, true)}
        {rule('├', '┼', '┤')}
        {block.rows.map((row, r) => [isTall && r > 0 ? rule('├', '┼', '┤') : null, ...lay(row, false)])}
        {rule('╰', '┴', '╯')}
      </Box>
    )
  }

  if (look.style === 'editorial') {
    return (
      <Box flexDirection="column">
        {lay(block.head, true)}
        <Text color={line} wrap="clip">
          {'─'.repeat(sizes.reduce((a, b) => a + b, 0) + chrome)}
        </Text>
        {block.rows.map(row => lay(row, false))}
      </Box>
    )
  }

  return (
    <Box flexDirection="column" width={sizes.reduce((a, b) => a + b, 0) + chrome}>
      {lay(block.head, true)}
      {block.rows.map((row, r) => (
        <Box flexDirection="column" backgroundColor={r % 2 === 0 ? 'userMessageBackground' : undefined}>
          {lay(row, false)}
        </Box>
      ))}
    </Box>
  )
}
