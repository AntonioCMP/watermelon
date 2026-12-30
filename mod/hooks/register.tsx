import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderElement, Timer } from 'claude-code'

import type { AgentView, Config, Pending, Topic, Usage } from '../types'
import { RESTYLED, cut, describe, duration, isCommand, label, summary } from './actions'
import { type Look, copyButton, decisionKey, drawMessage, tap, topicKey } from './draw'
import { type Section, hash, isPlain, parse } from './markdown'
import { BACKGROUND_NAMES, DEFAULTS, HIGHLIGHT_NAMES, LANGUAGE_NAMES, PALETTE_NAMES, STYLE_NAMES, paletteOf } from './palette'
import { type PanelData, drawPanel, drawSettings, drawStatus } from './panel'
import { sampleIn } from './sample'
import { openSession, readTotals, recordCost, recordTokens } from './spending'
import type { TapAction } from './tap'
import { guessLang, langOf, speak, t } from './texts'

const PANEL = 'watermelon-panel'
const SETTINGS = 'watermelon-estilo'
const PANEL_COLUMNS = 38
const MAX_TOPICS = 200
const MAX_AGENTS = 12
const AGENT_POLL_MS = 2000
const COPIED_MS = 2000
/** Desde qué largo una respuesta sin marcas lleva su botón de copiar. */
const LONG_REPLY = 160

const config = atom({ plugin: 'watermelon', key: 'config' } as const, DEFAULTS, { shape: 'config-2' })
const setting = atom({ plugin: 'watermelon', key: 'setting' } as const, { isLight: false, lang: 'es' })
const topics = atom({ plugin: 'watermelon', key: 'topics' } as const, [], { shape: 'topics-2' })
const pending = atom({ plugin: 'watermelon', key: 'pending' } as const, null)
const focus = atom({ plugin: 'watermelon', key: 'focus' } as const, null)
const now = atom({ plugin: 'watermelon', key: 'now' } as const, null)
const agents = atom({ plugin: 'watermelon', key: 'agents' } as const, [], { shape: 'agents-1' })
const clock = atom({ plugin: 'watermelon', key: 'clock' } as const, 0)
const usage = atom({ plugin: 'watermelon', key: 'usage' } as const, null, { shape: 'usage-1' })
const totals = atom({ plugin: 'watermelon', key: 'totals' } as const, null, { shape: 'totals-1' })

// Lo que se puede elegir con `/watermelon <opción> <valor>`, en los dos idiomas.
const CHOICES = {
  style: STYLE_NAMES,
  palette: PALETTE_NAMES,
  background: BACKGROUND_NAMES,
  highlight: HIGHLIGHT_NAMES,
  language: LANGUAGE_NAMES,
} as const
const OPTIONS: Record<string, keyof typeof CHOICES> = {
  estilo: 'style',
  style: 'style',
  color: 'palette',
  fondo: 'background',
  background: 'background',
  resaltar: 'highlight',
  highlight: 'highlight',
  idioma: 'language',
  language: 'language',
}
const VALUES: Record<string, string> = {
  cards: 'tarjetas',
  timeline: 'linea',
  watermelon: 'sandia',
  ocean: 'oceano',
  graphite: 'grafito',
  dark: 'oscuro',
  light: 'claro',
  glow: 'brillo',
  fill: 'fondo',
  label: 'etiqueta',
}

// Lo que se pierde al recargar el mod y no importa perder.
const tookMs = new Map<string, number>()
const agentSteps = new Map<string, string[]>()
/** Lo que copia cada botón a la vista, por fila y botón. */
const offered = new Map<string, string>()
let poll: Timer | undefined
let isReady = false
let isFullscreen = false
let hasOpenedPanel = false

