// Pone en palabras lo que hace cada herramienta.
import { width } from './markdown'

const VERBS: Record<string, readonly [string, string]> = {
  Read: ['Leyendo', 'Leyó'],
  Edit: ['Editando', 'Editó'],
  Write: ['Escribiendo', 'Escribió'],
  NotebookEdit: ['Editando', 'Editó'],
  Bash: ['Corriendo', 'Corrió'],
  PowerShell: ['Corriendo', 'Corrió'],
  Grep: ['Buscando', 'Buscó'],
  Glob: ['Buscando', 'Buscó'],
  WebFetch: ['Abriendo', 'Abrió'],
  WebSearch: ['Buscando en la web', 'Buscó en la web'],
  Agent: ['Lanzando subagente', 'Lanzó subagente'],
  Skill: ['Usando la skill', 'Usó la skill'],
  AskUserQuestion: ['Esperando tu respuesta', 'Te preguntó'],
}

/** Las filas que el mod redibuja; las demás se quedan como las dibuja Claude Code. */
export const RESTYLED = new Set(['Read', 'Edit', 'Write', 'NotebookEdit', 'Bash', 'PowerShell', 'Grep', 'Glob', 'WebFetch', 'WebSearch', 'Skill'])

export const isCommand = (tool: string) => tool === 'Bash' || tool === 'PowerShell'

const field = (input: unknown, name: string): string => {
  const value = typeof input === 'object' && input !== null ? (input as Record<string, unknown>)[name] : undefined
  return typeof value === 'string' ? value : ''
}

const shortPath = (path: string) => path.split(/[\\/]/).filter(Boolean).slice(-2).join('/')
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim()

export function target(tool: string, input: unknown): string {
  const path = field(input, 'file_path') || field(input, 'notebook_path')
  if (path !== '') return shortPath(path)
  if (isCommand(tool)) return oneLine(field(input, 'description') || field(input, 'command'))
  if (tool.startsWith('mcp__')) return tool.split('__').slice(1).join(' · ')
  if (tool === 'AskUserQuestion') return ''
  return oneLine(
    field(input, 'pattern') || field(input, 'query') || field(input, 'url') || field(input, 'skill') || field(input, 'description'),
  )
}

export function describe(tool: string, input: unknown, isDone: boolean): { verb: string; target: string } {
  const verbs = VERBS[tool]
  const what = target(tool, input)
  if (verbs) return { verb: `${verbs[isDone ? 1 : 0]}${isCommand(tool) ? ':' : ''}`, target: what }
  return { verb: isDone ? 'Usó' : 'Usando', target: what !== '' && tool.startsWith('mcp__') ? what : tool }
}

export function label(tool: string, input: unknown, isDone = false): string {
  const { verb, target: what } = describe(tool, input, isDone)
  return what === '' ? verb : `${verb} ${what}`
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function summary(calls: ReadonlyArray<{ tool: string; input: unknown }>): string {
  const files = new Set<string>()
  let searches = 0
  let commands = 0
  let pages = 0
  let others = 0
  for (const { tool, input } of calls) {
    if (tool === 'Read') files.add(field(input, 'file_path'))
    else if (tool === 'Grep' || tool === 'Glob') searches++
    else if (isCommand(tool)) commands++
    else if (tool === 'WebFetch' || tool === 'WebSearch') pages++
    else others++
  }
  const parts = [
    files.size > 0 && `revisó ${count(files.size, 'archivo', 'archivos')}`,
    searches > 0 && `buscó ${count(searches, 'vez', 'veces')}`,
    commands > 0 && `corrió ${count(commands, 'comando', 'comandos')}`,
    pages > 0 && `consultó ${count(pages, 'página', 'páginas')}`,
    others > 0 && `usó ${count(others, 'herramienta', 'herramientas')}`,
  ].filter((one): one is string => one !== false)
  const text = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}` : (parts[0] ?? '')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function duration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return `${seconds} s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ${String(seconds % 60).padStart(2, '0')} s`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
}

export function tokens(n: number): string {
  if (n < 1000) return String(n)
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`
  return `${(n / 1_000_000).toFixed(1)}M`
}

export const dollars = (usd: number) => `~$${usd.toFixed(2)}`

export function cut(text: string, room: number): string {
  if (width(text) <= room) return text
  let out = ''
  for (const ch of text) {
    if (width(out + ch) > room - 1) break
    out += ch
  }
  return `${out.trimEnd()}…`
}
