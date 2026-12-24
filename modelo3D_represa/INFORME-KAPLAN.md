# Laboratorio hidroeléctrico Kaplan

Informe de implementación y validación · 13 de diciembre de 2026

## Qué se puede investigar

Abrí el [laboratorio](Represa%20Hidroelectrica%203D%20%28standalone%29.html) o la [clase de energía hidroeléctrica](../unidades/fisica/energia/hidroelectrica.html). La central es ficticia. El caso de Yacyretá motiva la pregunta sobre las crecidas. Las dimensiones y los parámetros son supuestos de enseñanza y no corresponden a una instalación real.

- **Caudales** permite elegir la entrada, los límites de las tres tomas, el modo de regulación, la apertura del vertedero en manual, la cota inicial y el rendimiento global común. Cada toma indica límite solicitado y apertura efectiva.
- **Medidas** muestra potencia hidráulica de las turbinas, potencia eléctrica, pérdidas, caudal turbinado, energía y cantidad de unidades sincronizadas. Los gráficos cubren hasta 180 segundos de ensayo. Cada gráfico tiene su propia escala desde cero. El trazo naranja discontinuo representa el vertido.
- **Guía** recorre energía potencial gravitatoria, energía hidráulica asociada al movimiento y a la presión, rotación e inducción eléctrica. Al elegir una etapa se puede pasar a la siguiente y seleccionar cada unidad en los cortes.
- **Escena** conserva lluvia, iluminación, ciclo diario, sonido opcional y perfiles. La calidad baja reduce sombras, resolución, partículas y frecuencia de cálculo de las ondas. La iluminación y la lluvia son contextuales. La lluvia local no modifica por sí sola el caudal que llega de la cuenca.

El selector inferior ofrece 18 opciones de cámara y componentes. El panel ocupa una zona propia. La versión local usa Three.js desde el CDN existente y requiere conexión a Internet para cargarlo. El código del laboratorio está en el bloque legible kaplan-source del HTML. No requiere compilación.

## Experiencia para el aula

1. Dejá la cota en 18 m, el rendimiento en 90 % y el control automático. Elegí 240 m³/s de entrada y ajustá las tomas al 100 %, 50 % y 0 %. Anticipá qué palas girarán. Mirá la vista superior y compará los MW con las rpm.
2. En el perfil de cada unidad, seguí la entrada, el rodete, el eje y el tubo de aspiración. Abrí Generador. Identificá la parte fija y la móvil. Explicá qué cambia en una bobina cuando giran los polos.
3. En manual, cerrá las tres tomas, elegí una entrada de 240 m³/s y abrí al 50 % el vertedero. Reiniciá la medición y avanzá a 60×. ¿Qué pasa con la cota y los MWh? Volvé a abrir una sola toma y compará las pendientes.
4. Para evaluar, pedí un dibujo con las dos rutas del agua y una explicación basada en dos lecturas del panel. Una respuesta completa distingue potencia de energía y justifica por qué puede circular agua sin que se produzca electricidad.

## Ecuaciones y supuestos

La cota h está en metros sobre una referencia interna. Se adopta una superficie constante A = 60.000 m², cotas operativas de 16 a 20 m y una referencia de descarga de 1,3 m. Se aproxima H = h − 1,3 m. Las pérdidas hidráulicas adicionales se incluyen en el rendimiento global. La escena tiene geometría ilustrativa y no sirve para medir el salto con una regla.

Cada toma tiene capacidad máxima de 80 m³/s. Con apertura solicitada aᵢ entre 0 y 1, la capacidad conjunta es C = Σ 80 aᵢ. Se supone una relación lineal de apertura y capacidad. La regulación distribuye el caudal turbinado en proporción a las capacidades habilitadas. Una toma cerrada permanece a cero.

