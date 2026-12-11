import { Injectable, signal } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';

registerLocaleData(localeEs);

export type Idioma = 'es' | 'en';

const ES = {
  // barra y pie
  saltar: 'Saltar al contenido',
  marcaAria: 'Inicio de Vertex Math Verify Studio',
  navInicio: 'Inicio', navExplorar: 'Explorar', navAgente: 'Agente', navHistorial: 'Historial',
  navSecciones: 'Secciones', idiomaAria: 'Idioma',
  pie: 'Vertex Coders LLC · Verificador independiente de',

  // inicio
  h1Inicio: '¿Es verdad lo que demostró la IA?',
  entrada1: 'OpenAI publicó 730 manuscritos de matemáticas escritos por su IA y los marcó como',
  entradaEm: 'sin revisar',
  entrada2: '. Esta app los revisa en tu computadora, uno por uno, con Lean: un programa que comprueba demostraciones igual que un compilador comprueba código.',
  btnExplorar: 'Explorar los resultados', btnAgente: 'Preguntarle al agente',
  revisadoPC: 'Revisado en esta PC',
  leyendaSellos: 'Solo es verde si pasa las tres preguntas de Lean y el segundo núcleo (nanoda) no la rechaza.',
  ejemploTitulo: 'La hipótesis quasi-Riemann',
  ejemploTexto: 'Ninguna L-función de Dirichlet, ni la zeta de Riemann, se anula más allá de la línea 7/8. En esta PC compilaron 7.061 piezas de prueba y el segundo verificador revisó 125.201 declaraciones.',
  modeloAyuda: 'Recomendado: Gemma 4 12B o más grande. Los modelos pequeños usan bien las herramientas, pero se inventan las explicaciones.',
  ultimaRevision: 'Última revisión:',
  cifManuscritos: 'manuscritos publicados por OpenAI',
  cifLean: 'familias con prueba en Lean, de {n}',
  cifRetos: 'retos que una máquina puede comprobar',
  cifAqui: 'retos verificados aquí',
  cifrasAria: 'El repositorio en cifras',
  quePaso: 'Qué pasó',
  l1c: '6 de octubre de 2026', l1t: 'OpenAI sube 722 manuscritos a GitHub de una sola vez, generados por un modelo que no ha lanzado.',
  l2c: 'Al día siguiente', l2t: 'Retira 3 por un error de signo y corrige otros 14. Los matemáticos protestan: nadie puede revisar tanto tan rápido.',
  l3c: 'Noviembre de 2026', l3a: 'El repo ya tiene 730 manuscritos y su catálogo Lean sigue marcado', l3b: ': sin revisar por nadie de afuera.',
  l4c: 'Ahora', l4t: 'Esta PC revisa cada prueba por su cuenta, sin confiar en lo que diga nadie.',
  porQue: 'Por qué importa',
  pq1a: 'La IA ya produce demostraciones más rápido de lo que las personas pueden leerlas. Lo valioso ahora es', pq1b: 'verificar',
  pq2: 'No hace falta entender la matemática para auditarla, igual que un auditor no necesita saber cocinar para revisar las cuentas de un restaurante. Lean hace la parte difícil: si la prueba compila, la lógica no tiene huecos.',
  pq3a: 'Ojo:', pq3b: 'verificado',
  pq3c: 'quiere decir que la prueba es correcta para el enunciado formal de OpenAI. Que ese enunciado diga exactamente lo mismo que el paper es otra pregunta, y esa la tiene que juzgar una persona.',
  frase: 'La IA produce; Lean comprueba; tu sistema audita.',
  donde: 'Dónde está el trabajo',
  dondeP: 'Familias de resultados por área. La parte oscura es la que OpenAI formalizó en Lean: solo esa se puede comprobar con una máquina.',
  deConLean: '{a} de {b} con Lean',

  // puertas
  pCompila: '¿Compila?', pCompilaD: 'La lógica de la prueba no tiene huecos',
  pTrampas: '¿Sin trampas?', pTrampasD: 'Nada de sorry ni axiomas inventados',
  pEnunciado: '¿Mismo enunciado?', pEnunciadoD: 'Demuestra lo que dice, no otra cosa',
  pNucleo: '¿Otro verificador?', pNucleoD: 'Un segundo núcleo independiente (nanoda) también la acepta',
  pAria: 'Las comprobaciones', pOk: 'pasó', pFallo: 'no pasó', pActiva: 'revisando ahora', pEspera: 'sin revisar',

  // explorar
  h1Explorar: 'Explorar los resultados',
  explorarP: 'Las 375 familias de resultados de OpenAI. Cada una agrupa uno o varios manuscritos sobre el mismo problema. Los títulos están en inglés, como los publicó OpenAI; la búsqueda funciona mejor en inglés.',
  buscar: 'Buscar', area: 'Área', estado: 'Estado', todas: 'Todas', todos: 'Todos',
  cargando: 'Cargando',
  familia1: 'familia', familiaN: 'familias',
  vacioExplorar: 'No hay familias con esos filtros. Prueba otra palabra en inglés o quita el filtro de estado.',
  manuscrito1: 'manuscrito', manuscritoN: 'manuscritos', reto1: 'reto Lean', retoN: 'retos Lean',

  // ficha
  volverExplorar: 'Explorar', familiaW: 'Familia',
  queAfirma: 'Qué afirma', textoOriginal: 'Texto original de OpenAI, en inglés.',
  explicame: 'Explícamelo en español', manuscritos: 'Manuscritos', retosLean: 'Retos Lean',
  sinLeanFicha: 'OpenAI no formalizó esta familia en Lean, así que no hay nada que una máquina pueda comprobar. Lo único que queda es que un matemático lea el paper.',
  vmfNota: 'OpenAI no formalizó esta familia. Los retos de abajo los escribió Vertex Math Formalize a partir del artículo: un enunciado con sorry sale CON_SORRY, que es lo honesto. Lo importante es que un matemático revise si cada enunciado es fiel.',
  vmfEtiqueta: 'Vertex Math Formalize',
  vmfRevisar: 'Este enunciado no lo publicó OpenAI: lo escribió Vertex Math Formalize a partir del artículo. Por eso necesita, más todavía, la revisión de un matemático.',
  retosP: 'Cada reto es un teorema concreto que OpenAI demostró en Lean. Verificar uno puede tardar de minutos a horas: la primera vez hay que compilar todo lo que necesita.',
  piezas: '{a} de {b} piezas',
  sinMemoria: 'Se quedó sin memoria {n} veces; lo reintenta solo.',
  teoremas: 'Teoremas', axiomasUsa: 'Axiomas que usa', diferencias: 'Diferencias', revisado: 'Revisado',
  soloEstandar: ' (solo los estándar de Lean)',
  noVerificado: 'Todavía no se ha verificado en esta PC.',
  verEnunciado: 'Ver el enunciado Lean', ocultarEnunciado: 'Ocultar el enunciado Lean',
  verificar: 'Verificar', verificarOtra: 'Verificar otra vez', cargandoT: 'Cargando…',
  pasoPreparando: 'Preparando…', pasoCompilando: 'Compilando la prueba', pasoAxiomas: 'Revisando que no haga trampa',
  pasoEnunciado: 'Comparando con el enunciado oficial', pasoSegundo: 'Revisando con el segundo verificador (nanoda)', pasoTerminado: 'Terminado', pasoTrabajando: 'Trabajando…',
  preguntaFamilia: 'Explícame en español sencillo la familia {n} ("{t}"): qué problema es, qué afirma el resultado y por qué importa.{r}',
  preguntaReto: ' Lee también el enunciado Lean del reto {r}.',

  // agente
  h1Agente: 'Agente',
  agenteP: 'Pregunta en español o en inglés. El agente consulta el catálogo y los resultados de tu PC con las mismas herramientas del MCP, usando tu modelo de LM Studio.',
  modeloLM: 'Modelo de LM Studio', pruebaUna: 'Prueba con una de estas:',
  consejo: 'Usa un modelo que sepa usar herramientas (en LM Studio llevan el icono del martillo). Con vertex-math-vision, la versión Q8_0 funciona; la Q4_K_M no llama herramientas.',
  pensando: 'Pensando…', tuPregunta: 'Tu pregunta', placeholderAgente: '¿Qué se ha verificado hasta ahora?',
  detener: 'Detener', enviar: 'Enviar', detenido: 'Detenido.', sinModelos: 'No hay modelos cargados en LM Studio.',
  sug1: '¿Qué se ha verificado hasta ahora en esta PC?',
  sug2: 'Explícame qué es este proyecto como si no supiera matemáticas',
  sug3: 'Busca resultados sobre Riemann y dime cuáles tienen Lean',
  sug4: 'Lee el enunciado Lean de AbhyankarSathaye y explícamelo',
  hResumen: 'Consultó el resumen del repo', hBuscar: 'Buscó en el catálogo', hFamilia: 'Abrió la ficha de una familia',
  hEnunciado: 'Leyó un enunciado Lean', hHistorial: 'Revisó el historial de verificaciones',

  // historial
  h1Historial: 'Historial',
  historialP: 'Cada reto revisado en esta PC, con su veredicto más reciente. Para repetir uno, ábrelo desde su familia.',
  vacioHistorial1: 'Todavía no hay verificaciones. Abre un resultado en', vacioHistorial2: 'y pulsa Verificar.',

  // errores
  errBackend: 'El backend no responde. Arráncalo con iniciar.bat y recarga esta página.',

  // semáforo
  sVerde: 'Verificado', sVerdeA: 'Todos sus retos pasaron los cuatro sellos en esta PC.',
  sParcial: 'Verificado en parte', sParcialA: 'Lo revisado pasó; faltan retos de esta familia.',
  sAmarillo: 'Pendiente', sAmarilloA: 'Hay que volver a revisarlo (o no terminó).',
  sRojo: 'Con problema', sRojoA: 'Algún reto no pasó uno de los sellos.',
  sSinVer: 'Sin revisar', sSinVerA: 'Tiene Lean, pero aún no lo revisamos aquí.',
  sGris: 'Sin Lean de OpenAI', sGrisA: 'OpenAI no lo formalizó. Si hay retos de Vertex Math Formalize, salen aparte.',
  vmfChip: 'Vertex Math Formalize: {a} de {b} verificados', vmfChipCorto: '{b} retos de Vertex Math Formalize',

  // veredictos
  vVERIFICADO: 'Verificado', vVERIFICADO_SIN_ENUNCIADO: 'Compila, enunciado sin comparar',
  vRECHAZADO_SEGUNDO_NUCLEO: 'Rechazado por el segundo verificador',
  segundoNucleo: 'Segundo verificador', segundoOk: 'nanoda: {n} declaraciones revisadas, sin errores',
  segundoNo: 'Todavía no revisado con nanoda', segundoError: 'nanoda no pudo revisarlo: {d}',
  segundoRechaza: 'nanoda la rechazó: {d}', segundoNoDisp: 'nanoda no está disponible: {d}',
  vPENDIENTE_REVERIFICAR: 'Pendiente de revisar otra vez', vENUNCIADO_DISTINTO: 'Demuestra otra cosa',
  vCON_SORRY: 'Tiene huecos (sorry)', vAXIOMAS_EXTRA: 'Usa axiomas no permitidos', vFALLO_BUILD: 'No compila',
  vTIMEOUT: 'Se acabó el tiempo', vERROR: 'Error del verificador',
  // para matemáticos
  navMate: 'Matemáticos',
  h1Mate: 'Para matemáticos',
  mateLead: 'Las máquinas ya pueden comprobar que una prueba es correcta. Lo que ninguna máquina puede decidir es si el enunciado en Lean dice lo que promete el artículo. Esa parte es de ustedes, y aquí tienen herramientas para hacerla en minutos y no en semanas.',
  mateInvT: 'Inventario de definiciones',
  mateInvD: 'En cada reto, las definiciones que escribió OpenAI, que son las que hay que leer, separadas de los nombres de Mathlib, que ya revisó la comunidad.',
  mateRevT: 'Revisión del enunciado',
  mateRevD: 'Lo que promete el artículo y lo que dice Lean, uno al lado del otro, con cuatro preguntas y un veredicto firmado: fiel, más débil o dudoso.',
  mateInfT: 'Informe reproducible',
  mateInfD: 'Versiones exactas y comandos para repetirlo todo en su propia máquina, sin fiarse ni de OpenAI ni de nosotros.',
  colaT: 'Por dónde empezar',
  colaP: 'Primero, los retos que las máquinas ya aprobaron: si la prueba es correcta, lo único que queda por juzgar es el enunciado. Dentro de ellos, los que tienen más definiciones propias y dicen resolver un problema conocido.',
  colaReto: 'Reto', colaFamilia: 'Familia', colaMaquina: 'Máquinas', colaDefs: 'Definiciones propias', colaRevs: 'Revisiones',
  colaRevisar: 'Revisar', colaMas: 'Ver {n} más', exportar: 'Exportar las revisiones (JSON)',
  exportarP: 'Las revisiones se guardan solo en esta PC. Para compartirlas, expórtelas y envíelas o publíquelas donde quiera.',
  vSIN_VERIFICAR: 'Sin verificar',
  hFIEL: 'Fiel', hMAS_DEBIL: 'Más débil', hDUDOSO: 'Dudoso',
  hFIELD: 'El enunciado formal dice lo que promete el artículo.',
  hMAS_DEBILD: 'El enunciado formal demuestra menos de lo que anuncia el artículo.',
  hDUDOSOD: 'No está claro; hace falta más revisión.',
  revisarEnunciado: 'Revisar el enunciado', informe: 'Informe',
  revHumanas: 'Revisión humana', revNinguna: 'ninguna todavía', enTeorema: 'en el teorema', defsTeorema: 'Definiciones propias que aparecen en el teorema',
  revConteo: '{f} fiel · {d} más débil · {u} dudoso',
  // página de revisión
  h1Revisar: 'Revisar el enunciado de {r}',
  revisarP: 'Lo que promete el artículo frente a lo que dice Lean. La pregunta es una sola: ¿dicen lo mismo?',
  ladoArticulo: 'Lo que promete el artículo', ladoLean: 'Lo que dice Lean',
  resumenOpenai: 'Resumen de la familia (OpenAI)', alcanceOpenai: 'Lo que OpenAI dice que formalizó',
  teoremaPrincipal: 'Teorema principal', teoremasPrincipales: 'Teoremas principales',
  propiasT: 'Definiciones propias del reto ({n})',
  propiasP: 'Las escribió OpenAI para este reto. Aquí es donde un enunciado puede quedar más débil que el del artículo: conviene leerlas todas.',
  propiasPvmf: 'Las escribió Vertex Math Formalize para este reto. Aquí es donde un enunciado puede quedar más débil que el del artículo: conviene leerlas todas.',
  propiasNinguna: 'Ninguna: el enunciado usa solo definiciones de Mathlib y Lean.',
  externosT: 'Nombres de Mathlib y Lean que usa',
  externosP: 'Ya revisados por la comunidad. Cada uno lleva a su documentación. Se detectan leyendo el texto, así que puede colarse alguno de más.',
  axiomasDeclarados: 'Atención: el archivo del reto declara axiomas propios: {a}',
  maquinasT: 'Lo que comprobaron las máquinas',
  maquinasNo: 'Todavía no se ha verificado en esta PC. Se puede revisar el enunciado igual.',
  formT: 'Su revisión',
  pHipotesis: '¿El enunciado formal tiene las mismas hipótesis que el artículo, ni más ni menos?',
  pDefiniciones: '¿Las definiciones propias significan lo que el artículo entiende por esos conceptos?',
  pFuerza: '¿La conclusión formal es igual de fuerte que la del artículo?',
  pCuantificadores: '¿Coinciden los cuantificadores, las constantes y los rangos (para todo / existe, cotas, exponentes)?',
  rSi: 'Sí', rNo: 'No', rNoSe: 'No sé',
  veredictoT: 'Veredicto',
  revisor: 'Nombre', afiliacion: 'Afiliación (opcional)', comentario: 'Comentario',
  comentarioAyuda: 'Qué revisó, qué encontró y, si es más débil, en qué se diferencia del artículo.',
  guardarRev: 'Guardar la revisión', guardandoRev: 'Guardando…',
  revGuardada: 'Revisión guardada. Gracias.',
  privacidad: 'Se guarda solo en esta PC, en resultados/revisiones.json.',
  faltaVeredicto: 'Elija un veredicto.', faltaNombre: 'Escriba su nombre.',
  revAnteriores: 'Revisiones de este reto',
  descargarInforme: 'Descargar el informe reproducible',
  volverFicha: 'Volver a la familia {n}',
};

