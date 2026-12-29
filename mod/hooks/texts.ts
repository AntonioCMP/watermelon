// Todo lo que el mod escribe en pantalla, en los dos idiomas.
export type Lang = 'es' | 'en'

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`

const es = {
  verbs: {
    Read: ['Leyendo', 'Leyó'],
    Edit: ['Editando', 'Editó'],
    Write: ['Escribiendo', 'Escribió'],
    NotebookEdit: ['Editando', 'Editó'],
    Bash: ['Corriendo', 'Corrió'],
    PowerShell: ['Corriendo', 'Corrió'],
    Grep: ['Buscando', 'Buscó'],
    Glob: ['Buscando', 'Buscó'],
    WebFetch: ['Abriendo', 'Abrió'],
    WebSearch: ['Buscando en la web', 'Buscó en la web'],
    Agent: ['Lanzando subagente', 'Lanzó subagente'],
    Skill: ['Usando la skill', 'Usó la skill'],
    AskUserQuestion: ['Esperando tu respuesta', 'Te preguntó'],
  } as Record<string, [string, string]>,
  using: ['Usando', 'Usó'] as [string, string],
  files: (n: number) => `revisó ${many(n, 'archivo', 'archivos')}`,
  searches: (n: number) => `buscó ${many(n, 'vez', 'veces')}`,
  commands: (n: number) => `corrió ${many(n, 'comando', 'comandos')}`,
  pages: (n: number) => `consultó ${many(n, 'página', 'páginas')}`,
  others: (n: number) => `usó ${many(n, 'herramienta', 'herramientas')}`,
  and: 'y',
  took: (time: string) => `en ${time}`,
  interrupted: 'interrumpido',
  resultLines: (n: number) => `${many(n, 'línea', 'líneas')} de resultado`,

  answer: 'Respuesta',
  yourDecision: 'Tu decisión',
  yourTurn: 'Te toca a ti',
  copy: 'Copiar',
  copyCommand: 'Copiar comando',
  copyResult: 'Copiar resultado',
  copyReply: 'Copiar respuesta',
  copied: 'Copiado',
  copyFailed: 'No se pudo copiar. Prueba con /copy.',

  topics: 'Temas',
  noTopics: 'Aparecen cuando una respuesta toca varios.',
  earlier: (n: number) => `${n} anteriores`,
  waiting: 'Una decisión te espera',
  waitingOpen: 'Claude necesita algo de ti',
  now: 'Ahora',
  thinking: 'Pensando',
  waitingYou: 'Esperando tu respuesta',
  waitingAgents: (n: number) => (n === 1 ? 'Esperando a un subagente' : `Esperando a ${n} subagentes`),
  idle: 'En pausa',
  agents: 'Subagentes',
  agentCount: (n: number) => many(n, 'subagente', 'subagentes'),
  phases: { activo: 'trabajando', espera: 'en espera', listo: 'terminó', fallo: 'se detuvo' },
  backToMain: '‹ Volver al chat principal',
  usage: 'Uso',
  noUsage: 'Aparece con la primera respuesta.',
  context: 'Contexto',
  contextOf: (used: string, all: string) => `${used} de ${all} tokens`,
  limits: { five_hour: '5 horas', seven_day: 'Semana', spend_limit: 'Límite de gasto' } as Record<string, string>,
  days: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  resetToday: (time: string) => `se renueva hoy a las ${time}`,
  resetTomorrow: (time: string) => `se renueva mañana a las ${time}`,
  resetOn: (day: string, time: string) => `se renueva el ${day} a las ${time}`,
  spend: 'Gasto estimado',
  session: 'Sesión',
  thisSession: 'Esta sesión',
  today: 'Hoy',
  week: 'Últimos 7 días',
  project: 'Este proyecto',
  tokensToday: 'Tokens de hoy',
  changeStyle: 'Cambiar estilo',
  topicGone: 'No se pudo ir a ese tema. Sube en el chat para verlo.',
  agentGone: 'Ese subagente ya no se puede abrir.',

  groups: { style: 'Estilo', palette: 'Colores', background: 'Fondo', highlight: 'Preguntas', panel: 'Panel', language: 'Idioma' },
  style: { tarjetas: 'Tarjetas', editorial: 'Editorial', linea: 'Línea de tiempo' },
  palette: { sandia: 'Sandía', oceano: 'Océano', grafito: 'Grafito' },
  background: { auto: 'Automático', oscuro: 'Oscuro', claro: 'Claro' },
  highlight: { brillo: 'Brillo', fondo: 'Fondo', etiqueta: 'Etiqueta' },
  panel: { yes: 'Se abre solo', no: 'Solo cuando lo pido' },
  language: { auto: 'Automático', es: 'Español', en: 'English' },
  settingsKeys: 'Tab o flechas para moverte, Enter para elegir, Esc para cerrar. Se guarda solo.',
  settingsFormat: 'Para que Claude responda por temas en todos tus proyectos: /plugin install watermelon-temas@watermelon',
  settingsTitle: 'Estilo',

  commandAbout: 'Elegir el estilo de lectura o abrir el panel de temas, subagentes y uso',
  commandHint: '[panel | estilo | color | fondo | resaltar | idioma | apagar | encender | ayuda]',
  opened: 'Selector de estilo abierto. `/watermelon ayuda` muestra los demás comandos.',
  panelOpened: 'Panel abierto.',
  chose: (group: string, name: string) => `${group}: ${name}.`,
  off: 'Watermelon apagado. `/watermelon encender` lo vuelve a activar.',
  on: 'Watermelon encendido.',
  help: [
    '**Watermelon**',
    '',
    '- `/watermelon`: abrir el selector, con todas las opciones',
    '- `/watermelon panel`: abrir el panel de temas, subagentes y uso',
    '- `/watermelon estilo tarjetas|editorial|linea`',
    '- `/watermelon color sandia|oceano|grafito`',
    '- `/watermelon fondo auto|oscuro|claro`',
    '- `/watermelon resaltar brillo|fondo|etiqueta`',
    '- `/watermelon idioma auto|es|en`',
    '- `/output-style watermelon:ordenado`: que Claude responda por temas en este proyecto',
    '- `/plugin install watermelon-temas@watermelon`: lo mismo en todos tus proyectos',
    '- `/watermelon apagar` y `/watermelon encender`',
  ].join('\n'),
}

const en: typeof es = {
  verbs: {
    Read: ['Reading', 'Read'],
    Edit: ['Editing', 'Edited'],
    Write: ['Writing', 'Wrote'],
    NotebookEdit: ['Editing', 'Edited'],
    Bash: ['Running', 'Ran'],
    PowerShell: ['Running', 'Ran'],
    Grep: ['Searching', 'Searched'],
    Glob: ['Searching', 'Searched'],
    WebFetch: ['Opening', 'Opened'],
    WebSearch: ['Searching the web for', 'Searched the web for'],
    Agent: ['Starting subagent', 'Started subagent'],
    Skill: ['Using skill', 'Used skill'],
    AskUserQuestion: ['Waiting for your answer', 'Asked you'],
  },
  using: ['Using', 'Used'],
  files: n => `read ${many(n, 'file', 'files')}`,
  searches: n => `searched ${many(n, 'time', 'times')}`,
  commands: n => `ran ${many(n, 'command', 'commands')}`,
  pages: n => `opened ${many(n, 'page', 'pages')}`,
  others: n => `used ${many(n, 'tool', 'tools')}`,
  and: 'and',
  took: time => `in ${time}`,
  interrupted: 'interrupted',
  resultLines: n => `${many(n, 'line', 'lines')} of output`,

  answer: 'Answer',
  yourDecision: 'Your decision',
  yourTurn: 'Your turn',
  copy: 'Copy',
  copyCommand: 'Copy command',
  copyResult: 'Copy output',
  copyReply: 'Copy reply',
  copied: 'Copied',
  copyFailed: 'Could not copy. Try /copy.',

  topics: 'Topics',
  noTopics: 'They show up when a reply covers several.',
  earlier: n => `${n} earlier`,
  waiting: 'A decision is waiting for you',
  waitingOpen: 'Claude needs something from you',
  now: 'Now',
  thinking: 'Thinking',
  waitingYou: 'Waiting for your answer',
  waitingAgents: n => (n === 1 ? 'Waiting for a subagent' : `Waiting for ${n} subagents`),
  idle: 'Idle',
  agents: 'Subagents',
  agentCount: n => many(n, 'subagent', 'subagents'),
  phases: { activo: 'working', espera: 'waiting', listo: 'done', fallo: 'stopped' },
  backToMain: '‹ Back to the main chat',
  usage: 'Usage',
  noUsage: 'Shows up with the first reply.',
  context: 'Context',
  contextOf: (used, all) => `${used} of ${all} tokens`,
  limits: { five_hour: '5 hours', seven_day: 'Week', spend_limit: 'Spend limit' },
  days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  resetToday: time => `resets today at ${time}`,
  resetTomorrow: time => `resets tomorrow at ${time}`,
  resetOn: (day, time) => `resets ${day} at ${time}`,
  spend: 'Estimated spend',
  session: 'Session',
  thisSession: 'This session',
  today: 'Today',
  week: 'Last 7 days',
  project: 'This project',
  tokensToday: 'Tokens today',
  changeStyle: 'Change style',
  topicGone: 'Could not jump to that topic. Scroll up in the chat to see it.',
  agentGone: 'That subagent can no longer be opened.',

  groups: { style: 'Style', palette: 'Colors', background: 'Background', highlight: 'Questions', panel: 'Panel', language: 'Language' },
  style: { tarjetas: 'Cards', editorial: 'Editorial', linea: 'Timeline' },
  palette: { sandia: 'Watermelon', oceano: 'Ocean', grafito: 'Graphite' },
  background: { auto: 'Automatic', oscuro: 'Dark', claro: 'Light' },
  highlight: { brillo: 'Glow', fondo: 'Fill', etiqueta: 'Label' },
  panel: { yes: 'Opens by itself', no: 'Only when I ask' },
  language: { auto: 'Automatic', es: 'Español', en: 'English' },
  settingsKeys: 'Tab or arrows to move, Enter to choose, Esc to close. Saved as you go.',
  settingsFormat: 'To have Claude reply by topic in all your projects: /plugin install watermelon-temas@watermelon',
  settingsTitle: 'Style',

  commandAbout: 'Choose the reading style, or open the panel with topics, subagents and usage',
  commandHint: '[panel | style | color | background | highlight | language | off | on | help]',
  opened: 'Style picker open. `/watermelon help` lists the other commands.',
  panelOpened: 'Panel open.',
  chose: (group, name) => `${group}: ${name}.`,
  off: 'Watermelon is off. `/watermelon on` turns it back on.',
  on: 'Watermelon is on.',
  help: [
    '**Watermelon**',
    '',
    '- `/watermelon`: open the picker, with every option',
    '- `/watermelon panel`: open the panel with topics, subagents and usage',
    '- `/watermelon style cards|editorial|timeline`',
    '- `/watermelon color watermelon|ocean|graphite`',
    '- `/watermelon background auto|dark|light`',
    '- `/watermelon highlight glow|fill|label`',
    '- `/watermelon language auto|es|en`',
    '- `/output-style watermelon:ordenado`: have Claude reply by topic in this project',
    '- `/plugin install watermelon-temas@watermelon`: the same in all your projects',
    '- `/watermelon off` and `/watermelon on`',
  ].join('\n'),
}

let current = es

export function speak(lang: Lang): void {
  current = lang === 'en' ? en : es
}

export const t = () => current

const SPANISH = new Set('que de la el los las una para por porfa con como esto esta este pero más mas qué cómo quiero haz dime puedes hay ya si sí del al y'.split(' '))
const ENGLISH = new Set('the to and of this that please how what is are in for with make add fix can you my it on do does i we should'.split(' '))

/** El idioma en que escribe la persona, si se nota con claridad. */
export function guessLang(text: string): Lang | undefined {
  const prose = text.replace(/```[\s\S]*?```|`[^`]*`|https?:\S+|\S*[\\/]\S*/g, ' ')
  let score = /[ñ¿¡]/i.test(prose) ? 3 : 0
  for (const word of prose.toLowerCase().split(/[^\p{L}]+/u)) {
    if (SPANISH.has(word)) score++
    if (ENGLISH.has(word)) score--
  }
  return score >= 2 ? 'es' : score <= -2 ? 'en' : undefined
}

/** Lo que dice el ajuste de idioma de Claude Code o la variable LANG del sistema. */
export function langOf(name: unknown): Lang | undefined {
  if (typeof name !== 'string') return undefined
  if (/^(es\b|es[_-]|espa|spanish|castell)/i.test(name)) return 'es'
  return /^(en\b|en[_-]|english|ingl)/i.test(name) ? 'en' : undefined
}