- En automático, Qₜ = min(Qentrada, C). El excedente se vierte hasta el límite del vertedero. Si no alcanza, el nivel sube.
- En manual, Qₜ solicitado = C. El caudal del vertedero responde a Qᵥ = b · 600 · √((h − 13 m) / 5 m) m³/s, con apertura b entre 0 y 1. Es una curva didáctica de descarga, sin calibración hidrométrica. Las tres bahías comparten control.
- El almacenamiento cumple A Δh = (Qentrada − Qₜ − Qᵥ) Δt. En el límite inferior se reducen proporcionalmente las salidas si superan a la entrada. En el superior se fuerza el alivio necesario. El panel señala la intervención. Sin entrada puede haber generación temporal en manual si queda agua almacenada.
- Con ρ = 1.000 kg/m³, g = 9,81 m/s² y caudal Qᵢ en m³/s, P hidráulicaᵢ = ρ g Qᵢ H / 10⁶ en MW. P eléctricaᵢ = η P hidráulicaᵢ. El total es la suma sin redondear. Las pérdidas mostradas son la diferencia entre las dos potencias de las unidades. No incluyen energía del vertido. Las sumas visibles pueden diferir en 0,01 MW por redondeo.
- E = ∫ P eléctrica total dt / 3.600 en MWh para t en segundos. Se usa el salto medio dentro de cada paso de hasta un segundo simulado, con caudales constantes por paso, y se divide el paso al tocar un límite. El vertedero nunca aporta potencia eléctrica. No es un cálculo de la energía almacenada en todo el valle.
- La velocidad de sincronismo es n = 120 f / N = 75 rpm para 50 Hz y 80 polos. Se considera conectada cada unidad con caudal positivo y se la detiene al quedar sin caudal. El modelo omite aceleraciones de arranque, mínimos técnicos y maniobras de red. La carga cambia el torque a velocidad constante. El control de rendimiento no cambia las rpm.
- El reloj de ensayo ofrece 1×, 10×, 60× y pausa. La aceleración afecta al almacenamiento, las mediciones y la energía. El giro y las ilustraciones mantienen su reloj visual. La pestaña oculta no acumula tiempo. Reiniciar borra el historial, la energía y el tiempo, conservando los ajustes y la cota alcanzada. Fijar otra cota inicial comienza otro ensayo.

## Alcance gráfico

Los tres conductos tienen perímetro cerrado, bocas de entrada y descarga abiertas y una sección que crece bajo el rodete. El radio pasa de 3,2 a 3,44 unidades de escena. El extremo de las palas alcanza 3,16. El flujo descendente cruza el anillo entre el cubo y la camisa. Las flechas se coordinan con los huecos entre álabes. La densidad de trazadores cambia con el caudal. No se calcula la velocidad de cada partícula de agua.

La lámina del vertedero sigue una rampa curva con ondas dependientes de la descarga. Los remolinos del conducto y la mezcla sumergida se distinguen de la espuma y las salpicaduras en superficie. Los reflejos, la refracción aproximada, el oleaje y las partículas son recursos gráficos. No se resuelven las ecuaciones de Navier-Stokes, la cavitación, los transitorios de presión ni el peligro de inundación.

El corte eléctrico muestra un par de polos simbólico frente a bobinas fijas. La máquina matemática usa 80 polos. Los arcos de color representan el campo, sin escala angular ni cálculo electromagnético. El modelo ilustra inducción, no simula formas de onda, excitación, factor de potencia ni despacho real.

## Validación y correcciones

Tres revisiones independientes evaluaron ciencia, funcionamiento técnico y pedagogía. Se corrigieron el bloqueo por redondeo en la cota mínima, la geometría del tablero cerrado y la rampa, la apertura efectiva, las explicaciones de los polos, el modo manual y el muestreo de las curvas. También se evitó recalcular superficies ocultas en los perfiles. Una prueba de cuadros lentos detectó un recorte del reloj que reducía el giro medido. El balance y el rotor ahora usan tiempo activo, separado del paso visual.

| Prueba | Resultado observado |
|---|---|
| 9.800 estados del modelo | Pasaron las combinaciones de 5 cotas, 7 entradas, 5 aperturas del vertedero, 7 configuraciones de tomas, 4 rendimientos y 2 modos |
| Vaciado sin aporte y llenado con tomas cerradas | Se alcanzaron 16 y 20 m sin rebasarlos. Se comprobó la energía del vaciado y el alivio del aporte excedente |
| Entrada 240 m³/s, límites 100 %, 50 %, 0 % | 80, 40 y 0 m³/s, respectivamente. 120 m³/s vertidos, 17,69 MW y 75, 75, 0 rpm |
| Solo vertedero, entrada 240 m³/s, cota inicial 18,5 m, apertura 50 % | Descenso de la cota. El panel indicó 0,00 MW y 0,0000 MWh desde el reinicio |
| Cota mínima con caudal bajo y vertido parcial | Sin bloqueo. Se activó la restricción de caudal |
| Rendimiento cero | Potencia eléctrica nula |
| Chrome local y clase con iframe | El laboratorio cargó, respondió a los controles y reprodujo los valores esperados |
| Interfaz | Se activaron las 18 opciones, los tres niveles gráficos, el audio y la lluvia. Se comprobó la separación de panel y lienzo en 320 × 573, 390 × 800, 820 × 440 y 1280 × 720 |
| Temporización | Última muestra de Chrome sin interfaz visible, 46 cuadros/s en el corte inicial. Con un cuadro forzado de 553 ms se midieron 74,89 rpm para 75 nominales |