export const register: Register = on => {
  // ── Inicio ────────────────────────────────────────────────────────────────

  on('session.start', async ($, e, next) => {
    const started = await next(e)
    const saved = await stored($)
    await update($, config, () => saved)
    await refreshSetting($)
    await $.command.register({
      name: 'watermelon',
      description: t().commandAbout,
      argumentHint: t().commandHint,
      immediate: true,
    })
    if (e.isInteractive) {
      const at = await $.clock.now()
      const measured = await $.session.usage()
      await openSession($, await $.session.id(), measured.cost?.usd ?? 0, measured.startedAt, at)
      await update($, clock, () => at)
      await update($, usage, () => viewOf(measured))
      await rebuildTopics($)
      await refreshTotals($)
      await refreshAgents($)
    }
    isReady = true
    await openPanelOnce($)
    return started
  })

  on('session.load', async ($, e, next) => {
    const loaded = await next(e)
    await update($, focus, () => null)
    await rebuildTopics($)
    return loaded
  })

  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear') {
      await update($, topics, () => [])
      await update($, pending, () => null)
      await update($, focus, () => null)
      await update($, agents, () => [])
    }
    return next(e)
  })

  on('config.set', async ($, e, next) => {
    const done = await next(e)
    if (e.key === 'theme' || e.key === 'language') await refreshSetting($)
    return done
  })

  // ── Qué está pasando ──────────────────────────────────────────────────────

  on('prompt.submit', async ($, e, next) => {
    if (!e.isMeta && e.command === undefined) await noticeLang($, e.text)
    await refreshSetting($)
    await update($, pending, () => null)
    await update($, focus, () => null)
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) await update($, now, () => t().thinking)
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const { agentId, tool, tool_use_id: id } = e
    const doing = label(tool, e)
    const startedAt = await $.clock.now()
    if (agentId === undefined) await update($, now, () => doing)
    else {
      agentSteps.set(agentId, [...(agentSteps.get(agentId) ?? []), doing].slice(-3))
      await refreshAgents($)
    }
    const ran = await next(e)
    tookMs.set(id, (await $.clock.now()) - startedAt)
    if (agentId === undefined) await update($, now, was => (was === doing ? t().thinking : was))
    return ran
  })

  on('session.append', async ($, e, next) => {
    const kept = await next(e)
    if (e.agentId !== undefined || e.message.type !== 'assistant') return kept
    const found = textsOf(e.message.content).flatMap(text => topicsOf(text, e.uuid))
    if (found.length > 0) await addTopics($, found)
    return kept
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    const at = await $.clock.now()
    if (e.usage) {
      const fresh = e.usage.input_tokens + e.usage.output_tokens + (e.usage.cache_creation_input_tokens ?? 0)
      await recordTokens($, await $.session.root(), fresh, at)
    }
    if (e.agentId !== undefined) {
      await refreshAgents($)
      return done
    }
    await update($, now, () => null)
    await update($, pending, () => (e.isAborted ? null : decisionOf(parse(e.answer))))
    await refreshTotals($)
    return done
  })

  on('agent.spawn', async ($, e, next) => {
    const spawned = await next(e)
    await refreshAgents($)
    return spawned
  })

  on('session.measure', async ($, e, next) => {
    const at = await $.clock.now()
    await update($, usage, () => viewOf(e))
    await update($, clock, () => at)
    if (e.cost) await recordCost($, await $.session.id(), await $.session.root(), e.cost.usd, at)
    await refreshTotals($)
    return next(e)
  })

  // ── La conversación ───────────────────────────────────────────────────────

  on('ui.message', async ($, e, next) => {
    const action = actionOf(e.data)
    if (action?.do === 'copy') await copy($, action.row, action.key)
    if (action?.do === 'open') await update($, { plugin: 'watermelon', key: 'isOpen', id: action.row }, (was = false) => !was)
    if (action?.do === 'focus') await update($, focus, () => ({ row: action.row, key: action.key }))
    return next(e)
  })

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.isSummary) return next(e)
    const { chosen, palette } = await dress($)
    if (!chosen.isOn) return next(e)
    const { text } = e.props
    const sections = parse(text)
    const row = e.requestId
    const isFull = e.viewport?.isFullscreen === true
    const { value: copiedKey } = await $.state.get({ plugin: 'watermelon', key: 'copied', id: row })
    const tools = {
      ui: $.ui.resolve(e),
      palette,
      row,
      copiedKey,
      offer: offerOf(row, isFull),
    }
    const { Box } = tools.ui
    const whole = copyButton(tools, `copiar-todo-${row}`, t().copyReply, text)
    if (isPlain(sections)) {
      const engine = await next(e)
      if (whole === null || text.length < LONG_REPLY) return engine
      return (
        <Box flexDirection="column">
          {engine}
          <Box paddingLeft={2} marginTop={1}>
            {whole}
          </Box>
        </Box>
      )
    }

    const keys = sections.filter(one => one.title !== undefined).map((_, n) => topicKey(e.props.text, n))
    const order = keys.length > 0 ? (await read($, topics)).map(one => one.key) : []
    const chosenTopic = keys.length > 1 ? await read($, focus) : null
    const waiting = decisionOf(sections) === null ? null : await read($, pending)
    const look: Look = {
      ...tools,
      style: chosen.style,
      highlight: chosen.highlight,
      columns: (e.viewport?.columns ?? 80) - 2,
      canGlow: isFull,
      pendingKey: waiting?.key,
      numbers: keys.map(key => (order.includes(key) ? order.indexOf(key) + 1 : undefined)),
      topicKeys: keys,
      focusKey: chosenTopic?.row === e.requestId ? chosenTopic.key : undefined,
      id: hash(e.requestId),
    }
    return (
      <Box flexDirection="column" marginTop={1} gap={1}>
        {drawMessage(sections, look)}
        {whole !== null && <Box paddingLeft={1}>{whole}</Box>}
      </Box>
    )
  })

  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    const { chosen, palette } = await dress($)
    if (e.surface !== 'terminal' || !chosen.isOn || e.props.isExpanded || e.props.calls.length === 0) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const { calls, isActive } = e.props
    const { ok, error, code, topic } = palette
    const failed = calls.filter(one => one.isErrored)

    // El grupo trae algo más que llamadas: se deja la línea del motor.
    if (e.props.isCallsOnly === false && failed.length === 0) return next(e)

    const id = e.requestId
    const { value: isShown = false } = await $.state.get({ plugin: 'watermelon', key: 'isOpen', id })
    const { value: copiedKey } = await $.state.get({ plugin: 'watermelon', key: 'copied', id })
    const isFull = e.viewport?.isFullscreen === true
    const tools = { ui: $.ui.resolve(e), palette, row: id, copiedKey, offer: offerOf(id, isFull) }
    const running = isActive ? calls.find(one => one.isRunning) : undefined
    const total = calls.reduce((sum, one) => sum + (tookMs.get(one.tool_use_id ?? '') ?? 0), 0)
    const room = Math.max(24, (e.viewport?.columns ?? 80) - 6)
    const commands = calls.map(one => commandOf(one.tool, one.input)).filter(one => one !== '')

    return (
      <Box flexDirection="column" paddingLeft={1} marginTop={1}>
        <Box flexDirection="row" columnGap={2}>
          {tap(
            tools.ui,
            'abrir',
            [
              { text: running ? '● ' : failed.length > 0 ? '✗ ' : '✓ ', color: running ? topic : failed.length > 0 ? error : ok },
              { text: `${summary(calls)}${total >= 1000 ? ` ${t().took(duration(total))}` : ''}${isFull ? (isShown ? ' ▾' : ' ▸') : ''}`, isDim: true },
            ],
            { do: 'open', row: id, key: 'abrir' },
          )}
          {!isShown && commands.length === 1 && copyButton(tools, 'copiar-comando', t().copyCommand, commands[0]!)}
        </Box>
        {running && (
          <Text dimColor wrap="truncate-end">
            {`  ${label(running.tool, running.input)}`}
          </Text>
        )}
        {(isShown ? calls : failed).map((one, n) => {
          const { verb, target } = describe(one.tool, one.input, !one.isRunning)
          const command = commandOf(one.tool, one.input)
          return (
            <Box flexDirection="column" paddingLeft={2}>
              <Text wrap="truncate-end">
                <Text color={one.isErrored ? error : undefined} dimColor={!one.isErrored}>{`${one.isErrored ? '✗ ' : ''}${verb} `}</Text>
                <Text color={code}>{target}</Text>
              </Text>
              {isShown && command !== '' && copyButton(tools, `copiar-${one.tool_use_id ?? n}`, t().copyCommand, command)}
              {one.isErrored && errorLines(one.output).map(line => <Text wrap="truncate-end">{`  ${cut(line, room)}`}</Text>)}
            </Box>
          )
        })}
      </Box>
    )
  })

  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    const { chosen, palette } = await dress($)
    if (e.surface !== 'terminal' || !chosen.isOn || e.props.isExpanded || !RESTYLED.has(e.props.tool)) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const { ok, error, code, topic } = palette
    const { tool, input, isRunning, isErrored, isInterrupted, tool_use_id: id } = e.props
    const { verb, target } = describe(tool, input, !isRunning)
    const mark = isRunning ? '●' : isErrored || isInterrupted ? '✗' : '✓'
    const took = tookMs.get(id) ?? 0
    const isFoldable = isCommand(tool) && !isRunning && !isErrored
    const { value: isShown = false } = await $.state.get({ plugin: 'watermelon', key: 'isOpen', id })
    const { value: copiedKey } = await $.state.get({ plugin: 'watermelon', key: 'copied', id })
    const isFull = e.viewport?.isFullscreen === true
    const tools = { ui: $.ui.resolve(e), palette, row: id, copiedKey, offer: offerOf(id, isFull) }
    const command = commandOf(tool, input)
    const room = Math.max(24, (e.viewport?.columns ?? 80) - 46)
    const parts = [
      { text: `${mark} `, color: isRunning ? topic : mark === '✗' ? error : ok },
      { text: `${verb} ` },
      { text: cut(target, room), color: code },
      { text: `${isInterrupted ? ` ${t().interrupted}` : took >= 1000 ? ` ${t().took(duration(took))}` : ''}${isFoldable && isFull ? (isShown ? ' ▾' : ' ▸') : ''}`, isDim: true },
    ]
    return (
      <Box flexDirection="row" paddingLeft={1} marginTop={1} columnGap={2}>
        {isFoldable ? (
          tap(tools.ui, 'abrir', parts, { do: 'open', row: id, key: 'abrir' })
        ) : (
          <Text>
            {parts.map(one => (
              <Text color={one.color} dimColor={one.isDim}>
                {one.text}
              </Text>
            ))}
          </Text>
        )}
        {command !== '' && copyButton(tools, 'copiar-comando', t().copyCommand, command)}
      </Box>
    )
  })

  on('ui.render', { component: 'ToolResult' }, async ($, e, next) => {
    const { chosen, palette } = await dress($)
    if (e.surface !== 'terminal' || !chosen.isOn || e.props.isExpanded || e.props.isErrored || !isCommand(e.props.tool)) return next(e)
    const id = e.props.tool_use_id
    const { value: isShown = false } = await $.state.get({ plugin: 'watermelon', key: 'isOpen', id })
    const { value: copiedKey } = await $.state.get({ plugin: 'watermelon', key: 'copied', id })
    const isFull = e.viewport?.isFullscreen === true
    const tools = { ui: $.ui.resolve(e), palette, row: id, copiedKey, offer: offerOf(id, isFull) }
    const { Box, Text } = tools.ui
    const output = outputText(e.props.output)
    if (output === '') return isShown ? next(e) : <Box />
    const lines = output.split('\n').length
    const button = copyButton(tools, 'copiar-resultado', t().copyResult, output)
    if (isShown) {
      return (
        <Box flexDirection="column">
          {await next(e)}
          <Box paddingLeft={3}>{button}</Box>
        </Box>
      )
    }
    return (
      <Box paddingLeft={3} flexDirection="row" columnGap={2}>
        <Text dimColor>{t().resultLines(lines)}</Text>
        {button}
      </Box>
    )
  })

  on('ui.render', { component: 'AskUserQuestion' }, async ($, e, next) => {
    const engine = await next(e)
    const { chosen, palette } = await dress($)
    if (e.surface !== 'terminal' || !chosen.isOn || e.props.tool !== 'AskUserQuestion') return engine
    const { Box, Client, Text } = $.ui.resolve(e)
    const { decision, decisionLight, decisionCore, code } = palette
    const isMoving = chosen.highlight === 'brillo' && e.viewport?.isFullscreen === true
    const size = Math.max(20, Math.min(60, (e.viewport?.columns ?? 80) - 4))
    return (
      <Box flexDirection="column">
        {isMoving ? (
          <Client
            key="brillo-pregunta"
            module="./glow.tsx"
            props={{ label: t().yourDecision, title: '', lines: [], width: size, color: decision, light: decisionLight, core: decisionCore, code, isBar: true }}
          />
        ) : (
          <Text bold color={decision}>
            {`◆ ${t().yourDecision}`}
          </Text>
        )}
        {engine}
      </Box>
    )
  })

  // ── Panel, selector y barra de abajo ──────────────────────────────────────

  on('ui.render', { component: 'Pane', requestId: PANEL }, async ($, e) => {
    const { chosen, palette } = await dress($)
    return drawPanel($.ui.resolve(e) as Look['ui'], await dataOf($), palette, e.props.bodyColumns, {
      goTo: async topic => {
        await update($, focus, () => ({ row: topic.row, key: topic.key }))
        const { deny } = await $.ui.scroll({ to: { requestId: topic.row }, block: 'start' })
        if (deny !== undefined) $.ui.toast(t().topicGone)
      },
      view: async agentId => {
        const { deny } = await $.ui.view(agentId === undefined ? {} : { agentId })
        if (deny !== undefined) $.ui.toast(t().agentGone)
      },
      settings: () => openSettings($),
    })
  })

  on('ui.render', { component: 'Pane', requestId: SETTINGS }, async ($, e) => {
    const { chosen, palette } = await dress($)
    const sample = parse(sampleIn((await read($, setting)).lang))
    const look: Look = {
      ui: $.ui.resolve(e) as Look['ui'],
      palette,
      style: chosen.style,
      highlight: chosen.highlight,
      columns: Math.min(84, e.props.bodyColumns - 2),
      canGlow: e.surface === 'terminal' && e.viewport?.isFullscreen === true,
      pendingKey: decisionOf(sample)?.key,
      numbers: [1, 2],
      topicKeys: ['muestra-1', 'muestra-2'],
      row: 'muestra',
      id: 'muestra',
    }
    return drawSettings(look.ui, chosen, sample, look, change => save($, change))
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const { chosen, palette } = await dress($)
    if (e.surface !== 'terminal' || !chosen.isOn) return next(e)
    isFullscreen = e.viewport?.isFullscreen === true
    void openPanelOnce($)
    const ui = $.ui.resolve(e)
    const bar = drawStatus(ui, await dataOf($), palette, e.props.columns)
    if (e.props.text === null) return bar
    return (
      <ui.Box flexDirection="column">
        {await next(e)}
        {bar}
      </ui.Box>
    )
  })

  on('command.run', { command: 'watermelon' }, async ($, e) => {
    const [name = '', value = ''] = e.args.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/)
    const say = (text: string) => ({ text, isTextDisplayOnly: true }) as const

    await dress($)

    if (name === '') {
      await openSettings($)
      return say(t().opened)
    }
    if (name === 'panel') {
      hasOpenedPanel = true
      await refreshTotals($)
      await $.ui.open({ id: PANEL, title: 'Watermelon', columns: PANEL_COLUMNS })
      return say(t().panelOpened)
    }
    const option = OPTIONS[name]
    const picked = option && CHOICES[option].find(one => one === (VALUES[value] ?? value))
    if (option && picked) {
      await save($, { [option]: picked })
      const names: Record<string, string> = t()[option]
      return say(t().chose(t().groups[option], names[picked]!))
    }
    const isOn = name === 'encender' || name === 'on'
    if (isOn || name === 'apagar' || name === 'off') {
      await save($, { isOn })
      if (!isOn) await $.ui.close({ id: PANEL })
      return say(isOn ? t().on : t().off)
    }
    return say(t().help)
  })
}

