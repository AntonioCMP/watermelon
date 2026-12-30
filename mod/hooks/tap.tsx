// Un texto que se pulsa. Actúa al presionar y retiene el ratón hasta que se
// suelta: con un `Button`, mover el ratón una sola columna durante el clic
// empieza una selección de texto y el clic se pierde.
import type { ClientModule } from 'claude-code'

export type TapPart = { text: string; color?: string; isDim?: boolean }

/** Qué hacer al pulsar: lo recibe `ui.message` en `register.tsx`. */
export type TapAction = { do: 'copy' | 'open' | 'focus'; row: string; key: string }

export type TapProps = { parts: TapPart[]; action: TapAction }

const Tap: ClientModule<TapProps, { isOver: boolean }> = (props, surface) => {
  const { Text } = surface.elements
  surface.onPointer(e => {
    if (e.type === 'down' && e.button === 'left') surface.post(props.action)
    if (e.type === 'enter' || e.type === 'leave') surface.setState({ isOver: e.type === 'enter' })
  })
  return (
    <Text inverse={surface.state?.isOver === true} wrap="truncate-end">
      {props.parts.map(one => (
        <Text color={one.color} dimColor={one.isDim}>
          {one.text}
        </Text>
      ))}
    </Text>
  )
}

export default Tap
