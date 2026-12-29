import type { Lang } from './texts'

// La respuesta de ejemplo del selector de estilo. Usa todo lo que el mod dibuja.
const ES = `> **Respuesta:** El login ya no se cierra solo. Las 18 pruebas pasan.

## Qué cambió

El token ahora se renueva solo cuando faltan **2 minutos** para que venza.

| Cambio | Archivo | Estado |
|---|---|---|
| Renovación automática | \`session.ts\` | Listo |
| Duración configurable | \`config.ts\` | Listo |

## Lo que falta

> **Te toca:** Pásame esto para poder terminar
> - El documento con las **reglas de acceso** de tu equipo
> - Cuántos días debe durar una sesión`

const EN = `> **Answer:** Login no longer drops on its own. All 18 tests pass.

## What changed

The token now renews itself **2 minutes** before it expires.

| Change | File | Status |
|---|---|---|
| Automatic renewal | \`session.ts\` | Done |
| Configurable length | \`config.ts\` | Done |

## What is left

> **Your turn:** Send me this so I can finish
> - The document with your team's **access rules**
> - How many days a session should last`

export const sampleIn = (lang: Lang) => (lang === 'en' ? EN : ES)