// ── Piezas compartidas ────────────────────────────────────────────────────

/** Lo elegido y sus colores, con los textos ya en el idioma de la persona. */
async function dress($: EngineInterface): Promise<{ chosen: Config; palette: Look['palette'] }> {
  const chosen = await read($, config)
  const { isLight, lang } = await read($, setting)
  speak(lang)
  return { chosen, palette: paletteOf(chosen.palette, isLight) }
}

/** Resuelve lo que está en automático con el tema y el idioma de Claude Code. */
async function refreshSetting($: EngineInterface): Promise<void> {
  const { background, language } = await read($, config)
  const found = await detected($)
  const isLight = background === 'auto' ? found.isLight : background === 'claro'
  const lang = language !== 'auto' ? language : (found.lang ?? 'es')
  speak(lang)
  const was = await read($, setting)
  if (was.isLight !== isLight || was.lang !== lang) await update($, setting, () => ({ isLight, lang }))
}

/** Si algo no se puede leer, el mod sigue con fondo oscuro y en español. */
async function detected($: EngineInterface): Promise<{ isLight: boolean; lang?: 'es' | 'en' }> {
  try {
    const rows = await $.config.list()
    const theme = String(rows.find(one => one.key === 'theme')?.value ?? '')
    const isLight = theme === 'auto' ? /;(7|15)$/.test((await $.env.get('COLORFGBG')) ?? '') : theme.startsWith('light')
    const asked = langOf(rows.find(one => one.key === 'language')?.value) ?? langOf(await $.store.get('lang'))
    return { isLight, lang: asked ?? langOf((await $.env.get('LC_ALL')) || (await $.env.get('LANG'))) }
  } catch {
    return { isLight: false }
  }
}

