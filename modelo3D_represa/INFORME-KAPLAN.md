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

Para repetir las pruebas desde la raíz, ejecutar **node __tools__/kaplan-balance.cjs** y **node __tools__/kaplan-ui.cjs**. La segunda requiere Playwright, Chrome y acceso al CDN. La prueba de interfaz activa todas las cámaras, sin calificar automáticamente la calidad visual. Se inspeccionaron capturas de conjunto, generador, vertedero, panel, gráficos y vistas móviles. Los tamaños móviles son emulados. El rendimiento observado no certifica una GPU integrada ni un teléfono físico.