## Ampliación · central, modos de visualización y red eléctrica

Segunda etapa, 13 de diciembre de 2026. El balance hidráulico (`balanceAt`) y sus ecuaciones no cambiaron.

### Qué se agregó

- **Central construida.** Las tres unidades quedan dentro de una central de pie de presa, en la línea de Yacyretá o Itaipú sin reproducirlas. Tiene bloque de unidades de hormigón, sala de máquinas con ventanales, pilastras, cubierta con lucernario y puente grúa. También tiene carcasas de generadores con barandas y escaleras de mantenimiento, acceso desde la subestación y playa de transformadores con muros cortafuego y barandas.
- **Tres modos con el mismo modelo y el mismo ensayo.**
  - **Realista:** la central construida; las máquinas internas no se dibujan.
  - **Rayos X:** el hormigón se vuelve transparente, con aristas cian. Se distinguen las tomas, el conducto forzado (azul), el distribuidor, el rodete, el eje, el generador y el tubo de aspiración (verde azulado).
  - **Corte:** un plano rayado pasa por el eje de la unidad 3 y su conducto se secciona con el mismo plano. El vertedero y la presa que quedan delante se dibujan transparentes, como en una lámina técnica.
- **Recorrido del agua corregido.**
  - El rodete está a la cota del agua de restitución, unos −2 m.
  - La boca del tubo de aspiración queda sumergida y el radio del tubo crece 30 %.
  - Los conductos nacen en el paramento, con 6,8 m de agua sobre la clave a cota 18.
  - Aguas abajo hay un único nivel de restitución.
  - El distribuidor (álabes directrices) gira con el caudal. La compuerta de toma queda abierta con la unidad en servicio y cerrada fuera de servicio.
- **Cadena eléctrica completa.** Generador (13,8 kV) → pletinas de fase L1, L2 y L3 con pasamuros e interruptor de generador → transformador elevador → subestación elevadora (pórtico, seccionadores, interruptores, barras colectoras, salida, cerco y sala de control) → línea de 132 kV en torres con fundaciones → subestación reductora (13,2 kV) → transformador de poste → baja tensión trifásica con neutro → acometidas a viviendas, almacén, farmacia, edificio, iglesia y alumbrado. La línea continúa hacia otras ciudades (SADI). Los conductores son cables finos y oscuros sobre aisladores de porcelana; no parecen caños.
- **Pulsos de energía.**
  - Todos los tramos usan una sola escala: la potencia del tramo sobre 39,6 MW.
  - Desaparecen con 0 MW. Abrir solo el vertedero no produce pulsos ni electricidad.
  - La ciudad pide 10 MW. Si la generación no alcanza se desconectan sectores, y sin generación queda a oscuras.
- **Rótulos.** Tienen tamaño fijo en pantalla y línea indicadora hacia la pieza, se atenúan con la distancia y ceden el lugar si se superponen. Se encienden y apagan con el botón Etiquetas. El rótulo del vertedero se ancla sobre la cresta.
- **Fichas.** Al tocar una pieza se muestra su función, el principio físico y los conceptos del programa: energía potencial gravitatoria, presión hidrostática, caudal, energía cinética, torque, inducción, Faraday-Lenz, corriente alterna, transformación de tensión, efecto Joule y conservación de la energía. La Guía suma los pasos Transporte y Uso y pérdidas, y una tabla de conceptos por componente.
- **Gráficos y rendimiento.**
  - Hay reflejos de entorno (PMREM, calculados una sola vez) y el color del embalse varía con la profundidad.
  - Hay espuma en las descargas.
  - Las piezas estáticas se unen por material (`fundir`): las llamadas de dibujo bajan de 217 a 151.
  - El agua, los vidrios y los pulsos no proyectan sombra.
  - Las sombras se renuevan en cada cuadro en calidad Alta y cada tres en Media.

### Simplificaciones del modelo

