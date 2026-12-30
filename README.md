<p align="center">
  <img src="assets/portada.svg" alt="Watermelon: Claude Code, más fácil de leer" width="100%">
</p>

<p align="center">
  <img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-ff6fa8">
  <img alt="Claude Code 2.1.287 o posterior" src="https://img.shields.io/badge/Claude%20Code-2.1.287%2B-7fce8c">
  <img alt="Probado en Mac y Windows" src="https://img.shields.io/badge/probado%20en-Mac%20y%20Windows-5c5a57">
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

Después instala el complemento que hace que Claude ordene sus respuestas por temas, en todos tus proyectos:

```
/plugin install watermelon-temas@watermelon
```

Abre una sesión nueva y listo. Los pasos son los mismos en Mac, Windows y Linux.

El complemento es opcional. Mientras lo tengas instalado, reemplaza cualquier otro estilo de respuesta que uses. Si prefieres el formato en un solo proyecto, no lo instales y escribe ahí `/output-style watermelon:ordenado`. Sin ninguno de los dos Watermelon también funciona: reconoce los títulos, las tablas y las preguntas que Claude escribe por su cuenta.

## Qué hace

| | |
| --- | --- |
| **Temas separados** | Cada tema va en su propio bloque, numerado. Un clic en el panel te lleva a él y pliega los anteriores. |
| **Lo que te toca a ti** | Lo que solo tú puedes dar, como un documento, un dato o una respuesta abierta, sale en un recuadro con una luz que recorre el borde. También te avisa en la barra de abajo. |
| **Opciones con flechas** | Cuando Claude te da opciones para elegir, las muestra en el menú de Claude Code: te mueves con las flechas y confirmas con Enter. |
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

Son tres estilos, tres paletas y tres formas de resaltar lo que te toca. Puedes combinarlos como quieras.

Los colores se adaptan al fondo claro u oscuro según el tema de Claude Code, y las etiquetas salen en español o en inglés según cómo escribas. Las dos cosas se pueden fijar a mano en el mismo selector.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `/watermelon` | Abre el selector de estilo |
| `/watermelon panel` | Abre el panel lateral |
| `/watermelon estilo tarjetas` | También `editorial` o `linea` |
| `/watermelon color sandia` | También `oceano` o `grafito` |
| `/watermelon resaltar brillo` | También `fondo` o `etiqueta` |
| `/watermelon fondo auto` | También `oscuro` o `claro` |
| `/watermelon idioma auto` | También `es` o `en` |
| `/watermelon apagar` | Vuelve al aspecto normal. `encender` lo activa otra vez |
| `/watermelon ayuda` | Muestra esta lista |

## Qué debes saber

- **Privacidad:** Watermelon no envía nada a internet. Tus preferencias y tu gasto se guardan solo en tu computadora.
- **El gasto es una estimación.** Usa la misma cifra que `/cost`. Si pagas una suscripción, no es un cobro real.
- **Los totales por día, semana y proyecto** cuentan desde que lo instalas y solo en esa computadora. Los límites de 5 horas y de la semana sí son los de tu cuenta.
- **El panel se abre solo** en ventanas de unas 144 columnas o más. En las más angostas usa `/watermelon panel`.
- **Los clics, incluidos los de copiar, y la luz en movimiento** necesitan la pantalla completa de Claude Code. Sin ella no se muestran los botones de copiar. Para activarla, escribe `/tui fullscreen`.
- **En el panel y el selector, haz clic sin mover el ratón.** Si se mueve mientras presionas, Claude Code lo toma como una selección de texto. Los botones de copiar y de abrir comandos sí lo toleran.
- **Fondo claro u oscuro:** en automático sigue el tema que elegiste con `/theme`. Si tu tema es `auto` y los colores no se leen bien, elige el fondo con `/watermelon fondo claro`.
- **La fuente** la decide tu aplicación de terminal.
- **Consumo de tokens:** el panel, los estilos y los botones no usan tokens, porque todo se dibuja en tu computadora. Solo el formato por temas consume: unos 290 tokens de instrucciones por conversación, y a veces Claude piensa un poco más en respuestas largas. Si prefieres gasto cero, no instales `watermelon-temas`: Watermelon reconoce por su cuenta muchos títulos y preguntas.
- **Sistemas:** está probado en Mac y Windows. En Linux debería funcionar igual, pero nadie lo ha probado todavía. En WSL no funciona. Si lo pruebas, [cuéntame cómo te fue](https://github.com/AntonioCMP/watermelon/issues).

## Actualizar

En tu terminal, fuera de Claude Code:

```
claude plugin marketplace update watermelon
claude plugin update watermelon@watermelon
claude plugin update watermelon-temas@watermelon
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
claude plugin validate temas
claude plugin test mod
```

El código está en `mod/hooks`, las pruebas en `mod/tests` y el formato que sigue Claude en `mod/output-styles`. `temas/` trae ese mismo formato para todos los proyectos: si cambias uno, cambia el otro.

## In English

**Watermelon makes Claude Code easier to read, right inside your terminal.** It splits replies into numbered topics, highlights what only you can answer, lets you pick from options with the arrow keys, folds commands into one line, puts a copy button on every command and code block, and adds a side panel with live subagents, usage limits and estimated spend.

```
/plugin install watermelon --marketplace AntonioCMP/watermelon
```

Then add the optional companion, which has Claude organize its replies by topic in all your projects:

```
/plugin install watermelon-temas@watermelon
```

Open a new session and type `/watermelon` to pick a style. Labels follow the language you write in, English or Spanish, and colors follow your light or dark theme. Set either one by hand with `/watermelon language en` or `/watermelon background light`; `/watermelon help` lists every command.

<p align="center">
  <img src="assets/selector-claro.png" alt="The style picker in English on a light terminal" width="66%">
</p>

## Licencia

Creado por [AntonioCMP](https://github.com/AntonioCMP). © 2026 AntonioCMP, bajo licencia [MIT](LICENSE): puedes usarlo, cambiarlo y compartirlo, siempre que conserves el aviso de autoría.

Proyecto independiente, sin relación oficial con Anthropic. Claude y Claude Code son marcas de Anthropic.
