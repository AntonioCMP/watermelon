export type StyleName = 'tarjetas' | 'editorial' | 'linea'
export type PaletteName = 'sandia' | 'oceano' | 'grafito'
export type HighlightName = 'brillo' | 'fondo' | 'etiqueta'

export type BackgroundName = 'auto' | 'oscuro' | 'claro'
export type LanguageName = 'auto' | 'es' | 'en'

export type Config = {
  style: StyleName
  palette: PaletteName
  highlight: HighlightName
  background: BackgroundName
  language: LanguageName
  isPanelAuto: boolean
  isOn: boolean
}

/** Lo que `auto` resultó ser en esta computadora. */
export type Setting = { isLight: boolean; lang: 'es' | 'en' }

/** Un tema de la conversación: un título `##` de una respuesta. `row` es el mensaje que lo contiene. */
export type Topic = { key: string; row: string; title: string; hasDecision: boolean }

/** El tema elegido en el panel: los anteriores de su mensaje se dibujan plegados. */
export type Focus = { row: string; key: string }

/** Lo que espera respuesta: `key` es la del bloque que lo contiene. */
export type Pending = { key: string; title: string; isOpen?: boolean }

export type AgentView = {
  id: string
  title: string
  type: string
  phase: 'activo' | 'espera' | 'listo' | 'fallo'
  steps: string[]
  startTime: number
  endTime?: number
  tokens: number
  usd?: number
}

export type RateLimit = { kind: string; percent: number; resetsAt?: string }

export type Usage = {
  percent?: number
  tokens?: number
  window: number
  limits: RateLimit[]
  usd?: number
}

/** Dólares estimados y tokens nuevos que el mod ha ido anotando. */
export type Totals = {
  todayUsd: number
  todayTokens: number
  weekUsd: number
  projectUsd: number
}

declare module 'claude-code' {
  interface PluginState {
    watermelon: {
      config: Shaped<Config>
      setting: Setting
      topics: Shaped<Topic[]>
      pending: Pending | null
      focus: Focus | null
      now: string | null
      agents: Shaped<AgentView[]>
      clock: number
      usage: Shaped<Usage | null>
      totals: Shaped<Totals | null>
      isOpen: StateFamily<boolean>
      /** Qué botón de esa fila acaba de copiar, mientras dura el aviso. */
      copied: StateFamily<string>
    }
  }
}