/** Anota en qué idioma escribe la persona, la primera vez que se nota. */
async function noticeLang($: EngineInterface, text: string): Promise<void> {
  if ((await $.store.get('lang')) !== undefined) return
  const lang = guessLang(text)
  if (lang !== undefined) await $.store.set('lang', lang)
}

async function dataOf($: EngineInterface): Promise<PanelData> {
  return {
    topics: await read($, topics),
    pending: await read($, pending),
    now: await read($, now),
    agents: await read($, agents),
    clock: await read($, clock),
    usage: await read($, usage),
    totals: await read($, totals),
  }
}

/**
 * Abre el panel una vez por sesión. Lo llaman el inicio y la barra de abajo,
 * porque cualquiera de los dos puede llegar primero.
 */
async function openPanelOnce($: EngineInterface): Promise<void> {
  if (!isReady || !isFullscreen || hasOpenedPanel) return
  hasOpenedPanel = true
  const { isPanelAuto, isOn } = await stored($)
  if (isPanelAuto && isOn) await $.ui.open({ id: PANEL, title: 'Watermelon', columns: PANEL_COLUMNS })
}

/** Copia y lo confirma en el mismo botón durante un par de segundos. Si no pudo, lo dice. */
async function copy($: EngineInterface, id: string, key: string): Promise<void> {
  const text = offered.get(`${id}|${key}`)
  const isCopied = text !== undefined && (await $.ui.copy({ text, surface: 'terminal' }).catch(() => undefined))?.isCopied === true
  if (!isCopied) {
    $.ui.toast(t().copyFailed)
    return
  }
  await update($, { plugin: 'watermelon', key: 'copied', id }, () => key)
  $.clock.after(COPIED_MS, () => void update($, { plugin: 'watermelon', key: 'copied', id }, (was = '') => (was === key ? '' : was)))
}

