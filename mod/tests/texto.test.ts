import { expect, test } from 'claude-code/testing'

import { cut, dollars, duration, label, summary, tokens } from '../hooks/actions'
import { glowLines } from '../hooks/draw'
import { sampleIn } from '../hooks/sample'
import { columnWidths, isPlain, parse, plain, width } from '../hooks/markdown'
import { limitName, resetText } from '../hooks/panel'

test('una respuesta sin marcas se deja al motor', () => {
  expect(isPlain(parse('Hola.\n\nUn párrafo con **negrita** y `código`.'))).toBe(true)
  expect(isPlain(parse('### Un subtítulo\n\nTexto.'))).toBe(true)
})

test('los títulos dividen la respuesta en temas', () => {
  const sections = parse('Intro.\n\n## Uno\n\nA\n\n## Dos **b**\n\nB')
  expect(sections.map(one => one.title)).toEqual([undefined, 'Uno', 'Dos b'])
  expect(isPlain(sections)).toBe(false)
})

test('lo que está dentro de un bloque de código no es título, tabla ni decisión', () => {
  const text = '```md\n## No soy tema\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n> **Decisión:** no\n```'
  expect(parse(text)[0]?.blocks.map(one => one.kind)).toEqual(['code'])
  expect(parse(text)).toHaveLength(1)
})

test('un bloque de código sin cerrar no pierde texto', () => {
  expect(parse('Antes\n\n```ts\nconst a = 1')).toEqual([{ blocks: [{ kind: 'prose', text: 'Antes\n\n```ts\nconst a = 1' }] }])
})

test('respuesta y decisión se reconocen con y sin tilde, y en inglés', () => {
  for (const word of ['Decisión', 'Decision', 'DECISIÓN']) {
    expect(parse(`> **${word}:** ¿Cuál?\n>\n> - A\n> - B`)[0]?.blocks[0]).toEqual({ kind: 'decision', title: '¿Cuál?', text: '- A\n- B' })
  }
  expect(parse('> **Answer:** Yes.')[0]?.blocks[0]).toEqual({ kind: 'answer', text: 'Yes.' })
})

test('una cita común sigue siendo una cita', () => {
  expect(isPlain(parse('> Una cita cualquiera.'))).toBe(true)
})

test('una tabla conserva sus celdas, con barras escapadas y celdas que faltan', () => {
  const [section] = parse('| a | b |\n|---|:-:|\n| x \\| y | `p|q` |\n| solo |\n\nFin')
  expect(section?.blocks[0]).toMatchObject({ kind: 'table', head: ['a', 'b'], rows: [['x | y', '`p|q`'], ['solo', '']] })
  expect(section?.blocks[1]).toEqual({ kind: 'prose', text: 'Fin' })
})

test('las columnas caben en el ancho que hay, o se avisa que no', () => {
  const widths = columnWidths(['uno', 'dos'], [['x'.repeat(50), 'y'.repeat(10)]], 40)
  expect(widths).toEqual([30, 10])
  expect(columnWidths(['a'.repeat(9), 'b'.repeat(9), 'c'.repeat(9)], [], 20)).toBe(undefined)
})

test('el ancho cuenta tildes, emojis y caracteres anchos', () => {
  expect(width('sesión')).toBe(6)
  expect(width('sesio\u0301n')).toBe(6)
  expect(width('✅ 中')).toBe(5)
  expect(cut('una frase larga', 9)).toBe('una fras…')
  expect(plain('[enlace](https://a.b) y `x`')).toBe('enlace y x')
})

test('la muestra del selector usa todo lo que el mod dibuja', () => {
  const kinds = parse(sampleIn('es')).flatMap(one => one.blocks.map(block => block.kind))
  expect(new Set(kinds)).toEqual(new Set(['answer', 'prose', 'table', 'decision']))
})

test('las herramientas se cuentan en palabras', () => {
  expect(label('Read', { file_path: '/a/b/c.ts' })).toBe('Leyendo b/c.ts')
  expect(label('Read', { file_path: 'C:\\a\\b\\c.ts' }, true)).toBe('Leyó b/c.ts')
  expect(label('Bash', { command: 'ls  -la' }, true)).toBe('Corrió: ls -la')
  const read = (file_path: string) => ({ tool: 'Read', input: { file_path } })
  expect(summary([read('a'), read('a'), read('b'), { tool: 'Bash', input: {} }])).toBe('Revisó 2 archivos y corrió 1 comando')
})

test('números cortos', () => {
  expect([duration(900), duration(65_000), duration(3_720_000)]).toEqual(['1 s', '1 min 05 s', '1 h 02 min'])
  expect([tokens(999), tokens(1500), tokens(51_200), tokens(1_000_000)]).toEqual(['999', '1.5k', '51k', '1.0M'])
  expect(dollars(0.0274)).toBe('~$0.03')
})

test('la renovación dice hoy, mañana o el día', () => {
  const now = new Date(2026, 11, 29, 12, 0).getTime()
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 0).toISOString()
  expect(resetText(at(29, 16), now)).toBe('se renueva hoy a las 16:00')
  expect(resetText(at(30, 9), now)).toBe('se renueva mañana a las 9:00')
  expect(resetText(at(31, 14), now)).toContain('jueves')
  expect(resetText(undefined, now)).toBe('')
  expect(limitName('algo_nuevo')).toBe('algo_nuevo')
})

