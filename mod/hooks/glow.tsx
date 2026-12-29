// El brillo: una luz que recorre los bordes de una decisión mientras espera.
// Corre en el hilo que dibuja, así que no vuelve a llamar al mod en cada cuadro.
import type { ClientModule, RenderElement } from 'claude-code'

export type GlowLine = { bullet: string; parts: { text: string; isBold: boolean; isCode: boolean }[] }

export type GlowProps = {
  label: string
  title: string
  lines: GlowLine[]
  width: number
  color: string
  light: string
  core: string
  code: string
  /** Solo la línea del título, para ponerla encima del diálogo de preguntas. */
  isBar: boolean
}

const STEP_MS = 90
const REST = 26

const Glow: ClientModule<GlowProps, { at: number }> = (props, surface) => {
  const { Box, Text } = surface.elements
  if (surface.state === undefined) {
    let at = -6
    surface.setState({ at })
    if (!surface.isMotionReduced) {
      surface.every(STEP_MS, () => {
        if (!surface.isWindowFocused) return
        at = at > props.width + REST ? -6 : at + 2
        surface.setState({ at })
      })
    }
  }
  const at = surface.isMotionReduced ? -99 : (surface.state?.at ?? -99)

  const run = (text: string, from: number, isBold = false): RenderElement => {
    const chars = [...text]
    const slice = (a: number, b: number) => chars.slice(Math.max(0, a - from), Math.max(0, b - from)).join('')
    return (
      <Text color={props.color} bold={isBold} wrap="clip">
        {slice(from, at - 3)}
        <Text color={props.light}>{slice(Math.max(from, at - 3), at - 1)}</Text>
        <Text color={props.core}>{slice(Math.max(from, at - 1), at + 2)}</Text>
        <Text color={props.light}>{slice(Math.max(from, at + 2), at + 4)}</Text>
        {slice(Math.max(from, at + 4), from + chars.length)}
      </Text>
    )
  }

  if (props.isBar) return run(`◆ ${props.label} ${'─'.repeat(Math.max(0, props.width - props.label.length - 3))}`, 0, true)

  return (
    <Box flexDirection="column" width={props.width}>
      <Box flexDirection="column-reverse">
        <Box flexDirection="column" borderStyle="round" borderColor={props.color} paddingX={1} marginTop={-1} width={props.width}>
          {props.title !== '' && <Text bold>{props.title}</Text>}
          {props.title !== '' && props.lines.length > 0 && <Text> </Text>}
          {props.lines.map(line => (
            <Box flexDirection="row">
              {line.bullet !== '' && (
                <Box width={2} flexShrink={0}>
                  <Text color={props.color}>{line.bullet}</Text>
                </Box>
              )}
              <Text>
                {line.parts.map(part => (
                  <Text bold={part.isBold} color={part.isCode ? props.code : undefined}>
                    {part.text}
                  </Text>
                ))}
              </Text>
            </Box>
          ))}
        </Box>
        <Box flexDirection="row" height={1}>
          {run('╭─ ', 0)}
          {run(props.label, 3, true)}
          {run(` ${'─'.repeat(Math.max(0, props.width - props.label.length - 5))}╮`, 3 + props.label.length)}
        </Box>
      </Box>
      <Box height={1} marginTop={-1}>
        {run(`╰${'─'.repeat(Math.max(0, props.width - 2))}╯`, 0)}
      </Box>
    </Box>
  )
}

export default Glow
