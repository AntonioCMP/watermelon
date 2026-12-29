import type { Config, PaletteName } from '../types'

export const DEFAULTS: Config = {
  style: 'tarjetas',
  palette: 'sandia',
  highlight: 'brillo',
  isPanelAuto: true,
  isOn: true,
}

export type Palette = {
  topic: string
  decision: string
  /** La luz que recorre el borde de una decisión. */
  decisionLight: string
  decisionBg: string
  decisionInk: string
  code: string
  bar: string
  ok: string
  error: string
  line: string
}

const COMMON = {
  decisionInk: '#f4f1ed',
  ok: '#7fce8c',
  error: '#ff7a55',
  line: '#5c5a57',
}

export const PALETTES: Record<PaletteName, Palette> = {
  sandia: { ...COMMON, topic: '#7fce8c', decision: '#ff6fa8', decisionLight: '#ffb3d0', decisionBg: '#42202f', code: '#ffc2d6', bar: '#7fce8c' },
  oceano: { ...COMMON, topic: '#6cb6ff', decision: '#ffc56b', decisionLight: '#ffe2b0', decisionBg: '#3d3220', code: '#8fd6cf', bar: '#6cb6ff' },
  grafito: { ...COMMON, topic: '#e8e5e0', decision: '#f2b25c', decisionLight: '#f9d9a8', decisionBg: '#3a2f1f', code: '#c9c6c1', bar: '#bdbab5' },
}

export const STYLE_NAMES = ['tarjetas', 'editorial', 'linea'] as const
export const PALETTE_NAMES = ['sandia', 'oceano', 'grafito'] as const
export const HIGHLIGHT_NAMES = ['brillo', 'fondo', 'etiqueta'] as const
