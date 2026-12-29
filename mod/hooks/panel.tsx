// El panel lateral, el selector de estilo y la barra de abajo.
import type { Elements, RenderElement } from 'claude-code'

import type { AgentView, Config, Pending, RateLimit, Topic, Totals, Usage } from '../types'
import { cut, dollars, duration, tokens } from './actions'
import { type Look, drawMessage } from './draw'
import { type Section, width } from './markdown'
import { HIGHLIGHT_NAMES, PALETTES, PALETTE_NAMES, type Palette, STYLE_NAMES } from './palette'

type UI = Elements['terminal']

export type PanelData = {
  topics: Topic[]
  pending: Pending | null
  now: string | null
  agents: AgentView[]
  clock: number
  usage: Usage | null
  totals: Totals | null
}

export type PanelActions = {
  goTo: (topic: Topic) => void
  view: (agentId: string | undefined) => void
  settings: () => void
}

const SHOWN_TOPICS = 9
const SHOWN_AGENTS = 6
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const LIMIT_NAMES: Record<string, string> = { five_hour: '5 horas', seven_day: 'Semana', spend_limit: 'Límite de gasto' }
export const limitName = (kind: string) => LIMIT_NAMES[kind] ?? kind

export function resetText(iso: string | undefined, now: number): string {
  if (iso === undefined) return ''
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  const time = `${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  const days = Math.ceil((at.getTime() - midnight.getTime()) / 86_400_000)
  if (days <= 0) return `se renueva hoy a las ${time}`
  if (days === 1) return `se renueva mañana a las ${time}`
  return `se renueva el ${DAYS[at.getDay()]} a las ${time}`
}

/** Verde con holgura, ámbar desde 75 % y rojo desde 90 %. */
export function levelColor(percent: number, palette: Palette): string {
  return percent >= 90 ? palette.error : percent >= 75 ? '#ffc56b' : palette.bar
}

export function drawPanel(ui: UI, data: PanelData, palette: Palette, columns: number, actions: PanelActions): RenderElement {
  const { Box, Button, Text } = ui
  const room = Math.max(18, columns - 1)
  const heading = (text: string) => <Text bold>{text}</Text>
  const pair = (left: string, right: string, color?: string) => (
    <Box flexDirection="row" justifyContent="space-between" width={room}>
      <Text>{left}</Text>
      <Text bold color={color}>
        {right}
      </Text>
    </Box>
  )
  const bar = (percent: number) => {
    const full = Math.min(room, Math.max(percent > 0 ? 1 : 0, Math.round((percent / 100) * room)))
    return (
      <Text wrap="clip">
        <Text color={levelColor(percent, palette)}>{'━'.repeat(full)}</Text>
        <Text color={palette.line}>{'─'.repeat(room - full)}</Text>
      </Text>
    )
  }

  const shown = data.topics.slice(-SHOWN_TOPICS)
  const first = data.topics.length - shown.length
  const agents = data.agents.slice(-SHOWN_AGENTS)

  return (
    <Box flexDirection="column" gap={1} width={room}>
      <Box flexDirection="column">
        {heading('Temas')}
        {shown.length === 0 && <Text dimColor>Aparecen cuando una respuesta toca varios.</Text>}
        {first > 0 && <Text dimColor>{`${first} anteriores`}</Text>}
        {shown.map((topic, n) => (
          <Button key={`ir-${topic.key}`} plain onPress={() => actions.goTo(topic)}>
            <Text color={palette.topic}>{String(first + n + 1).padEnd(3)}</Text>
            <Text>{cut(topic.title, room - 5)}</Text>
            {topic.hasDecision ? <Text color={palette.decision}> ◆</Text> : ''}
          </Button>
        ))}
        {data.pending !== null && (
          <Box flexDirection="column" marginTop={1}>
            <Text bold color={palette.decision}>
              ◆ Una decisión te espera
            </Text>
            <Text dimColor maxLines={2}>
              {data.pending.title}
            </Text>
          </Box>
        )}
      </Box>

      <Box flexDirection="column">
        {heading('Ahora')}
        <Text dimColor={data.now === null} maxLines={2}>
          {data.now ?? idleText(data)}
        </Text>
      </Box>

      {agents.length > 0 && (
        <Box flexDirection="column">
          {heading('Subagentes')}
          {agents.map(agent => drawAgent(ui, agent, data.clock, palette, room, actions))}
          <Button key="ver-principal" plain onPress={() => actions.view(undefined)}>
            <Text dimColor>‹ Volver al chat principal</Text>
          </Button>
        </Box>
      )}

      <Box flexDirection="column">
        {heading('Uso')}
        {data.usage?.percent === undefined && (data.usage?.limits.length ?? 0) === 0 && <Text dimColor>Aparece con la primera respuesta.</Text>}
        {data.usage?.percent !== undefined && (
          <Box flexDirection="column">
            {pair('Contexto', `${data.usage.percent}%`)}
            {bar(data.usage.percent)}
            <Text dimColor>{`${tokens(data.usage.tokens ?? 0)} de ${tokens(data.usage.window)} tokens`}</Text>
          </Box>
        )}
        {data.usage?.limits.map(limit => drawLimit(limit))}
      </Box>

      <Box flexDirection="column">
        {heading('Gasto estimado')}
        {pair('Esta sesión', dollars(data.usage?.usd ?? 0))}
        {data.totals !== null && pair('Hoy', dollars(data.totals.todayUsd))}
        {data.totals !== null && pair('Últimos 7 días', dollars(data.totals.weekUsd))}
        {data.totals !== null && pair('Este proyecto', dollars(data.totals.projectUsd))}
        {data.totals !== null && pair('Tokens de hoy', tokens(data.totals.todayTokens))}
      </Box>

      <Button key="ajustes" plain onPress={actions.settings}>
        <Text dimColor>Cambiar estilo</Text>
      </Button>
    </Box>
  )

  function drawLimit(limit: RateLimit): RenderElement {
    const reset = resetText(limit.resetsAt, data.clock)
    return (
      <Box flexDirection="column" marginTop={1}>
        {pair(limitName(limit.kind), `${Math.round(limit.percent)}%`)}
        {bar(limit.percent)}
        {reset !== '' && <Text dimColor>{reset}</Text>}
      </Box>
    )
  }
}

function idleText({ agents, pending }: PanelData): string {
  const active = agents.filter(one => one.phase === 'activo').length
  if (pending !== null) return 'Esperando tu respuesta'
  if (active > 0) return active === 1 ? 'Esperando a un subagente' : `Esperando a ${active} subagentes`
  return 'En pausa'
}

const PHASES: Record<AgentView['phase'], { mark: string; word: string }> = {
  activo: { mark: '●', word: 'trabajando' },
  espera: { mark: '○', word: 'en espera' },
  listo: { mark: '✓', word: 'terminó' },
  fallo: { mark: '✗', word: 'se detuvo' },
}

function drawAgent(ui: UI, agent: AgentView, clock: number, palette: Palette, room: number, actions: PanelActions): RenderElement {
  const { Box, Button, Text } = ui
  const { mark, word } = PHASES[agent.phase]
  const color = agent.phase === 'fallo' ? palette.error : agent.phase === 'espera' ? palette.line : agent.phase === 'activo' ? palette.topic : palette.ok
  const isActive = agent.phase === 'activo'
  const facts = [
    word,
    duration((agent.endTime ?? Math.max(clock, agent.startTime)) - agent.startTime),
    agent.tokens > 0 && `${tokens(agent.tokens)} tok`,
    agent.usd !== undefined && agent.usd >= 0.005 && dollars(agent.usd),
  ].filter((one): one is string => typeof one === 'string')

  return (
    <Box key={`agente-${agent.id}`} flexDirection="column">
      <Button key={`ver-${agent.id}`} plain onPress={() => actions.view(agent.id)}>
        <Text color={color}>{`${mark} `}</Text>
        <Text bold={isActive}>{cut(agent.title, room - 3)}</Text>
      </Button>
      <Box flexDirection="column" paddingLeft={2}>
        <Text dimColor wrap="truncate-end">
          {facts.join(' · ')}
        </Text>
        {isActive &&
          agent.steps.map((step, n) => (
            <Text dimColor={n < agent.steps.length - 1} wrap="truncate-end">
              {`${n === agent.steps.length - 1 ? '▸' : ' '} ${step}`}
            </Text>
          ))}
      </Box>
    </Box>
  )
}

export const NAMES = {
  style: { tarjetas: 'Tarjetas', editorial: 'Editorial', linea: 'Línea de tiempo' },
  palette: { sandia: 'Sandía', oceano: 'Océano', grafito: 'Grafito' },
  highlight: { brillo: 'Brillo', fondo: 'Fondo', etiqueta: 'Etiqueta' },
} as const

export function drawSettings(ui: UI, config: Config, sample: Section[], look: Look, pick: (change: Partial<Config>) => void): RenderElement {
  const { Box, Button, Text } = ui
  const { topic } = PALETTES[config.palette]
  const group = (title: string, buttons: RenderElement[]) => (
    <Box flexDirection="row">
      <Box width={12} flexShrink={0}>
        <Text dimColor>{title}</Text>
      </Box>
      <Box flexDirection="row" flexWrap="wrap" columnGap={3}>
        {buttons}
      </Box>
    </Box>
  )
  const option = (key: string, name: string, isOn: boolean, change: Partial<Config>, isFirst = false) => (
    <Button key={key} plain autoFocus={isFirst || undefined} onPress={() => pick(change)}>
      <Text bold={isOn} color={isOn ? topic : undefined}>{`${isOn ? '●' : '○'} ${name}`}</Text>
    </Button>
  )

  return (
    <Box flexDirection="column" gap={1}>
      <Box flexDirection="column">
        {group('Estilo', STYLE_NAMES.map((one, n) => option(`estilo-${one}`, NAMES.style[one], config.style === one, { style: one }, n === 0)))}
        {group('Colores', PALETTE_NAMES.map(one => option(`color-${one}`, NAMES.palette[one], config.palette === one, { palette: one })))}
        {group('Decisiones', HIGHLIGHT_NAMES.map(one => option(`resaltar-${one}`, NAMES.highlight[one], config.highlight === one, { highlight: one })))}
        {group('Panel', [
          option('panel-si', 'Se abre solo', config.isPanelAuto, { isPanelAuto: true }),
          option('panel-no', 'Solo cuando lo pido', !config.isPanelAuto, { isPanelAuto: false }),
        ])}
      </Box>
      <Box flexDirection="column">
        <Text dimColor>Tab o flechas para moverte, Enter para elegir, Esc para cerrar. Se guarda solo.</Text>
        <Text dimColor>Para que Claude responda por temas: /output-style watermelon:ordenado</Text>
      </Box>
      {drawMessage(sample, look)}
    </Box>
  )
}

export function drawStatus(ui: UI, data: PanelData, palette: Palette, columns: number): RenderElement {
  const { Box, Text } = ui
  type Part = { name: string; value: string; color?: string }
  const { usage, totals } = data
  const active = data.agents.filter(one => one.phase === 'activo').length
  const parts: Part[] = []
  if (data.pending !== null) parts.push({ name: '', value: '◆ Una decisión te espera', color: palette.decision })
  if (active > 0) parts.push({ name: '', value: `● ${active} ${active === 1 ? 'subagente' : 'subagentes'}`, color: palette.topic })
  if (usage?.percent !== undefined) parts.push({ name: 'Contexto', value: `${usage.percent}%`, color: warn(usage.percent) })
  for (const limit of usage?.limits ?? []) {
    parts.push({ name: limitName(limit.kind), value: `${Math.round(limit.percent)}%`, color: warn(limit.percent) })
  }
  if (usage?.usd !== undefined) parts.push({ name: 'Sesión', value: dollars(usage.usd) })
  if (totals !== null) parts.push({ name: 'Hoy', value: dollars(totals.todayUsd) })

  // Si no cabe todo, se van primero los datos del final.
  const size = (one: Part) => width(one.name) + width(one.value) + (one.name === '' ? 0 : 1)
  let used = 0
  const shown = parts.filter((one, n) => {
    const wanted = size(one) + (n === 0 ? 0 : 3)
    if (used + wanted > columns - 4) {
      used = Number.POSITIVE_INFINITY
      return false
    }
    used += wanted
    return true
  })

  return (
    <Box flexDirection="row" paddingLeft={2}>
      <Text wrap="truncate-end">
        {shown.map((one, n) => (
          <Text>
            {n > 0 && <Text color={palette.line}> │ </Text>}
            {one.name !== '' && <Text dimColor>{`${one.name} `}</Text>}
            <Text color={one.color}>{one.value}</Text>
          </Text>
        ))}
      </Text>
    </Box>
  )

  function warn(percent: number): string | undefined {
    return percent >= 75 ? levelColor(percent, palette) : undefined
  }
}
