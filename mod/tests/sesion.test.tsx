import { expect, mock, test } from 'claude-code/testing'

import { memory } from './memoria'

const NOW = new Date(2026, 11, 29, 12, 0).getTime()
const ANSWER = '## Uno\n\nA\n\n## Dos\n\n> **Decisión:** ¿Seguimos?\n>\n> - Sí\n> - No'
const run = (args: string) => ({ command: 'watermelon', args }) as any

const pane = (requestId: string, bodyColumns = 38) =>
  ({
    plugin: 'watermelon',
    component: 'Pane',
    surface: 'terminal',
    requestId,
    viewport: { columns: 170, rows: 50, isFullscreen: true },
    props: { title: 'x', isFocused: false, bodyColumns, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
  }) as any

/** Lo que el motor contestaría debajo del mod. */
function engine(on: any, viewed: unknown[], agents: unknown[] = [], answer = ANSWER) {
  mock.clock(on, { now: NOW })
  on('command.register', () => ({ value: { command: 'watermelon' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.view', (_: unknown, e: any) => (viewed.push(e.agentId), { value: {} }))
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: 's1' }))
  on('session.root', () => ({ value: '/proyecto' }))
  on('session.messages', () => ({ value: [{ role: 'user', text: 'hola', uuid: 'u1' }, { role: 'assistant', text: answer, uuid: 'fila-1' }] }))
  on('session.usage', () => ({
    value: { startedAt: NOW, context: { percent: 12, tokens: 24_000, window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 62 }], cost: { usd: 0 } },
  }))
  on('agent.list', () => ({ value: agents }))
}

test('el panel lista temas, decisión y uso, y elegir un tema pliega los anteriores', async ($, on) => {
  mock.store(on)
  engine(on, [])
  await $.session.start({ cwd: '/proyecto', surface: 'terminal', isInteractive: true } as any)

  const ui = await $.ui.mount(pane('watermelon-panel'))
  const shown = JSON.stringify(await ui.drawn())
  for (const words of ['Uno', 'Dos', '¿Seguimos?', '62%', '12%']) expect(shown).toContain(words)

  const topic = (await ui.findAll({ type: 'Button' })).find(one => one.text.includes('Dos'))
  // Aquí no hay un chat que desplazar: el motor de prueba rechaza esa parte.
  await ui.press({ key: topic!.key! }).catch(() => undefined)
  await ui.unmount()

  const chat = await $.ui.mount({
    plugin: 'watermelon',
    component: 'AssistantMessage',
    surface: 'terminal',
    requestId: 'fila-1',
    viewport: { columns: 100, rows: 50, isFullscreen: true },
    props: { text: ANSWER, isSummary: false },
  } as any)
  const taps = (await chat.findAll({ type: 'Client' })).filter(one => !one.key!.startsWith('brillo'))
  const texts = await Promise.all(taps.map(async one => (await chat.find({ type: 'Text', in: one.key! }))?.text.trim()))
  expect(texts).toEqual(['▸ 1  Uno', '[ Copiar respuesta ]'])
  await chat.unmount()
})

test('un clic en un subagente abre su conversación', async ($, on) => {
  const viewed: unknown[] = []
  mock.store(on)
  engine(on, viewed, [{ id: 'ag-1', type: 'Explore', description: 'Buscar rutas', status: 'completed', startTime: NOW, tokenCount: 1500 }])
  await $.session.start({ cwd: '/proyecto', surface: 'terminal', isInteractive: true } as any)

  const ui = await $.ui.mount(pane('watermelon-panel'))
  const agent = (await ui.findAll({ type: 'Button' })).find(one => one.text.includes('Buscar rutas'))
  await ui.press({ key: agent!.key! })
  expect(viewed).toEqual(['ag-1'])
  await ui.unmount()
})

test('lo elegido con el comando y en el selector queda guardado', async ($, on) => {
  const store = memory()
  store.answer(on)
  on('ui.open', () => ({ value: { isPlaced: true } }) as any)
  await $.command.run(run('estilo línea'))
  await $.command.run(run('color oceano'))
  expect(store.peek('config')).toMatchObject({ style: 'linea', palette: 'oceano', highlight: 'brillo' })

  const ui = await $.ui.mount(pane('watermelon-estilo', 100))
  const option = (await ui.findAll({ type: 'Button' })).find(one => one.text.includes('Grafito'))
  await ui.press({ key: option!.key! })
  expect(store.peek('config')).toMatchObject({ style: 'linea', palette: 'grafito' })
  await ui.unmount()
})

test('un valor desconocido muestra la ayuda y no cambia nada', async ($, on) => {
  const store = memory()
  store.answer(on)
  const answer = (await $.command.run(run('estilo inventado'))) as any
  expect(answer.text).toContain('/watermelon panel')
  expect(store.peek('config')).toBe(undefined)
})

test('el panel distingue una decisión de algo que solo la persona puede dar', async ($, on) => {
  mock.store(on)
  engine(on, [], [], '> **Te toca:** Mándame el Excel\n> - El de enero')
  await $.session.start({ cwd: '/proyecto', surface: 'terminal', isInteractive: true } as any)
  const ui = await $.ui.mount(pane('watermelon-panel'))
  const shown = JSON.stringify(await ui.drawn())
  expect(shown).toContain('Claude necesita algo de ti')
  expect(shown).toContain('Mándame el Excel')
  expect(shown).not.toContain('Una decisión te espera')
  await ui.unmount()
})
