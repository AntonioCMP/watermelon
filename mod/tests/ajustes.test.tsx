import { expect, test } from 'claude-code/testing'

import { PALETTE_NAMES, paletteOf } from '../hooks/palette'
import { guessLang, langOf } from '../hooks/texts'
import { memory } from './memoria'

const run = (args: string) => ({ command: 'watermelon', args }) as any
const REPLY = '## One\n\nA\n\n## Two\n\n> **Decisión:** Which one?\n> - **A. This**: fast\n> - **B. That**: safe'
const reply = {
  plugin: 'watermelon',
  component: 'AssistantMessage',
  surface: 'terminal',
  requestId: 'fila-1',
  viewport: { columns: 100, rows: 50, isFullscreen: false },
  props: { text: REPLY, isSummary: false },
} as any

/** Claude Code con un tema, un idioma y unas variables del sistema. */
function computer(on: any, { theme = 'dark', language = 'Default (English)', env = {} as Record<string, string>, held = {} as Record<string, unknown> }) {
  const store = memory(held)
  store.answer(on)
  on('config.list', () => ({ value: [{ key: 'theme', value: theme }, { key: 'language', value: language }] }))
  on('env.get', (_: unknown, e: any) => ({ value: env[e.name] }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('prompt.submit', (_: unknown, e: any) => ({ text: e.text }))
  return store
}

const drawn = async ($: any) => {
  const ui = await $.ui.mount(reply)
  const shown = JSON.stringify(await ui.drawn())
  await ui.unmount()
  return shown
}

test('con un tema claro usa los colores claros, y se puede forzar el otro', async ($, on) => {
  computer(on, { theme: 'light' })
  await $.command.run(run('estilo tarjetas'))
  expect(await drawn($)).toContain(paletteOf('sandia', true).decision)
  await $.command.run(run('fondo oscuro'))
  expect(await drawn($)).toContain(paletteOf('sandia', false).decision)
})

test('un tema automático mira el fondo que anuncia la terminal', async ($, on) => {
  computer(on, { theme: 'auto', env: { COLORFGBG: '0;15' } })
  await $.command.run(run('estilo tarjetas'))
  expect(await drawn($)).toContain(paletteOf('sandia', true).decision)
})

test('los comandos en inglés eligen lo mismo y contestan en el idioma elegido', async ($, on) => {
  const store = computer(on, {})
  expect(((await $.command.run(run('language en'))) as any).text).toBe('Language: English.')
  expect(((await $.command.run(run('style cards'))) as any).text).toBe('Style: Cards.')
  expect(((await $.command.run(run('background light'))) as any).text).toBe('Background: Light.')
  await $.command.run(run('color ocean'))
  await $.command.run(run('highlight fill'))
  expect(store.peek('config')).toMatchObject({ language: 'en', style: 'tarjetas', background: 'claro', palette: 'oceano', highlight: 'fondo' })
  const shown = await drawn($)
  expect(shown).toContain('Copy reply')
  expect(shown).toContain('YOUR DECISION')
  expect(((await $.command.run(run('idioma es'))) as any).text).toBe('Idioma: Español.')
})

test('en automático aprende el idioma de lo que escribe la persona, una sola vez', async ($, on) => {
  const store = computer(on, { env: { LANG: 'es_EC.UTF-8' } })
  await $.prompt.submit({ text: 'ok', wait: false } as any)
  expect(store.peek('lang')).toBe(undefined)
  await $.prompt.submit({ text: 'please fix the login and add a test for it', wait: false } as any)
  expect(store.peek('lang')).toBe('en')
  expect(await drawn($)).toContain('Copy reply')
  await $.prompt.submit({ text: 'ahora haz lo mismo para la otra página porfa', wait: false } as any)
  expect(store.peek('lang')).toBe('en')
})

test('quien ya usaba Watermelon sigue en español aunque su sistema esté en inglés', async ($, on) => {
  const store = computer(on, { env: { LANG: 'en_US.UTF-8' }, held: { config: { style: 'editorial', palette: 'sandia', highlight: 'brillo', isPanelAuto: true, isOn: true } } })
  await $.command.run(run('color grafito'))
  expect(store.peek('config')).toMatchObject({ language: 'es', style: 'editorial' })
  expect(await drawn($)).toContain('Copiar respuesta')
})

test('el idioma se reconoce solo cuando es claro', () => {
  expect(guessLang('porfa revisa que todo esto no gaste muchos tokens')).toBe('es')
  expect(guessLang('can you check the build and fix it')).toBe('en')
  expect(guessLang('git status')).toBe(undefined)
  expect(guessLang('`the and of to` src/the/and/of.ts')).toBe(undefined)
  expect([langOf('es_EC.UTF-8'), langOf('Spanish'), langOf('español'), langOf('en_US.UTF-8')]).toEqual(['es', 'es', 'es', 'en'])
  expect([langOf('C.UTF-8'), langOf('Default (English)'), langOf(undefined), langOf('estonian')]).toEqual([undefined, undefined, undefined, undefined])
})

test('todos los textos de color se leen sobre su fondo', () => {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(one => (one <= 0.03928 ? one / 12.92 : ((one + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }
  const contrast = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
  const poor: string[] = []
  for (const name of PALETTE_NAMES) {
    for (const [isLight, ground] of [[true, '#ffffff'], [false, '#1e1e1e']] as const) {
      const { decisionBg, decisionInk, topic, decision, code, ok, warn, error } = paletteOf(name, isLight)
      for (const [key, color] of Object.entries({ topic, decision, code, ok, warn, error })) if (contrast(color, ground) < 4.5) poor.push(`${name} ${ground} ${key}`)
      if (contrast(decisionInk, decisionBg) < 7) poor.push(`${name} ${ground} decisionInk`)
      if (contrast(decision, decisionBg) < 4.5) poor.push(`${name} ${ground} decision sobre su fondo`)
    }
  }
  expect(poor).toEqual([])
})
