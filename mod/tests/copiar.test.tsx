import { expect, mock, test } from 'claude-code/testing'

const BASE = { plugin: 'watermelon', surface: 'terminal', viewport: { columns: 100, rows: 50, isFullscreen: true } }
const reply = (text: string) => ({ ...BASE, component: 'AssistantMessage', requestId: 'fila-1', props: { text, isFirstOfReply: true } }) as any
const TEXT = '## Instalar\n\nCorre esto:\n\n```bash\nnpm install watermelon\n```\n\n## Después\n\n```\n/tui fullscreen\n```'

/** El motor debajo del mod, con un portapapeles que se puede leer. */
function clipboard(on: any, isCopied = true) {
  const copied: string[] = []
  mock.store(on)
  const clock = mock.clock(on)
  on('ui.copy', (_: unknown, e: any) => {
    copied.push(e.text)
    return { value: isCopied ? { isCopied: true } : { isCopied: false, reason: 'no-clipboard' } }
  })
  on('ui.toast', () => ({ value: undefined }))
  return { copied, clock }
}

/** Lo que se puede pulsar, con el texto que muestra. */
async function buttons(ui: any): Promise<{ key: string; text: string }[]> {
  const found = (await ui.findAll({ type: 'Client' })) as { key: string }[]
  return Promise.all(found.map(async ({ key }) => ({ key, text: (await ui.find({ type: 'Text', in: key })).text })))
}

const tap = (ui: any, key: string) => ui.pointer({ type: 'down', x: 1, y: 0, button: 'left', in: key })

test('cada bloque de código copia solo su contenido, y el último botón toda la respuesta', async ($, on) => {
  const { copied, clock } = clipboard(on)
  const ui = await $.ui.mount(reply(TEXT))
  const found = await buttons(ui)
  expect(found.map(one => one.text)).toEqual(['[ Copiar ]', '[ Copiar ]', '[ Copiar respuesta ]'])
  for (const one of found) await tap(ui, one.key)
  expect(copied).toEqual(['npm install watermelon', '/tui fullscreen', TEXT])

  expect((await buttons(ui)).map(one => one.text)).toEqual(['[ Copiar ]', '[ Copiar ]', '[ ✓ Copiado ]'])
  await clock.advance(2100)
  expect((await buttons(ui)).map(one => one.text)).toEqual(['[ Copiar ]', '[ Copiar ]', '[ Copiar respuesta ]'])
  await ui.unmount()
})

test('una tarjeta con código no tiene bordes a los lados', async ($, on) => {
  clipboard(on)
  const ui = await $.ui.mount(reply(TEXT))
  expect(JSON.stringify(await ui.drawn())).not.toMatch(/borderStyle|│/)
  await ui.unmount()
})

test('si no se pudo copiar, el botón no dice que sí', async ($, on) => {
  const { copied } = clipboard(on, false)
  const ui = await $.ui.mount(reply(TEXT))
  await tap(ui, (await buttons(ui))[0]!.key)
  expect(copied).toHaveLength(1)
  expect((await buttons(ui))[0]!.text).toBe('[ Copiar ]')
  await ui.unmount()
})

test('una respuesta larga sin marcas también se copia, y una corta queda igual', async ($, on) => {
  const { copied } = clipboard(on)
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>motor</Text>
  })
  const long = 'Una frase cualquiera. '.repeat(12)
  const ui = await $.ui.mount(reply(long))
  await tap(ui, (await buttons(ui))[0]!.key)
  expect(copied).toEqual([long])
  await ui.unmount()

  const short = await $.ui.mount(reply('Listo.'))
  expect(await buttons(short)).toEqual([])
  await short.unmount()
})

test('un comando ejecutado copia el comando real y su resultado', async ($, on) => {
  const { copied } = clipboard(on)
  const input = { command: 'npm test -- --watch=false', description: 'Correr las pruebas' }
  const use = await $.ui.mount({
    ...BASE,
    component: 'ToolUse',
    requestId: 'uso-1',
    props: { tool: 'Bash', input, tool_use_id: 'uso-1', isRunning: false, isErrored: false, isInterrupted: false, isExpanded: false },
  } as any)
  await tap(use, 'copiar-comando')
  await use.unmount()

  const result = await $.ui.mount({
    ...BASE,
    component: 'ToolResult',
    requestId: 'uso-1',
    props: { tool: 'Bash', tool_use_id: 'uso-1', output: { stdout: 'ok 1\nok 2\n', stderr: '' }, isErrored: false, isExpanded: false },
  } as any)
  await tap(result, 'copiar-resultado')
  await result.unmount()
  expect(copied).toEqual(['npm test -- --watch=false', 'ok 1\nok 2'])
})

test('un grupo con un solo comando lo copia sin abrirlo, y con varios se abre primero', async ($, on) => {
  const { copied } = clipboard(on)
  const call = (command: string) => ({ tool: 'Bash', input: { command }, tool_use_id: command, isRunning: false, isErrored: false, output: '' })
  const group = (id: string, calls: unknown[]) => ({ ...BASE, component: 'ToolGroup', requestId: id, props: { calls, isActive: false, isExpanded: false, isCallsOnly: true } }) as any
  const one = await $.ui.mount(group('g1', [call('ls -la')]))
  await tap(one, 'copiar-comando')
  await one.unmount()

  const two = await $.ui.mount(group('g2', [call('git status'), call('git diff')]))
  expect((await buttons(two)).map(one => one.key)).toEqual(['abrir'])
  await tap(two, 'abrir')
  expect((await buttons(two)).map(one => one.key)).toEqual(['abrir', 'copiar-git status', 'copiar-git diff'])
  await tap(two, 'copiar-git diff')
  await two.unmount()
  expect(copied).toEqual(['ls -la', 'git diff'])
})

test('mover el ratón durante el clic copia igual, y una sola vez', async ($, on) => {
  const { copied } = clipboard(on)
  const ui: any = await $.ui.mount(reply(TEXT))
  const { key } = (await buttons(ui))[0]!
  await tap(ui, key)
  await ui.pointer({ type: 'move', x: 4, y: 1, button: 'left', in: key })
  await ui.pointer({ type: 'up', x: 4, y: 1, button: 'left', in: key })
  expect(copied).toEqual(['npm install watermelon'])
  await ui.pointer({ type: 'down', x: 1, y: 0, button: 'right', in: key })
  expect(copied).toHaveLength(1)
  await ui.unmount()
})

test('sin pantalla completa no se dibujan botones que no podrían pulsarse', async ($, on) => {
  clipboard(on)
  const ui = await $.ui.mount({ ...reply(TEXT), viewport: { columns: 100, rows: 50, isFullscreen: false } })
  expect(await buttons(ui)).toEqual([])
  expect(JSON.stringify(await ui.drawn())).toContain('npm install watermelon')
  await ui.unmount()
})
