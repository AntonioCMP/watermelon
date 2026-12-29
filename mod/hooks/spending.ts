// Anota lo que va gastando cada sesión, con la misma cifra estimada de /cost.
// Claude Code no guarda un total por día ni por proyecto, así que la cuenta
// empieza el día en que se instala el mod y es la de esta computadora.
import type { EngineInterface } from 'claude-code'

import type { Totals } from '../types'

type Store = Pick<EngineInterface, 'store'>
type Bucket = { usd: number; tokens: number }
type Mark = { usd: number; day: string }

const EMPTY: Bucket = { usd: 0, tokens: 0 }
const DAY_MS = 86_400_000
const KEEP_DAYS = 45

export function dayOf(ms: number): string {
  const date = new Date(ms)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const isBucket = (value: unknown): value is Bucket =>
  typeof value === 'object' && value !== null && typeof (value as Bucket).usd === 'number' && typeof (value as Bucket).tokens === 'number'

async function bucket($: Store, key: string): Promise<Bucket> {
  const value = await $.store.get(key)
  return isBucket(value) ? value : EMPTY
}

/** Suma sin pisar lo que otra sesión abierta escriba a la vez. */
async function add($: Store, key: string, usd: number, tokens: number): Promise<void> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const held = await $.store.get(key, { isVersioned: true })
    const now = isBucket(held.value) ? held.value : EMPTY
    const next = { usd: now.usd + usd, tokens: now.tokens + tokens }
    const { isSet } = await $.store.set(key, next, { ifVersion: held.version })
    if (isSet) return
  }
}

async function addBoth($: Store, root: string, day: string, usd: number, tokens: number): Promise<void> {
  if (usd <= 0 && tokens <= 0) return
  await add($, `dia:${day}`, usd, tokens)
  await add($, `proyecto:${root}`, usd, tokens)
}

/** El punto de partida: lo que una sesión retomada ya había gastado otro día no cuenta hoy. */
export async function openSession($: Store, id: string, usd: number, startedAt: number, now: number): Promise<void> {
  const day = dayOf(now)
  if ((await $.store.get(`sesion:${id}`)) === undefined) {
    const mark: Mark = { usd: dayOf(startedAt) === day ? 0 : usd, day }
    await $.store.set(`sesion:${id}`, mark)
  }
  const oldest = dayOf(now - KEEP_DAYS * DAY_MS)
  for (const key of await $.store.keys()) {
    if (!key.startsWith('sesion:') || key === `sesion:${id}`) continue
    const mark = (await $.store.get(key)) as Mark | undefined
    if (mark === undefined || mark.day < oldest) await $.store.delete(key)
  }
}

export async function recordCost($: Store, id: string, root: string, usd: number, now: number): Promise<void> {
  const mark = (await $.store.get(`sesion:${id}`)) as Mark | undefined
  const last = mark?.usd ?? 0
  if (usd === last) return
  await $.store.set(`sesion:${id}`, { usd, day: dayOf(now) } satisfies Mark)
  // Un total menor que el anterior es una cuenta que volvió a empezar (/clear).
  await addBoth($, root, dayOf(now), usd < last ? usd : usd - last, 0)
}

export async function recordTokens($: Store, root: string, tokens: number, now: number): Promise<void> {
  await addBoth($, root, dayOf(now), 0, tokens)
}

export async function readTotals($: Store, root: string, now: number): Promise<Totals> {
  const days = await Promise.all(Array.from({ length: 7 }, (_, n) => bucket($, `dia:${dayOf(now - n * DAY_MS)}`)))
  const project = await bucket($, `proyecto:${root}`)
  return {
    todayUsd: days[0]!.usd,
    todayTokens: days[0]!.tokens,
    weekUsd: days.reduce((sum, one) => sum + one.usd, 0),
    projectUsd: project.usd,
  }
}