- **Transición de la escena:** el panel muestra el régimen estacionario. La escena tarda unos segundos en llegar a él para que se vea el cambio; esa demora es ilustrativa.
- **Balance de la ciudad:** la central puede generar más que la demanda de la ciudad (10 MW fijos). El excedente sigue por la línea hacia otras ciudades, que no se dibujan. La ciudad no tiene baterías ni otras fuentes.
- **Pérdidas:** las de transformación y transmisión no se calculan; están incluidas en el rendimiento global η.
- **Tensiones:** 13,8 kV, 132 kV, 13,2 kV y 220/380 V son valores típicos en Argentina, ilustrativos. Los colores de fase siguen la convención IEC.
- **Conducto y generador:** la geometría del conducto es didáctica: un codo con el eje en su interior, sin cámara espiral completa. La velocidad de 75 rpm con 80 polos se conserva para mantener la relación f = polos × rpm / 120 = 50 Hz; un Kaplan de este salto giraría más rápido.

### Auditoría adversarial y correcciones

Cinco revisiones independientes probaron el modelo en Chrome desde distintas cámaras y en los tres modos: ingeniería hidráulica, ingeniería eléctrica, gráficos 3D, Física y software.

- **Hidráulica:** rodete por encima del agua de restitución, boca del tubo de aspiración descubierta, dos niveles de agua aguas abajo, conductos que sobresalían en el embalse y compuerta usada como válvula de regulación.
- **Eléctrica:** balance de energía sin explicar, pulsos de la ciudad más brillantes que los de la línea, torre 4 en el río, cadenas de aisladores flotando, transformador de poste sin conectar, baja tensión con dos conductores y pletinas que cortaban las pilastras.
- **3D:** objetos transparentes que proyectaban sombra, mapa de sombras costoso, cámara del corte debajo del terreno, rótulo del vertedero oculto y un hueco en la fachada sur.
- **Software:** la cámara no volvía al pasar a Realista, el clic elegía el agua en vez de la pieza, el selector quedaba estrecho en el celular y la ficha se ocultaba con el panel abierto.
- **Física:** balance de energía, "salto neto" en lugar de salto, jerga sin explicar, pulsos presentados como partículas, interruptor "con carga" y "sólo" con tilde.

Todos estos hallazgos se corrigieron y las pruebas se repitieron.

| Prueba | Resultado observado |
|---|---|
| `central-modos.cjs` | Tres modos sin errores de WebGL. Con las tres unidades cerradas y el vertedero abierto, 0,00 MW, 0 pulsos y la ciudad apagada. Los rótulos se apagan y se vuelven a encender |
| `central-ui.cjs` | El clic identifica la sala de máquinas, el transformador, el vertedero y el eje en Rayos X. Sin desborde horizontal en 390 × 800 y 820 × 440 |
| `kaplan-ui.cjs` | 75, 75 y 0 rpm, 60 cuadros/s en el modo realista, 18 vistas. Chrome OK |
| `kaplan-balance.cjs` | 9.800 estados y 2 ensayos de vaciado y llenado correctos |

### Fidelidad del generador y de las vistas individuales

- **Mecánica.** El rotor, el eje y el rodete forman un solo cuerpo y giran a 75 rpm. El estator, las bobinas y el distribuidor quedan fijos. La prueba lo mide en las matrices de mundo durante 1,5 s, en cada modo y en cada vista.
- **Polos y campo.** El dibujo muestra un par de polos, N y S, opuestos a 180°. Antes, las líneas de campo eran arcos abiertos. Ahora son trayectorias cerradas: salen del polo N, cruzan el entrehierro y las bobinas, vuelven por el lado del estator, entran al polo S y se cierran por el núcleo del rotor. El núcleo es translúcido para que se vea el regreso, y una flecha indica que el campo sale del polo N.
- **Faraday-Lenz.** Antes, todas las bobinas brillaban igual, en proporción a la apertura. Ahora cada bobina muestra su propia tensión inducida, ε ∝ ω·sen(φ + θ), donde φ es la posición angular de la bobina y θ el ángulo del rotor. Brilla naranja con un signo y violeta con el otro, y la tensión vale cero con el rotor detenido. La relación f = p·n/120 da 50 Hz con 80 polos y 75 rpm. El dibujo completa un ciclo por vuelta porque solo tiene un par de polos; el texto lo explica.
- **Distribuidor y rodete.** Los álabes directrices, fijos y regulables, pasaron a verde oliva, el color de su ficha. Antes eran amarillos y se confundían con las palas anaranjadas del rodete.
- **Conductos.** No se modificaron:
  - Los trazadores y la estela quedan dentro del conducto.
  - El tubo de aspiración se ensancha sin estrecharse desde el rodete (radio 3,2 m) hasta la boca (4,16 m).
  - Las palas (3,16 m) no tocan la pared, y el distribuidor queda por encima del rodete.
  - El rotor (2,75 m) no toca el estator (2,8 m), y entre los polos y las bobinas queda un entrehierro.