/** Sin pantalla completa el ratón no llega, así que no se ofrece copiar. */
function offerOf(row: string, isFull: boolean): Look['offer'] {
  return isFull ? (key, text) => void offered.set(`${row}|${key}`, text) : undefined
}

function actionOf(data: unknown): TapAction | undefined {
  const { do: what, row, key } = (data ?? {}) as Partial<TapAction>
  if (typeof row !== 'string' || typeof key !== 'string') return undefined
  return what === 'copy' || what === 'open' || what === 'focus' ? { do: what, row, key } : undefined
}

async function openSettings($: EngineInterface): Promise<void> {
  await $.ui.open({ id: SETTINGS, title: t().settingsTitle, focus: true, closeOnEscape: true, placement: 'full', rows: 36 })
}

async function save($: EngineInterface, change: Partial<Config>): Promise<void> {
  const next = { ...(await stored($)), ...change }
  await $.store.set('config', next)
  await update($, config, () => next)
  await refreshSetting($)
}

async function addTopics($: EngineInterface, found: Topic[]): Promise<void> {
  await update($, topics, list => {
    const known = new Set(list.map(one => one.key))
    return [...list, ...found.filter(one => !known.has(one.key))].slice(-MAX_TOPICS)
  })
}

async function rebuildTopics($: EngineInterface): Promise<void> {
  const rows = await $.session.messages({ last: 4096 })
  if ('deny' in rows) return
  const found = rows.filter(one => one.role === 'assistant').flatMap(one => topicsOf(one.text, one.uuid ?? ''))
  await update($, topics, () => [])
  await addTopics($, found)
  const last = rows[rows.length - 1]
  await update($, pending, () => (last?.role === 'assistant' ? decisionOf(parse(last.text)) : null))
}