test('sin títulos ##, valen como temas las líneas en negrita o los ###, si hay dos o más', () => {
  const titles = (text: string) => parse(text).map(one => one.title)
  expect(titles('Intro\n\n**Estilos**\n\nA\n\n**Qué sigue:**\n\nB')).toEqual([undefined, 'Estilos', 'Qué sigue'])
  expect(titles('### Uno\n\nA\n\n### Dos\n\nB')).toEqual(['Uno', 'Dos'])
  expect(titles('## Uno\n\n### Detalle\n\nA\n\n### Otro\n\n**Nota**\n\nB')).toEqual(['Uno'])
  expect(isPlain(parse('Texto\n\n**Solo una**\n\nMás'))).toBe(true)
  expect(titles('```\n**Uno**\n\n**Dos**\n```')).toEqual([undefined])
})

test('un resultado en negrita al inicio se resalta como respuesta', () => {
  expect(parse('**Resultado principal:** las pruebas pasan.\n\nMás texto.')[0]?.blocks).toEqual([
    { kind: 'answer', text: 'las pruebas pasan.' },
    { kind: 'prose', text: 'Más texto.' },
  ])
  expect(isPlain(parse('Primero esto.\n\n**Resultado:** no abre la respuesta.'))).toBe(true)
})

test('una lista de opciones con su pregunta al final es una decisión', () => {
  expect(parse('Hay dos formas:\n\n1. **Una**\n2. Otra\n\n¿Cuál prefieres, la 1 o la 2?')[0]?.blocks).toEqual([
    { kind: 'prose', text: 'Hay dos formas:' },
    { kind: 'decision', title: '¿Cuál prefieres, la 1 o la 2?', text: '- **1.** **Una**\n- **2.** Otra' },
  ])
})

test('una pregunta suelta o una lista de hechos no es una decisión', () => {
  for (const text of ['- Hice esto\n- Y esto\n\n¿Quieres algo más?', '¿Cuál prefieres?', '- Una sola\n\n¿Cuál prefieres?', '- A\n- B\n\n¿Cuál prefieres?\n\nSigo con lo demás.']) {
    expect(isPlain(parse(text))).toBe(true)
  }
})

test('las opciones numeradas de una decisión conservan su número', () => {
  const [first, second] = glowLines('1. Una\n- Otra')
  expect(first).toEqual({ bullet: '›', parts: [{ text: '1.', isBold: true, isCode: false }, { text: ' Una', isBold: false, isCode: false }] })
  expect(second?.parts[0]?.text).toBe('Otra')
})

test('un bloque de código guarda su texto exacto, y dentro de una lista no la parte', () => {
  expect(parse('Corre esto:\n\n```bash\nnpm i\n\n  npm test\n```\n\nListo')[0]?.blocks).toEqual([
    { kind: 'prose', text: 'Corre esto:' },
    { kind: 'code', lang: 'bash', text: 'npm i\n\n  npm test', source: '```bash\nnpm i\n\n  npm test\n```' },
    { kind: 'prose', text: 'Listo' },
  ])
  expect(isPlain(parse('1. Uno\n   ```bash\n   ls\n   ```\n2. Dos'))).toBe(true)
})

test('una decisión sin el recuadro se reconoce si trae opciones', () => {
  expect(parse('Listo.\n\n**Decisión:** ¿Cuál usamos?\n- **A. Una**: rápida\n- **B. Otra**: segura\n\nFin')[0]?.blocks).toEqual([
    { kind: 'prose', text: 'Listo.' },
    { kind: 'decision', title: '¿Cuál usamos?', text: '- **A. Una**: rápida\n- **B. Otra**: segura' },
    { kind: 'prose', text: 'Fin' },
  ])
  expect(isPlain(parse('**Decisión:** se eligió la primera.'))).toBe(true)
})

test('lo que solo la persona puede dar va en la cajita, con o sin recuadro y sin opciones', () => {
  const open = { kind: 'decision', title: 'Pásame esto', text: '- El Excel\n- Las cuentas', isOpen: true }
  expect(parse('> **Te toca:** Pásame esto\n> - El Excel\n> - Las cuentas')[0]?.blocks).toEqual([open] as any)
  expect(parse('**Te toca:** Pásame esto\n- El Excel\n- Las cuentas')[0]?.blocks).toEqual([open] as any)
  expect(parse('> **Your turn:** Which accounts go in this format?')[0]?.blocks).toEqual([{ kind: 'decision', title: 'Which accounts go in this format?', text: '', isOpen: true }] as any)
  expect(parse('> **Te toca:** ¿qué cuentas van?')[0]?.blocks[0]).toMatchObject({ title: '¿Qué cuentas van?' })
  expect(parse('> **Te toca:** `npm login` en tu terminal')[0]?.blocks[0]).toMatchObject({ title: 'npm login en tu terminal' })
  expect(parse('Listo.\n\n**Te toca:** Mándame el documento.')[0]?.blocks[1]).toEqual({ kind: 'decision', title: 'Mándame el documento.', text: '', isOpen: true } as any)
})
