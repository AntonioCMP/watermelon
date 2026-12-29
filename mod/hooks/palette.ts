import type { Config, PaletteName } from '../types'

export const DEFAULTS: Config = {
  style: 'tarjetas',
  palette: 'sandia',
  highlight: 'brillo',
  background: 'auto',
  language: 'auto',
  isPanelAuto: true,
  isOn: true,
}

export type Palette = {
  topic: string
  decision: string
  /** La luz que recorre el borde de una decisión, y su centro. */
  decisionLight: string
  decisionCore: string
  decisionBg: string
  decisionInk: string
  code: string
  bar: string
  ok: string
  warn: string
  error: string
  line: string
}

const DARK = { decisionCore: '#ffffff', decisionInk: '#f4f1ed', ok: '#7fce8c', warn: '#ffc56b', error: '#ff7a55', line: '#5c5a57' }
// Sobre blanco la luz se perdería: ahí la que corre es una sombra.
const LIGHT = { decisionInk: '#2b2024', ok: '#1f7a3d', warn: '#8f5600', error: '#b93a0c', line: '#a8a49e' }

const ON_DARK: Record<PaletteName, Palette> = {
  sandia: { ...DARK, topic: '#7fce8c', decision: '#ff6fa8', decisionLight: '#ffb3d0', decisionBg: '#42202f', code: '#ffc2d6', bar: '#7fce8c' },
  oceano: { ...DARK, topic: '#6cb6ff', decision: '#ffc56b', decisionLight: '#ffe2b0', decisionBg: '#3d3220', code: '#8fd6cf', bar: '#6cb6ff' },
  grafito: { ...DARK, topic: '#e8e5e0', decision: '#f2b25c', decisionLight: '#f9d9a8', decisionBg: '#3a2f1f', code: '#c9c6c1', bar: '#bdbab5' },
}

const ON_LIGHT: Record<PaletteName, Palette> = {
  sandia: { ...LIGHT, topic: '#1f7a3d', decision: '#c2185b', decisionLight: '#85103f', decisionCore: '#3d0519', decisionBg: '#fde7ef', code: '#9c2c5e', bar: '#2e8b4f' },
  oceano: { ...LIGHT, topic: '#0b63b5', decision: '#8f5600', decisionLight: '#633b00', decisionCore: '#2e1b00', decisionBg: '#fdf0d8', code: '#0f6b63', bar: '#0b63b5' },
  grafito: { ...LIGHT, topic: '#2b2a28', decision: '#8a5200', decisionLight: '#5f3900', decisionCore: '#2e1b00', decisionBg: '#f7ecdc', code: '#5a5652', bar: '#6b6762' },
}

export const paletteOf = (name: PaletteName, isLight: boolean): Palette => (isLight ? ON_LIGHT : ON_DARK)[name]

export const STYLE_NAMES = ['tarjetas', 'editorial', 'linea'] as const
export const PALETTE_NAMES = ['sandia', 'oceano', 'grafito'] as const
export const HIGHLIGHT_NAMES = ['brillo', 'fondo', 'etiqueta'] as const
export const BACKGROUND_NAMES = ['auto', 'oscuro', 'claro'] as const
export const LANGUAGE_NAMES = ['auto', 'es', 'en'] as const