async function refreshTotals($: EngineInterface): Promise<void> {
  const fresh = await readTotals($, await $.session.root(), await $.clock.now())
  await update($, totals, () => fresh)
}

async function refreshAgents($: EngineInterface): Promise<void> {
  const at = await $.clock.now()
  const listed = await $.agent.list()
  const before = await read($, agents)
  const known = new Map(before.map(one => [one.id, one]))
  const fresh: AgentView[] = listed.map(one => {
    const phase = PHASE[one.status] ?? 'espera'
    const isOver = phase === 'listo' || phase === 'fallo'
    return {
      id: one.id,
      title: one.description || one.name || one.type,
      type: one.type,
      phase,
      steps: agentSteps.get(one.id) ?? [],
      startTime: one.startTime,
      endTime: isOver ? (known.get(one.id)?.endTime ?? at) : undefined,
      tokens: one.tokenCount,
      usd: one.cost?.usd,
    }
  })
  const ids = new Set(fresh.map(one => one.id))
  const gone = before
    .filter(one => !ids.has(one.id))
    .map(one => (one.phase === 'activo' || one.phase === 'espera' ? { ...one, phase: 'listo' as const, endTime: at } : one))
  const next = [...gone, ...fresh].sort((a, b) => a.startTime - b.startTime).slice(-MAX_AGENTS)
  if (JSON.stringify(next) !== JSON.stringify(before)) await update($, agents, () => next)

  const isBusy = next.some(one => one.phase === 'activo')
  if (isBusy) await update($, clock, () => at)
  if (isBusy && poll === undefined) poll = $.clock.every(AGENT_POLL_MS, () => void refreshAgents($))
  if (!isBusy && poll !== undefined) {
    poll.cancel()
    poll = undefined
  }
}

