// Un `$.store` en memoria que además se puede leer desde la prueba.
type Held = { value: unknown; version: number }

export function memory(start: Record<string, unknown> = {}) {
  const held = new Map<string, Held>(Object.entries(start).map(([key, value]) => [key, { value, version: 1 }]))
  const get = (key: string) => held.get(key) ?? { value: undefined, version: 0 }
  const set = (key: string, value: unknown, ifVersion?: number) => {
    const { version } = get(key)
    if (ifVersion !== undefined && ifVersion !== version) return { isSet: false, version }
    held.set(key, { value, version: version + 1 })
    return { isSet: true, version: version + 1 }
  }
  return {
    peek: (key: string) => get(key).value,
    /** Lo que `spending.ts` recibe como `$`. */
    $: {
      store: {
        get: async (key: string, options?: { isVersioned?: boolean }) => (options?.isVersioned ? get(key) : get(key).value),
        set: async (key: string, value: unknown, options?: { ifVersion?: number }) => set(key, value, options?.ifVersion),
        delete: async (key: string) => void held.delete(key),
        keys: async () => [...held.keys()],
      },
    } as any,
    /** Lo mismo, como respuesta del motor a las llamadas del mod. */
    answer(on: any) {
      on('store.get', (_: unknown, e: any) => (e.isVersioned ? get(e.key) : { value: get(e.key).value }))
      on('store.set', (_: unknown, e: any) => ({ value: set(e.key, e.value, e.ifVersion) }))
      on('store.delete', (_: unknown, e: any) => (held.delete(e.key), { value: undefined }))
      on('store.keys', () => ({ value: [...held.keys()] }))
    },
  }
}
