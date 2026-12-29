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

> **Decisión:** ¿Cuánto debe durar la sesión?
> - **A. 7 días** (recomendada): cómoda y segura
> - **B. 30 días**: menos ingresos, más riesgo si roban el equipo`

const EN = `> **Answer:** Login no longer drops on its own. All 18 tests pass.

## What changed

The token now renews itself **2 minutes** before it expires.

| Change | File | Status |
|---|---|---|
| Automatic renewal | \`session.ts\` | Done |
| Configurable length | \`config.ts\` | Done |

## What is left

> **Decision:** How long should a session last?
> - **A. 7 days** (recommended): convenient and safe
> - **B. 30 days**: fewer logins, more risk if a laptop is stolen`

export const sampleIn = (lang: Lang) => (lang === 'en' ? EN : ES)