export type Clave = keyof typeof ES;

const EN: Record<Clave, string> = {
  saltar: 'Skip to content',
  marcaAria: 'Vertex Math Verify Studio home',
  navInicio: 'Home', navExplorar: 'Explore', navAgente: 'Agent', navHistorial: 'History',
  navSecciones: 'Sections', idiomaAria: 'Language',
  pie: 'Vertex Coders LLC · Independent verifier of',

  h1Inicio: 'Is what the AI proved actually true?',
  entrada1: 'OpenAI published 730 math manuscripts written by its AI and marked them as',
  entradaEm: 'unchecked',
  entrada2: '. This app checks them on your own computer, one by one, with Lean: a program that checks proofs the way a compiler checks code.',
  btnExplorar: 'Explore the results', btnAgente: 'Ask the agent',
  revisadoPC: 'Checked on this PC',
  leyendaSellos: 'It is green only if it passes the three Lean questions and the second kernel (nanoda) does not reject it.',
  ejemploTitulo: 'The quasi-Riemann hypothesis',
  ejemploTexto: 'No Dirichlet L-function, Riemann zeta included, vanishes beyond the 7/8 line. On this PC, 7,061 proof files compiled and the second checker reviewed 125,201 declarations.',
  modeloAyuda: 'Recommended: Gemma 4 12B or larger. Small models use the tools well but make up the explanations.',
  ultimaRevision: 'Last checked:',
  cifManuscritos: 'manuscripts published by OpenAI',
  cifLean: 'families with a Lean proof, out of {n}',
  cifRetos: 'challenges a machine can check',
  cifAqui: 'challenges verified here',
  cifrasAria: 'The repository in numbers',
  quePaso: 'What happened',
  l1c: 'October 6, 2026', l1t: 'OpenAI pushes 722 manuscripts to GitHub at once, generated by a model it has not released.',
  l2c: 'The next day', l2t: 'It withdraws 3 over a sign error and revises 14 more. Mathematicians object: nobody can review that much that fast.',
  l3c: 'November 2026', l3a: 'The repo now holds 730 manuscripts and its Lean catalogue is still marked', l3b: ': not reviewed by anyone outside.',
  l4c: 'Now', l4t: 'This PC checks every proof on its own, without trusting anyone’s word.',
  porQue: 'Why it matters',
  pq1a: 'AI already produces proofs faster than people can read them. What is valuable now is to', pq1b: 'verify',
  pq2: 'You don’t need to understand the math to audit it, just as an auditor doesn’t need to cook to check a restaurant’s books. Lean does the hard part: if the proof compiles, the logic has no gaps.',
  pq3a: 'Note:', pq3b: 'verified',
  pq3c: 'means the proof is correct for OpenAI’s formal statement. Whether that statement says exactly what the paper says is a separate question, and a person has to judge it.',
  frase: 'The AI produces; Lean checks; your system audits.',
  donde: 'Where the work is',
  dondeP: 'Result families by area. The dark part is what OpenAI formalized in Lean: only that can be checked by a machine.',
  deConLean: '{a} of {b} with Lean',

  pCompila: 'Does it compile?', pCompilaD: 'The proof’s logic has no gaps',
  pTrampas: 'No cheating?', pTrampasD: 'No sorry and no made-up axioms',
  pEnunciado: 'Same statement?', pEnunciadoD: 'It proves what it claims, not something else',
  pNucleo: 'Second checker?', pNucleoD: 'An independent second kernel (nanoda) accepts it too',
  pAria: 'The checks', pOk: 'passed', pFallo: 'failed', pActiva: 'checking now', pEspera: 'not checked',

  h1Explorar: 'Explore the results',
  explorarP: 'OpenAI’s 375 result families. Each one groups one or more manuscripts on the same problem, with titles as OpenAI published them.',
  buscar: 'Search', area: 'Area', estado: 'Status', todas: 'All', todos: 'All',
  cargando: 'Loading',
  familia1: 'family', familiaN: 'families',
  vacioExplorar: 'No families match those filters. Try another word or clear the status filter.',
  manuscrito1: 'manuscript', manuscritoN: 'manuscripts', reto1: 'Lean challenge', retoN: 'Lean challenges',

  volverExplorar: 'Explore', familiaW: 'Family',
  queAfirma: 'What it claims', textoOriginal: 'Original text by OpenAI.',
  explicame: 'Explain it in plain English', manuscritos: 'Manuscripts', retosLean: 'Lean challenges',
  sinLeanFicha: 'OpenAI did not formalize this family in Lean, so there is nothing a machine can check. The only option left is for a mathematician to read the paper.',
  vmfNota: 'OpenAI did not formalize this family. The challenges below were written by Vertex Math Formalize from the paper: a statement with sorry comes out CON_SORRY, which is the honest result. What matters is a mathematician checking whether each statement is faithful.',
  vmfEtiqueta: 'Vertex Math Formalize',
  vmfRevisar: 'OpenAI did not publish this statement: Vertex Math Formalize wrote it from the paper. That is why it needs a mathematician\'s review all the more.',
  retosP: 'Each challenge is a specific theorem OpenAI proved in Lean. Checking one can take minutes to hours: the first time, everything it needs has to be compiled.',
  piezas: '{a} of {b} files',
  sinMemoria: 'Ran out of memory {n} times; it retries on its own.',
  teoremas: 'Theorems', axiomasUsa: 'Axioms used', diferencias: 'Differences', revisado: 'Checked',
  soloEstandar: ' (Lean’s standard ones only)',
  noVerificado: 'Not checked on this PC yet.',
  verEnunciado: 'Show the Lean statement', ocultarEnunciado: 'Hide the Lean statement',
  verificar: 'Verify', verificarOtra: 'Verify again', cargandoT: 'Loading…',
  pasoPreparando: 'Getting ready…', pasoCompilando: 'Compiling the proof', pasoAxiomas: 'Checking it doesn’t cheat',
  pasoEnunciado: 'Comparing with the official statement', pasoSegundo: 'Checking with the second kernel (nanoda)', pasoTerminado: 'Done', pasoTrabajando: 'Working…',
  preguntaFamilia: 'Explain family {n} ("{t}") in plain English: what problem it is, what the result claims and why it matters.{r}',
  preguntaReto: ' Also read the Lean statement of challenge {r}.',

  h1Agente: 'Agent',
  agenteP: 'Ask in English or Spanish. The agent looks up the catalogue and your PC’s results with the same MCP tools, using your LM Studio model.',
  modeloLM: 'LM Studio model', pruebaUna: 'Try one of these:',
  consejo: 'Use a model that can call tools (LM Studio marks them with a hammer icon). With vertex-math-vision, the Q8_0 build works; the Q4_K_M build does not call tools.',
  pensando: 'Thinking…', tuPregunta: 'Your question', placeholderAgente: 'What has been verified so far?',
  detener: 'Stop', enviar: 'Send', detenido: 'Stopped.', sinModelos: 'No models are loaded in LM Studio.',
  sug1: 'What has been verified so far on this PC?',
  sug2: 'Explain this project as if I knew no math',
  sug3: 'Search for results about Riemann and tell me which have Lean',
  sug4: 'Read the Lean statement of AbhyankarSathaye and explain it',
  hResumen: 'Looked up the repo summary', hBuscar: 'Searched the catalogue', hFamilia: 'Opened a family',
  hEnunciado: 'Read a Lean statement', hHistorial: 'Checked the verification history',

  h1Historial: 'History',
  historialP: 'Every challenge checked on this PC, with its latest verdict. To repeat one, open it from its family.',
  vacioHistorial1: 'No verifications yet. Open a result in', vacioHistorial2: 'and press Verify.',

  errBackend: 'The backend is not responding. Start it with iniciar.bat and reload this page.',

  sVerde: 'Verified', sVerdeA: 'All its challenges passed the four seals on this PC.',
  sParcial: 'Partly verified', sParcialA: 'What was checked passed; some challenges in this family are left.',
  sAmarillo: 'Pending', sAmarilloA: 'It needs checking again (or it did not finish).',
  sRojo: 'Problem found', sRojoA: 'A challenge failed one of the seals.',
  sSinVer: 'Not checked', sSinVerA: 'It has Lean, but we have not checked it here yet.',
  sGris: 'No Lean from OpenAI', sGrisA: 'OpenAI did not formalize it. Challenges from Vertex Math Formalize are shown separately.',
  vmfChip: 'Vertex Math Formalize: {a} of {b} verified', vmfChipCorto: '{b} Vertex Math Formalize challenges',

  vVERIFICADO: 'Verified', vVERIFICADO_SIN_ENUNCIADO: 'Compiles, statement not compared',
  vRECHAZADO_SEGUNDO_NUCLEO: 'Rejected by the second checker',
  segundoNucleo: 'Second checker', segundoOk: 'nanoda: {n} declarations checked, no errors',
  segundoNo: 'Not checked with nanoda yet', segundoError: 'nanoda could not check it: {d}',
  segundoRechaza: 'nanoda rejected it: {d}', segundoNoDisp: 'nanoda is not available: {d}',
  vPENDIENTE_REVERIFICAR: 'Needs checking again', vENUNCIADO_DISTINTO: 'Proves something else',
  vCON_SORRY: 'Has gaps (sorry)', vAXIOMAS_EXTRA: 'Uses forbidden axioms', vFALLO_BUILD: 'Does not compile',
  vTIMEOUT: 'Ran out of time', vERROR: 'Verifier error',
  // for mathematicians
  navMate: 'Mathematicians',
  h1Mate: 'For mathematicians',
  mateLead: 'Machines can now check that a proof is correct. What no machine can decide is whether the Lean statement says what the paper promises. That part is yours, and here are tools to do it in minutes rather than weeks.',
  mateInvT: 'Definition inventory',
  mateInvD: 'For each challenge, the definitions OpenAI wrote, which are the ones to read, kept apart from the Mathlib names the community has already reviewed.',
  mateRevT: 'Statement review',
  mateRevD: 'What the paper promises and what Lean says, side by side, with four questions and a signed verdict: faithful, weaker or doubtful.',
  mateInfT: 'Reproducible report',
  mateInfD: 'Exact versions and the commands to repeat everything on your own machine, trusting neither OpenAI nor us.',
  colaT: 'Where to start',
  colaP: 'First, the challenges the machines have already accepted: if the proof is correct, the only thing left to judge is the statement. Among those, the ones with the most custom definitions that claim to settle a known problem.',
  colaReto: 'Challenge', colaFamilia: 'Family', colaMaquina: 'Machines', colaDefs: 'Custom definitions', colaRevs: 'Reviews',
  colaRevisar: 'Review', colaMas: 'Show {n} more', exportar: 'Export reviews (JSON)',
  exportarP: 'Reviews are stored only on this PC. To share them, export them and send or publish them wherever you like.',
  vSIN_VERIFICAR: 'Not verified',
  hFIEL: 'Faithful', hMAS_DEBIL: 'Weaker', hDUDOSO: 'Doubtful',
  hFIELD: 'The formal statement says what the paper promises.',
  hMAS_DEBILD: 'The formal statement proves less than the paper claims.',
  hDUDOSOD: 'Unclear; it needs more review.',
  revisarEnunciado: 'Review the statement', informe: 'Report',
  revHumanas: 'Human review', revNinguna: 'none yet', enTeorema: 'in the theorem', defsTeorema: 'Custom definitions that appear in the theorem',
  revConteo: '{f} faithful · {d} weaker · {u} doubtful',
  h1Revisar: 'Review the statement of {r}',
  revisarP: 'What the paper promises against what Lean says. There is only one question: do they say the same thing?',
  ladoArticulo: 'What the paper promises', ladoLean: 'What Lean says',
  resumenOpenai: 'Family summary (OpenAI)', alcanceOpenai: 'What OpenAI says it formalized',
  teoremaPrincipal: 'Main theorem', teoremasPrincipales: 'Main theorems',
  propiasT: 'Custom definitions in the challenge ({n})',
  propiasP: 'OpenAI wrote these for this challenge. This is where a statement can end up weaker than the paper’s, so it is worth reading all of them.',
  propiasPvmf: 'Vertex Math Formalize wrote these for this challenge. This is where a statement can end up weaker than the paper’s, so it is worth reading all of them.',
  propiasNinguna: 'None: the statement only uses Mathlib and Lean definitions.',
  externosT: 'Mathlib and Lean names it uses',
  externosP: 'Already reviewed by the community. Each one links to its documentation. They are found by reading the text, so an extra one may slip in.',
  axiomasDeclarados: 'Warning: the challenge file declares its own axioms: {a}',
  maquinasT: 'What the machines checked',
  maquinasNo: 'Not verified on this PC yet. You can still review the statement.',
  formT: 'Your review',
  pHipotesis: 'Does the formal statement have the same hypotheses as the paper, no more and no fewer?',
  pDefiniciones: 'Do the custom definitions mean what the paper means by those concepts?',
  pFuerza: 'Is the formal conclusion as strong as the paper’s?',
  pCuantificadores: 'Do the quantifiers, constants and ranges match (for all / exists, bounds, exponents)?',
  rSi: 'Yes', rNo: 'No', rNoSe: 'Not sure',
  veredictoT: 'Verdict',
  revisor: 'Name', afiliacion: 'Affiliation (optional)', comentario: 'Comment',
  comentarioAyuda: 'What you checked, what you found and, if it is weaker, how it differs from the paper.',
  guardarRev: 'Save review', guardandoRev: 'Saving…',
  revGuardada: 'Review saved. Thank you.',
  privacidad: 'Stored only on this PC, in resultados/revisiones.json.',
  faltaVeredicto: 'Choose a verdict.', faltaNombre: 'Enter your name.',
  revAnteriores: 'Reviews of this challenge',
  descargarInforme: 'Download the reproducible report',
  volverFicha: 'Back to family {n}',
};

const DICT: Record<Idioma, Record<Clave, string>> = { es: ES, en: EN };

function inicial(): Idioma {
  try {
    const g = localStorage.getItem('vmv-idioma');
    if (g === 'es' || g === 'en') return g;
  } catch { /* almacenamiento no disponible */ }
  return navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en';
}

/** Idioma de la interfaz (ES/EN). Protocolo bilingüe de Vertex Coders. */
@Injectable({ providedIn: 'root' })
export class I18n {
  readonly idioma = signal<Idioma>(inicial());

  constructor() { document.documentElement.lang = this.idioma(); }

  cambiar(l: Idioma) {
    this.idioma.set(l);
    document.documentElement.lang = l;
    try { localStorage.setItem('vmv-idioma', l); } catch { /* sin almacenamiento */ }
  }

  t(k: Clave, p: Record<string, string | number> = {}): string {
    let s = DICT[this.idioma()][k];
    for (const [n, v] of Object.entries(p)) s = s.split(`{${n}}`).join(String(v));
    return s;
  }

  /** Texto del veredicto en el idioma actual. */
  veredicto(v: string): string {
    const k = `v${v}` as Clave;
    return k in ES ? this.t(k) : v;
  }
}
