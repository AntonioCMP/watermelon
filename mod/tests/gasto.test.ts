import { expect, test } from 'claude-code/testing'

import { dayOf, openSession, readTotals, recordCost, recordTokens } from '../hooks/spending'
import { memory } from './memoria'

const DAY = 86_400_000
const NOW = new Date(2026, 11, 29, 12, 0).getTime()

test('el gasto se suma una sola vez por sesión, al día y al proyecto', async () => {
  const { $ } = memory()
  await openSession($, 's1', 0, NOW, NOW)
  await recordCost($, 's1', '/a', 0.1, NOW)
  await recordCost($, 's1', '/a', 0.1, NOW)
  await recordCost($, 's1', '/a', 0.25, NOW)
  await openSession($, 's2', 0, NOW, NOW)
  await recordCost($, 's2', '/b', 1, NOW)
  await recordTokens($, '/a', 500, NOW)

  const totals = await readTotals($, '/a', NOW)
  expect(totals.todayUsd.toFixed(4)).toBe('1.2500')
  expect(totals.projectUsd.toFixed(4)).toBe('0.2500')
  expect(totals.todayTokens).toBe(500)
})

test('retomar una sesión de otro día no cobra otra vez lo de antes', async () => {
  const { $ } = memory()
  await openSession($, 'vieja', 5, NOW - 3 * DAY, NOW)
  await recordCost($, 'vieja', '/a', 5.5, NOW)
  expect((await readTotals($, '/a', NOW)).todayUsd.toFixed(2)).toBe('0.50')
})

test('después de /clear la cuenta de la sesión vuelve a empezar', async () => {
  const { $ } = memory()
  await openSession($, 's', 0, NOW, NOW)
  await recordCost($, 's', '/a', 2, NOW)
  await recordCost($, 's', '/a', 0.3, NOW)
  expect((await readTotals($, '/a', NOW)).todayUsd.toFixed(2)).toBe('2.30')
})

test('la semana son siete días y las marcas viejas se borran', async () => {
  const { $, peek } = memory({
    [`dia:${dayOf(NOW - 6 * DAY)}`]: { usd: 2, tokens: 0 },
    [`dia:${dayOf(NOW - 7 * DAY)}`]: { usd: 50, tokens: 0 },
    'sesion:vieja': { usd: 1, day: dayOf(NOW - 60 * DAY) },
    'sesion:reciente': { usd: 1, day: dayOf(NOW - DAY) },
  })
  await openSession($, 'hoy', 0, NOW, NOW)
  expect((await readTotals($, '/a', NOW)).weekUsd).toBe(2)
  expect(peek('sesion:vieja')).toBe(undefined)
  expect(peek('sesion:reciente')).toBeDefined()
})

test('un dato dañado cuenta como cero', async () => {
  const { $ } = memory({ [`dia:${dayOf(NOW)}`]: 'roto' })
  expect((await readTotals($, '/a', NOW)).todayUsd).toBe(0)
})

test('dos sesiones que escriben a la vez no se pisan', async () => {
  const { $ } = memory()
  await openSession($, 'a', 0, NOW, NOW)
  await openSession($, 'b', 0, NOW, NOW)
  await Promise.all([recordCost($, 'a', '/p', 1, NOW), recordCost($, 'b', '/p', 2, NOW), recordTokens($, '/p', 10, NOW)])
  expect(await readTotals($, '/p', NOW)).toEqual({ todayUsd: 3, todayTokens: 10, weekUsd: 3, projectUsd: 3 })
})