const PHASE: Record<string, AgentView['phase']> = {
  running: 'activo',
  pending: 'espera',
  waiting: 'espera',
  idle: 'espera',
  completed: 'listo',
  failed: 'fallo',
  killed: 'fallo',
}

async function stored($: Pick<EngineInterface, 'store'>): Promise<Config> {
  const value = await $.store.get('config')
  const saved = typeof value === 'object' && value !== null ? (value as Partial<Config>) : {}
  return {
    style: STYLE_NAMES.find(one => one === saved.style) ?? DEFAULTS.style,
    palette: PALETTE_NAMES.find(one => one === saved.palette) ?? DEFAULTS.palette,
    highlight: HIGHLIGHT_NAMES.find(one => one === saved.highlight) ?? DEFAULTS.highlight,
    background: BACKGROUND_NAMES.find(one => one === saved.background) ?? DEFAULTS.background,
    // Quien ya había elegido algo antes de haber idiomas lo usaba en español.
    language: LANGUAGE_NAMES.find(one => one === saved.language) ?? (saved.style === undefined ? DEFAULTS.language : 'es'),
    isPanelAuto: saved.isPanelAuto ?? DEFAULTS.isPanelAuto,
    isOn: saved.isOn ?? DEFAULTS.isOn,
  }
}

