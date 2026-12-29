import { expect, mock, test } from 'claude-code/testing'

import { sampleIn } from '../hooks/sample'

const message = (text: string, columns: number, isFullscreen = true) =>
  ({
    plugin: 'watermelon',
    component: 'AssistantMessage',
    surface: 'terminal',
    requestId: 'fila-1',
    viewport: { columns, rows: 50, isFullscreen },
    props: { text, isSummary: false },
  }) as any

const run = (args: string) => ({ command: 'watermelon', args }) as any

for (const style of ['tarjetas', 'editorial', 'linea'] as const) {
  for (const highlight of ['brillo', 'fondo', 'etiqueta'] as const) {
    test(`${style} con ${highlight} dibuja la muestra completa, ancha y angosta`, async ($, on) => {
      mock.store(on)
      await $.command.run(run(`estilo ${style}`))
      await $.command.run(run(`resaltar ${highlight}`))
      for (const columns of [120, 60, 34]) {
        const ui = await $.ui.mount(message(sampleIn('es'), columns))
        const shown = JSON.stringify(await ui.drawn())
        for (const words of ['Qué cambió', 'Lo que falta', 'session.ts']) expect(shown).toContain(words)
        expect(shown).toContain('reglas de acceso')
        await ui.unmount()
      }
    })
  }
}

test('un texto común y el mod apagado quedan en manos del motor', async ($, on) => {
  mock.store(on)
  on('ui.close', () => ({ value: {} }) as any)
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>motor</Text>
  })
  const common = await $.ui.mount(message('Solo un párrafo.', 100))
  expect((await common.find({ type: 'Text', text: /motor/ }))?.text).toBe('motor')
  await common.unmount()

  await $.command.run(run('apagar'))
  const off = await $.ui.mount(message(sampleIn('es'), 100))
  expect((await off.find({ type: 'Text', text: /motor/ }))?.text).toBe('motor')
  await off.unmount()
})
