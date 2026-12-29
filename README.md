<p align="center">
  <img src="assets/portada.svg" alt="Watermelon: Claude Code, más fácil de leer" width="100%">
</p>

<p align="center">
  <img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-ff6fa8">
  <img alt="Claude Code 2.1.287 o posterior" src="https://img.shields.io/badge/Claude%20Code-2.1.287%2B-7fce8c">
  <img alt="Probado en Mac" src="https://img.shields.io/badge/probado%20en-Mac-5c5a57">
</p>

<p align="center">
  <a href="#instalar">Instalar</a> ·
  <a href="#qué-hace">Qué hace</a> ·
  <a href="#estilos">Estilos</a> ·
  <a href="#comandos">Comandos</a> ·
  <a href="#qué-debes-saber">Qué debes saber</a> ·
  <a href="#in-english">English</a>
</p>

Si usas Claude Code todo el día, conoces el problema: la respuesta que buscas está en algún lugar entre comandos, archivos leídos y párrafos pegados. A veces Claude te hizo una pregunta y ni la viste.

**Watermelon ordena esa pantalla.** Separa cada tema, resalta lo que tienes que decidir y pone a un lado lo que quieres vigilar: subagentes, límites y gasto. Todo dentro de tu terminal de siempre, con todos los comandos de Claude Code.

<p align="center">
  <img src="assets/conversacion.png" alt="Una conversación con Watermelon: la respuesta, dos temas en tarjetas, una decisión resaltada y el panel lateral" width="100%">
</p>

## Instalar

Dentro de Claude Code escribe:

```
/plugin install watermelon --marketplace AntonioCMP/watermelon
```

Después activa el formato por temas, para que Claude ordene sus respuestas:

```
/output-style watermelon:ordenado
```

Ese segundo paso vale para el proyecto en el que estás. Para tenerlo en todos, agrega esta línea a `~/.claude/settings.json`:

```json
"outputStyle": "watermelon:ordenado"
```

Sin ese paso Watermelon también funciona: reconoce los títulos, las tablas y las preguntas que Claude escribe por su cuenta.

## Qué hace

| | |
| --- | --- |
| **Temas separados** | Cada tema va en su propio bloque, numerado. Un clic en el panel te lleva a él y pliega los anteriores. |
| **Decisiones a la vista** | Cuando Claude necesita que elijas, la pregunta sale en un recuadro con una luz que recorre el borde. También te avisa en la barra de abajo. |
| **Tablas legibles** | Se ajustan al ancho de tu ventana y parten las celdas largas en varias líneas. |
| **Comandos resumidos** | "Revisó 3 archivos y corrió 2 comandos", en una línea. Un clic muestra el detalle. Los errores siempre se ven. |
| **Copiar con un clic** | Cada bloque de código, cada comando ejecutado, su resultado y la respuesta completa tienen su botón. Copia solo el texto, sin bordes. |
| **Subagentes en vivo** | Qué está haciendo cada uno, hace cuánto y con cuántos tokens. Un clic abre su conversación. |
| **Uso y gasto** | Contexto, límite de 5 horas, límite semanal, y gasto estimado por sesión, día, 7 días y proyecto. |

<p align="center">
  <img src="assets/copiar.png" alt="Botones para copiar un comando ejecutado, un bloque de código y la respuesta completa" width="80%">
</p>

## Estilos

Escribe `/watermelon` para elegir. La muestra cambia mientras pruebas y tu elección queda guardada.

<p align="center">
  <img src="assets/selector-sandia.png" alt="Selector con el estilo Tarjetas y los colores Sandía" width="66%">
</p>

<table>
  <tr>
    <td width="50%"><img src="assets/selector-oceano.png" alt="Estilo Editorial con los colores Océano"></td>
    <td width="50%"><img src="assets/selector-grafito.png" alt="Estilo Línea de tiempo con los colores Grafito"></td>
  </tr>
  <tr>
    <td align="center">Editorial + Océano</td>
    <td align="center">Línea de tiempo + Grafito</td>
  </tr>
</table>

Son tres estilos, tres paletas y tres formas de resaltar decisiones. Puedes combinarlos como quieras.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `/watermelon` | Abre el selector de estilo |
| `/watermelon panel` | Abre el panel lateral |
| `/watermelon estilo tarjetas` | También `editorial` o `linea` |
| `/watermelon color sandia` | También `oceano` o `grafito` |
| `/watermelon resaltar brillo` | También `fondo` o `etiqueta` |
| `/watermelon apagar` | Vuelve al aspecto normal. `encender` lo activa otra vez |
| `/watermelon ayuda` | Muestra esta lista |

## Qué debes saber

- **Privacidad:** Watermelon no envía nada a internet. Tus preferencias y tu gasto se guardan solo en tu computadora.
- **El gasto es una estimación.** Usa la misma cifra que `/cost`. Si pagas una suscripción, no es un cobro real.
- **Los totales por día, semana y proyecto** cuentan desde que lo instalas y solo en esa computadora. Los límites de 5 horas y de la semana sí son los de tu cuenta.
- **El panel se abre solo** en ventanas de unas 144 columnas o más. En las más angostas usa `/watermelon panel`.
- **Los clics, incluidos los de copiar, y la luz en movimiento** necesitan la pantalla completa de Claude Code. Si no la tienes activa, escribe `/tui fullscreen`.
- **Los colores** están pensados para terminales de fondo oscuro.
- **La fuente** la decide tu aplicación de terminal.
- **Consumo de tokens:** el panel, los estilos y los botones no usan tokens, porque todo se dibuja en tu computadora. Solo el formato por temas consume: unos 240 tokens de instrucciones por conversación, y a veces Claude piensa un poco más en respuestas largas. Si prefieres gasto cero, no lo actives: Watermelon reconoce por su cuenta muchos títulos y preguntas.
- **Windows y Linux:** debería funcionar igual, pero hasta ahora solo está probado en Mac. En WSL no funciona. Si lo pruebas, [cuéntame cómo te fue](https://github.com/AntonioCMP/watermelon/issues).

## Actualizar

En tu terminal, fuera de Claude Code:

```
claude plugin marketplace update watermelon
claude plugin update watermelon@watermelon
```

Después abre una sesión nueva.

## Colaborar

Las ideas, los reportes y los cambios son bienvenidos. Para trabajar sobre una copia local:

```
git clone https://github.com/AntonioCMP/watermelon
claude --plugin-dir watermelon/mod
```

Antes de enviar un cambio:

```
claude plugin validate mod
claude plugin test mod
```

El código está en `mod/hooks`, el formato que sigue Claude en `mod/output-styles` y las pruebas en `mod/tests`.

## In English

**Watermelon makes Claude Code easier to read, right inside your terminal.** It splits replies into numbered topics, highlights the decisions waiting on you, folds commands into one line, puts a copy button on every command and code block, and adds a side panel with live subagents, usage limits and estimated spend.

```
/plugin install watermelon --marketplace AntonioCMP/watermelon
/output-style watermelon:ordenado
```

Type `/watermelon` to pick a style. Claude still answers in your language; Watermelon's own labels are in Spanish for now, and a translation is a welcome contribution.

## Licencia

Creado por [AntonioCMP](https://github.com/AntonioCMP). © 2026 AntonioCMP, bajo licencia [MIT](LICENSE): puedes usarlo, cambiarlo y compartirlo, siempre que conserves el aviso de autoría.

Proyecto independiente, sin relación oficial con Anthropic. Claude y Claude Code son marcas de Anthropic.