| Prueba | Resultado observado |
|---|---|
| `central-fidelidad.cjs` | **Sincronismo:** rodete, eje y rotor giran a 75 ± 0,05 rpm en Realista, Rayos X, Corte, Hélices y Perfil 1, sin desfase entre las piezas, y las piezas fijas no se mueven. **Mismo estado en todas las vistas:** igual ángulo del distribuidor (0,775 rad con 50 %) e igual potencia en todas las vistas. **Generador:** 6 líneas de campo cerradas, error de fem igual a 0, la tensión cambia de signo al girar y con el distribuidor cerrado vale 0. **Conductos:** 50 de 50 trazadores y 42 de 42 partículas de la estela dentro del conducto, y sin intersecciones |

### Sonido real de agua y turbina

El botón **Sonido ambiente** mezcla dos grabaciones reales de Wikimedia Commons, guardadas en `modelo3D_represa/audio/`. El volumen de cada una sigue el estado de la central:

- `turbina-francis.mp3` (50 s): turbina Francis en funcionamiento, de Work With Sounds / Konrad Gutkowski, con licencia CC BY 4.0. Suena solo con unidades en servicio y más fuerte en la sala o en las vistas de detalle.
- `agua-cascada.mp3` (25 s): agua blanca al pie de una cascada, de Benzband, con licencia CC BY-SA 3.0. Crece con la apertura del vertedero y, más suave, con el caudal turbinado.

Se tomó el tramo estable de cada grabación, sin los fundidos de entrada y salida. El volumen se igualó a unos −20 LUFS y se cruzaron los extremos para que el bucle no tenga cortes. Dos copias de cada archivo se relevan con un fundido de 0,45 s. Los créditos figuran en la pestaña Escena. La página recuerda si el sonido quedó encendido: al refrescar, vuelve con el primer toque o tecla, porque el navegador no permite reproducir audio sin un gesto del usuario. Si los archivos no cargan, vuelve el sonido sintetizado. El ambiente diurno, los grillos y la lluvia usan pistas ilustrativas generadas con Sound en assets/ambiente. La mezcla responde a la hora, la lluvia local y la vista interior. El viento de fondo sigue sintetizado. Simplificación: la grabación es de una turbina Francis, no de una Kaplan; el zumbido es parecido.

La prueba `central-sonido.cjs` comprueba que las grabaciones cargan desde file://, que el relevo del bucle no deja silencio, que al refrescar el sonido vuelve con el primer toque, que la turbina calla con las tres unidades cerradas, que el agua suena más fuerte con el vertedero abierto y que el botón para silenciar detiene todo.

### Pendientes conocidos

- **Capacidad del vertedero.** La curva didáctica entrega 600 m³/s con 5 m de carga, más de lo que admiten tres vanos de 6,3 m (unos 360 a 445 m³/s). Corregirla exige cambiar `balanceAt` y sus pruebas.
- **Nivel aguas abajo y cuenco.** El nivel aguas abajo no sube con el caudal y no hay cuenco amortiguador modelado. El resalto es una representación visual.
- **Turbina.** Falta la cámara espiral completa; el eje atraviesa el codo del conducto.
- **Vegetación.** Los árboles no están instanciados y siguen proyectando sombra; es el mayor costo restante en equipos con gráficos integrados.
- **Indicación en inglés.** La indicación "Drag to orbit" proviene del componente del escenario y sigue en inglés.

Para repetir las pruebas desde la raíz, ejecutar **node __tools__/kaplan-balance.cjs**, **node __tools__/kaplan-ui.cjs**, **node __tools__/central-modos.cjs <carpeta>** y **node __tools__/central-ui.cjs <carpeta>** y **node __tools__/central-fidelidad.cjs <carpeta>**. La segunda requiere Playwright, Chrome y acceso al CDN. La prueba de interfaz activa todas las cámaras, sin calificar automáticamente la calidad visual. Se inspeccionaron capturas de conjunto, generador, vertedero, panel, gráficos y vistas móviles. Los tamaños móviles son emulados. El rendimiento observado no certifica una GPU integrada ni un teléfono físico.