function viewOf(e: { context: { percent?: number; tokens?: number; window: number }; rateLimits: { kind: string; percentUsed: number; resetsAt?: string }[]; cost?: { usd: number } }): Usage {
  return {
    percent: e.context.percent,
    tokens: e.context.tokens,
    window: e.context.window,
    limits: e.rateLimits.map(one => ({ kind: one.kind, percent: one.percentUsed, resetsAt: one.resetsAt })),
    usd: e.cost?.usd,
  }
}

function textsOf(content: unknown): string[] {
  if (typeof content === 'string') return [content]
  if (!Array.isArray(content)) return []
  return content.flatMap(one => (one?.type === 'text' && typeof one.text === 'string' ? [one.text as string] : []))
}

function topicsOf(text: string, row: string): Topic[] {
  return parse(text)
    .filter(one => one.title !== undefined)
    .map((one, n) => ({ key: topicKey(text, n), row, title: one.title!, hasDecision: one.blocks.some(block => block.kind === 'decision') }))
}

function decisionOf(sections: Section[]): Pending | null {
  const found = sections.flatMap(one => one.blocks).filter(block => block.kind === 'decision')
  const last = found[found.length - 1]
  return last === undefined ? null : { key: decisionKey(last.title, last.text), title: last.title, isOpen: last.isOpen }
}

/** Lo último que dijo un error, que es donde suele estar la causa. */
function errorLines(output: unknown): string[] {
  if (typeof output !== 'string') return []
  const lines = output.split('\n').map(line => line.trim())
  return lines.filter(line => /[\p{L}\p{N}]/u.test(line) && !/^(Error: )?Exit code \d+$/.test(line)).slice(-2)
}

/** El comando tal como se ejecutó, o nada si la herramienta no es una terminal. */
function commandOf(tool: string, input: unknown): string {
  const command = isCommand(tool) && typeof input === 'object' && input !== null ? (input as { command?: unknown }).command : undefined
  return typeof command === 'string' ? command : ''
}

function outputText(output: unknown): string {
  if (typeof output !== 'object' || output === null) return ''
  const { stdout, stderr } = output as { stdout?: unknown; stderr?: unknown }
  return [stdout, stderr].filter((one): one is string => typeof one === 'string' && one.trim() !== '').join('\n').trimEnd()
}
