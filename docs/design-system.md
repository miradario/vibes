# Design system de Vibes

Referencia para diseñar, implementar y revisar la interfaz de la app React Native. Última revisión: 17 de octubre de 2026.

## Alcance y aplicación

- Aplicar estas reglas al crear pantallas o modificar tipografía, controles, estados, layout, animaciones o recursos de marca.
- Los valores base provienen de [`vibesTheme`](../src/theme/vibesTheme.ts). Usar sus tokens en código; las tablas de este documento explican su uso semántico.
- **Norma** significa el criterio para trabajo nuevo y elementos modificados. **Actual** describe una implementación existente; no implica que toda la app ya esté normalizada. Las diferencias pendientes se enumeran al final.
- La paleta y la identidad también aplican a materiales de Vibes. Las medidas de esta guía son unidades lógicas de React Native, no píxeles de screenshots ni una escala tipográfica obligatoria para la landing web.
- Al cambiar una decisión del sistema, actualizar este documento y los tokens o componentes afectados en el mismo cambio. Una excepción debe indicar componente, motivo y alcance.

## Colores

| Token `vibesTheme.colors` | Valor | Uso |
| --- | --- | --- |
| `accentMustard` | `#F4A340` | Acción destacada, selección y acentos de marca |
| `accentBlue` | `#3978B8` | Acciones auxiliares, filtros, indicadores y acentos |
| `accentCoral` | `#D88C7A` | Ilustración y énfasis contextual |
| `background`, `surface` | `#FEFEFD` | Fondo de pantalla, tarjetas y sheets |
| `primaryText` | `#2B2B2B` | Títulos, texto principal, iconos y botones oscuros |
| `secondaryText` | `#6E6E6E` | Descripciones, placeholders y metadatos |
| `muted` | `#6E6E6E` | Alias existente de texto secundario |
| `lineArt` | `#2B2B2B` | Trazos de ilustraciones |
| `borderSoft` | `rgba(43, 43, 43, 0.06)` | Separaciones suaves |

Usar exclusivamente estos seis colores base. Las transparencias derivan de ellos; no crear variantes aclaradas u oscurecidas mediante otros hexadecimales. La restricción incluye bordes, iconos, sombras, degradados e ilustraciones. Las fotografías conservan sus colores naturales.

**Contraste:** texto e iconos `primaryText` sobre mostaza, azul o coral. Texto `surface` sobre fondos `primaryText`. En superficies suaves usar acentos con opacidad y texto oscuro. Un borde, icono o indicador seleccionado debe distinguirse de su fondo. Validar legibilidad en el tamaño real; pertenecer a la paleta no garantiza contraste suficiente.

**Texto de acento (`text/accent`, `ds.colors.text.accent`, `#F4A340`):** mismo valor que `accentMustard`. Solo para textos cortos de énfasis junto a contenido en `text/primary`, como el nombre del autor en la cita de una respuesta de chat (`MessageReply`). No usar para cuerpos ni textos largos: sobre `surface` el contraste es bajo.

**Estados:** comunicar error, éxito y selección con texto e iconografía además de color. No introducir rojo o verde fuera de la paleta. Para mensajes de error nuevos, usar texto oscuro, icono y superficie coral con opacidad.

**Excepción vigente:** [`UserProfileSheet`](../components/UserProfileSheet.tsx) permite fondo `#000000` y degradé negro con opacidad sobre la fotografía full-screen. No extenderla a otros componentes.

## Tipografía

Usar `Text` y `TextInput` de [`components/Typography.tsx`](../components/Typography.tsx): proporcionan Inter Regular por defecto y conservan las props nativas, refs y escalado de accesibilidad. Indicar explícitamente tamaño, color y familia para cada rol.

| Token `vibesTheme.fonts` | Familia | Peso equivalente |
| --- | --- | --- |
| `regular`, `primary` | `Inter-Regular` | 400 |
| `medium`, `subtitle` | `Inter-Medium` | 500 |
| `semibold` | `Inter-SemiBold` | 600 |
| `bold` | `Inter-Bold` | 700 |
| `extraBold` | `Inter-ExtraBold` | 800 |

Seleccionar el peso mediante `fontFamily`; evitar combinar una familia cargada con un `fontWeight` contradictorio. Los pesos numéricos de las tablas son descriptivos.

### Jerarquía normativa

La siguiente escala define roles reutilizables. Algunos valores ya existen en pantallas y otros normalizan los casos sin componente compartido; no existen todavía tokens de tipografía para todas estas filas.

| Rol | Tamaño / interlineado | Familia / peso | Color | Uso |
| --- | --- | --- | --- | --- |
| Título de pantalla principal | **34 / 42** | `extraBold` / 800 | `primaryText` | Actividades, Eventos, Desafíos, Descubrir, Chats; mismo estilo en todas |
| Título de onboarding | 28 / 34 | `extraBold` / 800 | `primaryText` | Pregunta principal; en ancho <360: 26 / 32 |
| Título de pantalla secundaria | 26 / 32 | `semibold` / 600 | `primaryText` | Historial y vistas subordinadas |
| Título de sección | 25 / 29 | `semibold` / 600 | `primaryText` | Agrupaciones principales de un feed |
| Título de modal estándar | 24 / 30 | `bold` / 700 | `primaryText` | Confirmaciones y sheets simples |
| Título de tarjeta | 20 / 26 | `medium` / 500 | `primaryText` | Tarjetas de contenido con espacio amplio |
| Título de tarjeta compacta | 17 / 23 | `bold` / 700 | `primaryText` | Filas compactas de eventos |
| Subtítulo de pantalla | 15 / 22 | `subtitle` / 500 | `secondaryText` | Explicación breve debajo del título |
| Cuerpo | 16 / 24 | `regular` / 400 | `primaryText` | Texto de lectura e instrucciones |
| Cuerpo secundario | 15 / 22 | `regular` / 400 | `secondaryText` | Descripciones auxiliares |
| Label de campo | 14 / 20 | `semibold` / 600 | `primaryText` | Identificación persistente de un input |
| Texto de input | 16 / 24 | `regular` / 400 | `primaryText` | Valor editable; placeholder en `secondaryText` |
| Ayuda o validación | 14 / 20 | `regular` / 400 | `secondaryText` | Ayuda; error en `primaryText` más icono |
| Metadato compacto | 13 / 18 | `regular` / 400 | `secondaryText` | Fecha, lugar, participantes |
| Label de chip | 14 / 20 | `semibold` / 600 | `primaryText` | Filtro o categoría |
| Contador / badge | 12 / 16 | `bold` / 700 | `primaryText` | Cantidades, nunca información principal |
| Enlace / acción textual | 16 / 22 | `semibold` / 600 | `primaryText` | Acción con contexto, subrayado o icono identificable |

Alinear títulos a la izquierda salvo pasos de onboarding explícitamente centrados.

El título de pantalla principal es idéntico en todas las pantallas que lo usan: 34 / 42, `extraBold`, `primaryText`, sin overrides de tamaño, peso ni interlineado por pantalla. Está prohibido definir una variante "compacta" o más chica para una de ellas. Si el título no entra en una línea, la única excepción permitida es que se achique automáticamente (`numberOfLines={1}`, `adjustsFontSizeToFit`, `minimumFontScale={0.75}`), aplicada igual en todas. En Actividades (P4, Layla 1/12) el toggle lista/calendario se queda en la cabecera y el título ("Mis actividades" / "Explorar") se achica de `text/display` (34) a `componentSize.displayTitleMin` (28) midiendo el espacio libre (como el mes del calendario); nunca corta a "Mis rese…" y solo usa elipsis si, ya en 28, todavía no entra. Resolver el resto de la falta de espacio redistribuyendo acciones de la cabecera. Mantener el escalado de texto y comprobar títulos largos, castellano/inglés y ancho compacto. Limitar líneas únicamente cuando el contenido completo sea accesible en el detalle.

Fuentes actuales: [`Events.tsx`](../screens/Events.tsx), [`Discover.tsx`](../screens/Discover.tsx), [`vibesOnboardingStyles.ts`](../src/screens/Onboarding/vibesOnboardingStyles.ts).

## Botones y acciones

Norma: una acción principal por bloque de decisión. Texto en forma de verbo concreto: “Crear evento”, “Guardar”, “Continuar”. Usar los componentes existentes cuando correspondan; no hay todavía un único componente que implemente todas las variantes.

| Variante | Geometría | Texto: tamaño / línea, familia, peso | Texto e icono | Fondo / borde |
| --- | --- | --- | --- | --- |
| Primario oscuro | Alto mínimo 56, radio `pill`, padding horizontal 20 | 18 / 24, `bold`, 700 | `surface` | `primaryText`, sin borde |
| Primario de acento | Alto mínimo 58, radio `pill`, ancho del bloque | 18 / 24, `bold`, 700 | `primaryText` | `accentMustard`, sin borde |
| Secundario contorneado | Alto mínimo 48, radio `md`, padding horizontal 16 | 16 / 22, `semibold`, 600 | `primaryText` | `surface`, borde 1 de `primaryText` al 12% |
| Secundario de acento (contorno azul) | Alto mínimo 52, radio `pill`, padding horizontal 16 | 16 / 22, `semibold`, 600, centrado | `accentBlue` | `surface`, borde 1,5 de `accentBlue` al 45% |
| Acción de cabecera | Alto mínimo 48, radio 14, padding horizontal 18, gap 8 | 16 / 20, `semibold`, 600 | `primaryText` | `secondaryText` al 4,7% (`0C`) |
| Solo icono | Área mínima 44 × 44; icono 20–24 | Sin texto visual; label accesible obligatorio | `primaryText` | `surface` o superficie suave |
| Solo icono lleno (`iconButtonFilled`) | 44 × 44 (`touchTarget`), radio `pill`; icono `iconSize.md` (20) | Sin texto visual; label accesible obligatorio | `text/on-dark` | `action/primary`, sin borde ni sombra; deshabilitado con `buttonDisabled` (44%). Uso: enviar en Chat, EventChat, CommunityGroupChat y Vibi |
| Selector de día (`DayPill variant="selectable"`) | Círculo 40 (`componentSize.dayPill.md`), hitSlop a 44 | `text/label` | `text/primary` | default `bg/surface` + `border/default`; selected `bg/selected` + `border/selected` (igual que Chip selected); disabled `buttonDisabled`. Multiselección, rol checkbox. Uso: días de la semana en EventRecurrenceEditor |
| Volver | 44 × 44, radio 13; chevron 27 | Label accesible “Volver” | `primaryText` | `surface` con `secondaryText` al 4,7% |
| Enlace (`buttonVariant.link`, 25/11) | Área táctil mínima 44 (`touchTarget`), sin padding vertical, padding horizontal `spacing/1`, centrado | `text/label`, subrayado | `text/primary` | Transparente, sin borde. Uso: solo links dentro de texto corrido. No usar para acciones de texto sueltas. |
| Acción de texto (`buttonVariant.action`, 1/12) | Misma geometría que `link` | `text/label` (semibold), sin subrayado | `text/primary` | Transparente, sin borde. Uso: acciones de texto sueltas de baja jerarquía ("Ver historial", "Ver todo" en `SectionHeader`). |
| Terciario / omitir | Área táctil mínima 44 de alto | 18 / 24, `regular`, 400 | `secondaryText` | Transparente |
| Autenticación Google | Alto mínimo 54, radio 22, borde 1 | 16 / 22, `medium`, 500 | `primaryText` | `surface` al 92%; borde mostaza al 28% |

Componentes: [`PrimaryButton`](../components/onboarding/PrimaryButton.tsx) para onboarding, [`VibesActionButton`](../components/VibesActionButton.tsx) para start/skip y `variant="outline"` (secundario de acento, usado por la guía de Vibi junto a un primario de acento), [`BackButton`](../components/BackButton.tsx), [`GoogleAuthButton`](../components/GoogleAuthButton.tsx) y [`AppleAuthButton`](../components/AppleAuthButton.tsx). Conservar la implementación específica de autenticación; no sustituir sus comportamientos por un botón genérico.

### Cabeceras de Eventos y Desafíos

Las tabs de Desafíos son Público, Mis desafíos y Por Vibes, con el mismo estilo pill. Cada opción conserva padding horizontal 10 y vertical 8; ajustar el texto a una línea para que Mis desafíos no toque los bordes. Por Vibes es un catálogo de desafíos curados: cada tarjeta usa `ChallengeFeedCard` con la acción Reiniciar, igual que los finalizados.

En los acordeones de Desafíos privados, mantener el título de sección en 25 / 29 SemiBold y mostrar la cantidad a continuación entre paréntesis, en 18 / 29 Regular y `secondaryText`.

Usar botones de solo icono de 44 × 44, radio 14, fondo `secondaryText` al 4,7% y separación 6. Crear usa `add` de 20; historial usa `archive-outline` de 23, ambos en `primaryText`. Eventos muestra **+ → archivo**; Desafíos conserva **+ → inicio → comenzados → archivo**. Mantener labels accesibles específicos (“Crear evento”, “Ver eventos pasados”, etc.).

### Estados de interacción

- **Presionado:** feedback de opacidad; los componentes actuales usan `activeOpacity` entre 0,8 y 0,9. Mantener el patrón del componente reutilizado.
- **Deshabilitado:** bloquear interacción y exponer el estado accesible. Primario de onboarding actual: opacidad 0,42; Google: 0,5. La atenuación nunca es el único mecanismo que deshabilita.
- **Cargando (acción):** conservar tamaño del botón, mostrar `VibesLoader`, impedir envíos repetidos y exponer estado ocupado.

### Estados de carga (skeletons, 25/11)

- **Carga inicial** de una lista, card, detalle o sección: skeletons con la geometría de las tarjetas reales, bloques `text/secondary` con `opacity.soft`. Primitivas en [`components/ui/Skeleton.tsx`](../components/ui/Skeleton.tsx): `SkeletonGroup` (contenedor accesible con un único label "Cargando …" y `accessibilityState.busy`), `CardRowSkeleton` (card-fila con miniatura, líneas con el `lineHeight` de cada estilo de texto, pastilla y chevron opcionales), `SkeletonLine`, `SkeletonPill`, `SkeletonChips` y `SkeletonBlock`. Componentes con skeleton propio lo exportan junto a la card (`PersonCardSkeleton`, `ActivityListSkeleton`).
- Mostrar el skeleton solo mientras no hay datos (`isLoading` / `isPending`); un refetch (`isFetching`) conserva las tarjetas visibles. Cada sección resuelve sus placeholders de forma independiente.
- Prohibido como estado de carga: `ActivityIndicator` (spinner global o de sección) y textos visibles "Cargando…" / "Consultando…". `ActivityIndicator` y `VibesLoader` solo indican una acción en curso dentro del control que la disparó (botón, conectar Salud, foto que carga).
- `npm run lint:ds` falla ante `<ActivityIndicator>` o un texto "Cargando…"/"Consultando…" en JSX de `screens/` y `components/` fuera de un botón (`Pressable`, `Touchable*`, `*Button`, prop `label`) o de `accessibility*`. Excepciones con `/* ds-lint-allow loading: <motivo> */` en las 3 líneas previas.
- **Seleccionado:** texto legible, borde o indicador visible, `accessibilityState.selected`; no comunicar selección solo con un cambio sutil de fondo.
- **Destructivo:** acción explícita y confirmación proporcional a la pérdida de datos; usar paleta autorizada, no rojo agregado.

En Editar perfil, “Guardar” mantiene sus dimensiones y su texto durante el envío: el tilde se reemplaza por `VibesLoader`. La pantalla permanece abierta si falla el guardado.

### ListItem (`components/ui/ListItem.tsx`, 30/10)

Fila única de listas, menús y ajustes (DS §5.18). Props: `title`, `subtitle?`, `leadingIcon?` (caja 36, `radius/md`, `bg/subtle`, ícono 20) o `leading?` (avatar o nodo), `trailing?` (`chevron` 20 `icon/muted`, `check` 20 `border/selected`, `text` en `text/caption` secondary, `switch`, `custom`), `tone` (`default` | `destructive`: caja `feedback/error-bg` e ícono `action/destructive`), `selected`/`selectable`/`multiple`, `disabled`, `divider`, `size` (`md` 56 | `lg` 72 con avatar; `componentSize.listItem`). Padding X `spacing/4`, Y `spacing/3`, gap `spacing/3`. Título `text/subtitle` 1 línea; subtítulo `text/body-small` secondary 1 línea. Estados: pressed `bg/subtle`, selected `bg/selected`, disabled `opacity/disabled`. Divider 1 px `border/subtle` abajo (no en el último). Accesibilidad: `button`; `radio` si es seleccionable (`checkbox` con `multiple`).

## Campos, búsqueda y selección

- Label persistente sobre el campo; placeholder como ejemplo o ayuda, no como único nombre accesible.
- Norma para campos nuevos: mínimo 48 de alto, padding horizontal 16, vertical 12, radio `md`, fondo `surface`, borde 1 de `primaryText` al 12%. Usar los roles de label, input y ayuda de la tabla tipográfica.
- Focus: borde azul visible; error: icono, texto explicativo y borde coral. Mostrar la validación cerca del campo y conservar el valor ingresado.
- Multilínea: altura adaptable y alineación superior; evitar que teclado o footer oculten el campo activo.
- Búsqueda actual de Eventos: contenedor de 40 de alto; el input termina en 16 / `medium` por un override. No copiar esta altura como estándar de control táctil nuevo.
- Opciones de onboarding actuales: mínimo 64 de alto, radio 18, label 16 / `semibold`, fondo `surface` al 86%, borde mostaza al 22%. Selección: fondo mostaza al 8% y borde mostaza sólido.
- Chips: label 14 / 20 `semibold`; área táctil mínima 44 aunque la cápsula visible sea menor. Mantener seleccionados distinguibles de su fondo.

El selector de fotos de onboarding y Editar perfil es el mismo `ProfilePhotoPicker`: foto principal circular, grilla de hasta seis fotos y menú para ajustar o eliminar. Mostrar el estado de guardado y bloquear cambios mientras se suben las fotos. Las ayudas de onboarding usan cuerpo 14 / 20 y `secondaryText` con un icono azul.

## Layout, superficies e iconografía

| Grupo | Tokens / regla |
| --- | --- |
| Espaciado | Escala de 4: `spacing/0` 0, `1` 4, `2` 8, `3` 12, `4` 16, `5` 20, `6` 24, `8` 32, `12` 48. Pasos chicos (1/12, solo insets de controles compactos): `spacing/0.5` 2 y `spacing/0.75` 3; `spacing/1.5` 6 para la fila del mes del calendario (gap de calNav en Figma). |
| Radios | `sm` 8, `md` 16, `lg` 24, `pill` 999 |
| Padding de pantalla nuevo | 24 horizontal; 16 si el ancho compacto lo requiere |
| Tarjeta estándar nueva | Fondo `surface`, radio `md`, padding 16, separación 16; borde `borderSoft` |
| Separación entre secciones | 24 o 32; 8 entre título y descripción |
| Iconos de acción | 20–24; área táctil mínima 44 × 44; excepción BackButton: 27 |
| Tamaños de icono (`iconSize`) | `xs` 12, `sm` 16, `md` 20, `lg` 24, `xl` 32, `xxl` 48. `xs` 12 solo para glifos chicos dentro de badges de 18 (p. ej. la marca de anotado del calendario en EventExplorerSheet) |
| Sombras | Base `primaryText`, `secondaryText` o acento autorizado, con opacidad; preferir borde suave cuando alcance |

Usar [`ScreenContainer`](../components/ScreenContainer.tsx) en pantallas nuevas. Sus edges por defecto son top/left/right; definir el manejo del borde inferior junto con el tab bar, footer y teclado para evitar dobles insets. Las medidas históricas como `paddingTop: 68` de Eventos no son una norma para pantallas nuevas.

**Safe area obligatorio.** Toda pantalla, sheet `fullScreen` o modal de pantalla completa respeta el safe area superior e inferior: la cabecera, la flecha de volver y cualquier control superior nunca se superponen a la barra de estado, el notch ni la Dynamic Island. En pantallas de navegación usar `ScreenContainer`. Dentro de `Modal`/`AnimatedSheetModal fullScreen`, en iOS el `SafeAreaView` puede recibir insets en 0: aplicar los insets con `useSafeAreaInsets()` (patrón de `PhotoViewer`), una sola vez por borde. No usar paddings fijos (52, 60, 68) como sustituto del inset. Verificar en un iPhone con Dynamic Island. `npm run lint:ds` falla si un archivo de `screens/` o `components/` renderiza `<AnimatedSheetModal fullScreen>` o `<Modal statusBarTranslucent>` sin usar `useSafeAreaInsets`; la excepción se documenta con `/* ds-lint-allow safe-area: <motivo> */` en las 3 líneas previas al elemento.

Usar [`Icon`](../components/Icon.tsx) para iconografía existente. Etiquetar acciones de solo icono con `accessibilityLabel` y rol. Evitar texto significativo dentro de imágenes cuando puede renderizarse como texto accesible.

## Modales y movimiento

Usar [`AnimatedSheetModal`](../components/AnimatedSheetModal.tsx) para sheets y modales animados; soporta `placement="bottom"` y `"center"`. Reutilizar sus props para cierre y backdrop.

Los valores actuales de `vibesTheme.motion.modal` son: backdrop `primaryText` al 28%, desplazamiento vertical 320, entrada/salida de backdrop 120/110 ms, entrada/salida de sheet 220/170 ms, demora de entrada 50 ms y opacidad de entrada/salida 190/130 ms. Usar los tokens, no duplicar números en cada pantalla.

Norma: respetar reducción de movimiento en animaciones nuevas; mantener cierre accesible, acceso al teclado y foco coherente. El componente actual no debe interpretarse como garantía de que toda la accesibilidad modal ya esté resuelta.

Los estados de arranque Boot y Startup muestran la animación de marca en Android e iOS, respetando la preferencia de reducción de movimiento. El splash nativo del sistema permanece estático; al ocultarse, continúa la pantalla animada de la app.

## Marca y capturas

- Fuente del logo actual: [`assets/branding/vibes-logo-palette.svg`](../assets/branding/vibes-logo-palette.svg). Esferas coral y mostaza, hoja azul, trazos oscuros. Ver [guía de assets](../assets/branding/README.md).
- Para favicon usar versión legible a 16–32 px, con margen reducido, sin deformar el símbolo y con fondo que conserve contraste. Los assets de la landing viven en su propio repositorio.
- Capturas para la landing: mismo dispositivo y resolución (serie actual: iPhone 17, 1206 × 2622), hora 9:41, batería completa sin carga, datos e imágenes ya cargados, sin teclado, warnings ni overlays temporales.
- Mantener proporción original y mostrar la pantalla completa dentro del marco. No incorporar el marco del Simulator a una captura que luego tendrá marco HTML.
- Validar con el usuario las pantallas elegidas antes de incorporarlas; una instrucción explícita de recapturar y actualizar una serie aprobada autoriza esa actualización.

## Diferencias pendientes conocidas

Esta documentación no modifica la UI ni afirma una migración completa:

- `VibesActionButton.skipButton` tiene padding vertical 6 y no fija un mínimo táctil de 44 en el layout; desde el FTUX tiene `hitSlop` de 8 por lado (área táctil ≈ 50) sin cambiar su tamaño visual. Revisar el layout al modificarlo.
- El título del modal de filtros de Descubrir usa 38 / Bold. Es una variante existente, no el estándar para nuevos sheets simples.
- Eventos y Desafíos usan overrides para el título principal; el estilo base 26 / 32 SemiBold sigue atendiendo vistas históricas. No eliminarlo sin revisar `pastOnly`.
- Tamaños, interlineados y labels todavía están distribuidos en estilos locales. Esta escala es normativa, pero no equivale a un conjunto de componentes o tokens ya implementados.

## Sobre mí

“Sobre mí” reúne los datos pedidos durante el onboarding: Identidad muestra la descripción y las respuestas personales; Intereses reúne prácticas con sus detalles e intereses; Planes incluye motivos para usar Vibes y preguntas sobre planes. Los datos personales y las fotos se administran en Editar perfil. Los accesos “Más opciones de perfil” y “Preferencias” están ocultos por ahora; conservar sus datos guardados.

## Verificación al cambiar interfaz

1. Elegir el rol semántico y componente existente antes de definir estilos nuevos.
2. Revisar estado normal, presionado, deshabilitado, carga, vacío y error según corresponda.
3. Comprobar ancho compacto, escalado de texto, teclado, safe areas y truncamientos. En pantallas hermanas comparar títulos lado a lado.
4. Ejecutar `npm run colors:check` después de cambiar colores, estilos o ilustraciones. El script valida paleta; no reemplaza la revisión de contraste, tipografía o layout.
5. Registrar cualquier excepción nueva en esta guía y mantener sus enlaces a fuentes vigentes.

Los filtros de personas comparten las opciones de las preguntas de perfil y los motivos del onboarding. No ofrecer preferencias antiguas que ya no se solicitan ni duplicar alimentación o tabaco.

## Creación y edición de contenido

Crear/editar eventos y desafíos comparten `src/theme/creationFormStyles.ts`: título secundario 26/32, labels 14/20, campos 16/24 con borde suave y radio 16, botón principal oscuro de 56 y radio pill. El pie forma parte del layout y no se superpone al formulario. Usar ScreenContainer con top/left/right y aplicar el inset inferior una sola vez en el pie. En Android el teclado usa adjustResize; no agregar una segunda compensación de altura mediante KeyboardAvoidingView.

Los compositores de chats directos, eventos y grupos comparten `chatComposerBottomPadding`: safe area inferior una sola vez con teclado cerrado; 8 con teclado abierto. Chats y onboarding usan `KeyboardViewport`: en Android mide el solapamiento real del teclado sobre un contenedor independiente y compensa únicamente el espacio que no resolvió `adjustResize`. Descarta mediciones anteriores al último cambio de layout o cierre del teclado. En iOS se conserva `KeyboardAvoidingView` con padding.

La barra de navegación inferior se apoya en el borde inferior, sin margen externo debajo. Su superficie incluye el safe area inferior una sola vez; los botones quedan por encima del área de gestos. Conservar la geometría compartida en `src/lib/tabBarLayout.ts` para los espacios de contenido y la guía FTUX.

La barra inferior compacta usa 64 de alto base (adaptable al tamaño de texto), 12 de espacio superior y botón seleccionado de 48 que sobresale 6 sobre la superficie. El contenido reserva su altura real más 20 de separación, sin espacio extra específico de iOS.

El padding inferior de la barra respeta el inset completo, con un mínimo de 12, para separar iconos y labels del borde y del área de gestos. Usar `getTabBarBottomPadding` también en la geometría del contenido y FTUX.

## Eventos frecuentes

Crear y editar eventos permite repetición semanal (uno o más días) o mensual, con entre 2 y 52 encuentros. La repetición mensual conserva el día original y usa el último día del mes cuando corresponde. El formulario muestra las primeras tres fechas antes de guardar y aclara que la inscripción y los cupos son compartidos por la serie.

Cada serie ocupa una sola tarjeta en Eventos, con frecuencia y próxima fecha. El filtro “Frecuentes” muestra solo series. El detalle muestra tres encuentros próximos y permite desplegar todas las fechas, incluidas las anteriores. Usar `EventRecurrenceEditor` y `EventOccurrenceList`, con los mismos tokens y roles tipográficos del formulario.

La regla de repetición se guarda como `recurrence` en el primer encuentro de `events.schedule`; `normalizeSchedule` conserva esos metadatos al leer y guardar. Las fechas se generan al guardar la serie; no hay generación indefinida ni nuevas inscripciones por encuentro.

En Home, si la persona que navega no tiene una foto válida, las fotos de perfiles sugeridos, solicitudes y conexiones se muestran desenfocadas (radio 24). Aplicar el desenfoque también a las previsualizaciones durante la carga. Al subir una foto válida se muestran nítidas; los perfiles sin imagen conservan su placeholder.

Descubrir aplica el mismo desenfoque de radio 24 en las burbujas, el historial y el visor de perfiles cuando quien navega no tiene foto válida. Las URLs de preview nunca habilitan fotos nítidas; la autorización depende únicamente de la foto propia. Mantener desenfocadas también la siguiente tarjeta y las fotos de la vista de detalles, y bloquear la galería nítida.

## Conocer gente

Onboarding y Configuración comparten `MeetPeopleChoice`: switch “Conocer gente” y explicación persistente del alcance. Desactivado, el perfil queda fuera de Descubrir, se oculta la pestaña y Home no muestra sugerencias ni solicitudes sociales. Los chats existentes, eventos y grupos siguen disponibles. No depender de los motivos seleccionados para inferir esta preferencia; guardar `user_preferences.meet_people_enabled` explícitamente. Las cuentas existentes mantienen la opción activa hasta desactivarla. La elección es reversible y solo se refleja como guardada tras confirmación del servidor.

La exclusión del servidor se aplica a `get_discovery_candidates`. Las versiones antiguas que consultan `profiles` directamente requieren reglas adicionales de lectura; esas reglas globales no forman parte de la migración aplicada.

Al entrar a Descubrir, cambiar entre perfiles e historial o reintentar, ocultar el resultado anterior hasta que termine la recarga activa. “Reintentar” renueva los perfiles y las URLs de fotos, y reinicia las vistas de imagen. No mostrar la acción “Volver a iniciar” en estos errores. Las respuestas tardías de intentos anteriores no deben liberar el estado de carga del intento actual.


La pestaña Actividades reúne Eventos y Clases con un selector de dos opciones. La selección activa usa fondo primaryText y texto surface; cada opción tiene área táctil mínima de 44. Clases y sus accesos se muestran únicamente cuando el flag Firebase `clases` está activo.

## Imagen para compartir un desafío completado

`ChallengeCompletionShareCard` genera una pieza vertical de 1080 × 1350 con `VibesWordmark` (V mayúscula, punto coral, i mostaza y e azul semillena), círculos de la paleta con opacidad, imagen y título del desafío, “DESAFÍO COMPLETADO”, “¡Lo logré!” y “Un día a la vez. Un cambio para mí.”. No agregar una firma promocional al pie. Usar la imagen original sin regenerarla; si no carga, usar la ilustración de desafío incluida en la app. El lienzo de exportación tiene tipografía fija; la interfaz que lo presenta conserva escalado de accesibilidad. Esperar a que la imagen se muestre antes de capturar y al cierre completo del sheet antes de abrir Compartir.

Las tarjetas del listado de Eventos usan una fila compacta: padding 10, separación 12, foto cuadrada de 88 con radio 12 centrada verticalmente y cuerpo con separación 3. Mantener título 17/23 en una línea, fecha y ubicación en una línea cada una y una última línea combinando frecuencia/horarios y personas. “Para ti” se superpone en la esquina inferior de la foto. El cuerpo no supera el alto de la imagen de 88; la imagen crece proporcionalmente al escalado de texto de accesibilidad. Conservar flecha de acceso al detalle para leer la información completa. “Para ti” usa texto oscuro sobre mostaza.

En Actividades, Crear evento e Historial se ubican junto al título, antes del selector Eventos/Clases. El feed embebido no duplica esa cabecera ni el subtítulo. Eventos muestra primero las inscripciones en “Tus eventos (cantidad)”, luego la recomendación en “Para vos” y finalmente el resto en “Explorá más”; muestra los resultados completos de cada grupo. Los filtros de Fecha, Ubicación y Más filtros preceden a las categorías (Todos primero), con áreas táctiles de al menos 44.

La barra completa de filtros de los listados (búsqueda, fecha, ubicación, otros filtros, categorías y caminos) se oculta al avanzar y reaparece al retroceder o llegar al inicio, con umbral de 28 para evitar saltos por movimientos mínimos. Respeta reducción de movimiento. Los caminos usan DiscoverPathCards y las opciones compartidas de la app. Las categorías y tipos de participación ofrecidos en Eventos se derivan del catálogo completo vigente (del catálogo vencido en Historial), independientemente de los filtros seleccionados.

La barra de filtros se anima con translateY sobre el listado, sin modificar la altura de FlatList durante el gesto. El listado reserva una cabecera de altura fija para su posición inicial. Ignorar el rebote de ambos extremos al detectar el sentido, para evitar alternancias y saltos provocados por cambios de viewport.

## Desafíos conectados a Salud (`components/HealthChallengeCard.tsx`, 10/11)

Una sola card para todas las métricas de Salud (reemplaza a `StepChallengeCard`). Se muestra en el detalle del desafío solo si el usuario participa y el desafío está en curso, antes de `ChallengeJourneyCard`. Superficie `cardStyles.base` + `cardStyles.padding`, separación `spacing/3`. Cabecera en fila (gap `spacing/3`): icono `iconSize.lg` (24) en `colors.base.blue` y “Meta diaria: …” en `text/subtitle` `text/primary`. Progreso (gap `spacing/2`): valor en `text/title` `text/primary` y barra de alto `spacing/2`, radio `pill`, pista `base.blue` con `opacity.soft` y relleno `base.blue`; rol `progressbar` con label “<métrica de hoy>: <valor> / <meta>” y `accessibilityValue`. Cuerpo en `text/body-small` `text/secondary`. La acción (Conectar Apple Salud / Health Connect, Instalar o Actualizar Health Connect) usa `VibesActionButton` `outline` a todo el ancho; mientras conecta, `ActivityIndicator` azul con padding vertical `spacing/4`. Sin colores ni tokens nuevos: todas las métricas usan el mismo acento azul y se distinguen por icono y texto.

| Métrica (`metric_type`) | Icono (Ionicons) | Unidad de `daily_goal` | Formato | Meta en la cabecera |
| --- | --- | --- | --- | --- |
| `steps` | `walk-outline` | pasos | `1.000 pasos`; progreso `650 / 1.000 pasos` | `1.000 pasos` |
| `mindful_minutes` | `flower-outline` | minutos | `10 min`, `1 h 5 min` | `10 min de meditación` |
| `sleep_minutes` | `moon-outline` | minutos | `6 h 30 min / 7 h` | `7 h de sueño` |
| `exercise_minutes` | `body-outline` | minutos | `30 min` | `30 min de movimiento` |
| `distance_meters` | `footsteps-outline` | metros | `1,4 km / 2 km` (redondea hacia abajo) | `moverte 2 km` |

Estados del cuerpo: revisando (“Revisando tu progreso…”), día ya marcado, dispositivo sin Salud (marcar a mano), Health Connect sin instalar o desactualizado (acción para instalar o actualizar), sin conectar (acción Conectar) y conectado (“Te faltan … Cuando llegues a la meta, el día se marca solo.”). El check-in manual sigue disponible siempre. Mindfulness suma Salud y las meditaciones registradas en Vibes: muestra el progreso aunque Salud no esté conectada o no esté disponible (Android sin `MindfulnessSession`), y en ese caso no ofrece conectar. Sueño se atribuye al día en que te despertás (de las 18 h del día anterior a las 18 h del día) y lo aclara en el cuerpo. La distancia en Android puede incluir bici; por eso el copy dice “moverte X km”. En iPhone, ejercicio agrega “Con Apple Watch se registra mejor.” al cuerpo sin conectar y en curso.

## Solicitudes de clases sin pagos

El detalle de clases externas muestra foto, docente, horario, lugar y acordeón “Sobre esta clase”. ClassReservationPanel permite clase suelta o plan mensual, mes y frecuencia; los selectores abren AnimatedSheetModal. El resumen usa fechas calculadas en la zona horaria de la clase, excluyendo las pasadas. Las referencias externas son solicitudes personales pendientes, no se envían al organizador ni confirman cupo. Indicar que la persona debe contactar al organizador. No mostrar checkout ni total mensual. Guardar y cancelar persiste en el servidor; Mis clases incluye las solicitudes pendientes y el historial conserva las canceladas. Las clases propias usan sus encuentros reales; los cursos conservan su inscripción completa.

La cabecera de Actividades usa título compacto 26/32 SemiBold, a pedido del usuario. En Desafíos el título usa 22/28 SemiBold y comparte una sola fila con los cuatro botones de 44, con separación 6. Permitir ajuste del título en ancho compacto sin partir la palabra. No mostrar el subtítulo “Pequeños pasos, en buena compañía”. Los labels de la barra inferior usan 11/14 Regular y conservan una sola línea.

El detalle externo de clase usa layout compacto: padding 16, separación 10, foto de 168 de alto y título 22/28. Notas y fecha de consulta se despliegan con “Sobre esta clase”. El formulario de solicitud usa separación 10, resumen con padding 12 y fechas en grilla; mantiene controles de al menos 44–48 de alto y un único aviso breve sobre contacto y ausencia de cobros.

En el archivo de Desafíos, el control de la derecha pasa a “Volver a desafíos” (arrow-back) y regresa con goBack para conservar los filtros del listado. No duplicar una segunda acción Volver a la izquierda ni mostrar la casita en ese historial.

Las tarjetas compactas de clases mantienen título y horario en una línea y separación 3, para que el cuerpo no supere el alto de la imagen. Omitir el precio cuando no está publicado; no mostrar “Precio a consultar” en el listado. En las referencias externas la imagen acompaña el escalado de fuente.

“Tipo de evento” (categoría) se elige dentro de Más filtros, con opciones presentes en los eventos cargados. Se guarda al Aplicar y se restablece con Limpiar. No mostrar categorías en la barra horizontal; no mostrar los accesos Todos ni Frecuentes.

Camino espiritual se elige únicamente en la barra principal de Eventos. Más filtros no lo duplica ni modifica su selección al aplicar o limpiar.

El detalle de clase muestra ClassLocationMap cuando dispone de dirección concreta (campo dirección del catálogo; en clases propias, ubicación con numeración). No ubicar el pin usando únicamente la ciudad. La vista previa tiene 120 de alto y acción Ver ubicación de al menos 44; abre el mapa externo y conserva la dirección como alternativa si falla la imagen. Reutiliza la configuración de mapas de Eventos.

En el detalle externo de clase, la cabecera muestra el nombre de la clase sobre la foto, entre Volver y Compartir. Omitir “Detalle de clase” y no repetir el nombre debajo de la foto; permitir varias líneas para títulos largos.

Los sheets compartidos de Clases (ui.sheet) deben declarar fondo surface opaco y radios superiores 24. La confirmación de solicitudes respeta el safe area inferior con padding mínimo 24 para que el contenido y las acciones no se superpongan al fondo ni al área de gestos.

En el detalle de clase con mapa, omitir la fila “Presencial”; conservar la modalidad si es online o mixta.

Por el momento, el listado de clases oculta propuestas sin fechas ni horarios publicados: las clases propias requieren encuentros y las referencias externas requieren horario semanal o próxima fecha confirmada.

El detalle de clase permite “Invitar a alguien” usando EventInviteSheet: conexiones, invitación por chat y compartir por enlace. La invitación recibida en chat incluye “Ver clase”, que abre su detalle dentro de Vibes.

Los filtros de Clases ofrecen únicamente prácticas, modalidades, lugares y fechas presentes en propuestas disponibles, sin usar perfiles ficticios ni clases sin horarios. Al guardar una solicitud activa se incorpora a la persona al chat de esa clase (grupo compartido por propuesta), accesible desde “Ver chat de la clase”. Cancelar la última solicitud activa revoca su membresía. Estar en el chat no confirma reserva ni cupo.

El botón + de Clases lleva directamente a Crear clase (LearningActivityEditor). Si un responsable autorizado aún no tiene perfil, primero crea su perfil y luego continúa al formulario. Guardar una clase nueva abre Mi espacio para revisar y publicar el borrador. Conservar las autorizaciones del servidor.

El + de Clases permanece visible para todas las cuentas. Al tocarlo, comprobar la autorización: si falta habilitación de responsable, explicarlo sin ocultar el control ni permitir escrituras no autorizadas. Si falla la consulta, ofrecer Reintentar.

Por el momento, el modal compartido “Invitar a alguien” oculta el acceso “Ir a Discover”. Conserva invitaciones a conexiones y compartir por WhatsApp o enlace; el estado sin conexiones no indica navegar a Discover.

En Nuevas conexiones, el contador de solicitudes se dibuja por encima de todas las fotos apiladas: su zIndex supera el máximo de la pila. Conservar el margen superior y lateral que evita cortar el badge; no bloquear con él el acceso táctil a Solicitudes.

La navegación inferior ocupa todo el ancho de la pantalla, sin márgenes laterales ni ancho máximo. Eventos y Clases tienen accesos independientes; Clases respeta su feature flag. Cada pantalla mantiene su título y acciones propios, sin selector compartido de Actividades. La guía FTUX calcula sus posiciones con los mismos accesos visibles.

Inicio es el primer acceso de la barra inferior, a la izquierda, seguido de Desafíos, Eventos, Clases, Descubrir y Chats. Distribuir los accesos visibles con el mismo ancho y conservar su orden en la guía FTUX.

Los indicadores seleccionados de la barra inferior alternan los acentos por acceso: Inicio coral, Desafíos azul, Eventos coral, Clases mostaza, Descubrir azul y Chats coral. Los iconos sobre estos fondos conservan `primaryText` para legibilidad.

Descubrir no muestra el acceso “Clases y espacios”. Las clases se consultan desde su acceso propio en la navegación inferior.

## Tus Vibes

Inicio muestra el puntaje Vibes alineado a la derecha en la misma fila de la cabecera, como acceso al total y al historial propio. La cabecera conserva avatar y saludo, sin botón de Configuración ni subtítulo de bienvenida, para subir el contenido. Usar cápsula mostaza suave con borde, icono de pulso en círculo mostaza y total destacado, sin chevron ni la palabra “Vibes” visible (conservarla en el label accesible), 17/23 Bold en primaryText; conservar área táctil mínima de 44. Tus Vibes usa ScreenContainer, superficies suaves mostaza/coral, iconos azules y puntajes en primaryText. No usar verde para los incrementos. Mostrar total, aportes y acumulado del mes; estados de carga, error con Reintentar, historial paginado y estado vacío. Cómo funciona abre AnimatedSheetModal. Los Vibes no tienen valor monetario. Los valores se calculan en base de datos a partir de meditación registrada (+10 por día), invitación por chat (+5 por actividad, máximo tres al día UTC), asistencia confirmada a clase (+50 por sesión) y desafío completo (+100). Incluir actividad anterior registrada, sin inventar asistencias a partir de reservas.

El registro de meditación es una declaración de la persona, no una verificación automática de reproducción. Se guarda privado por defecto y el servidor elige el día UTC. El sheet permite 5, 10 o 20 minutos, guiada o en silencio; muestra confirmación, duplicado y error, sin multiplicar el puntaje por duración.

## Comunidades y filtro inicial

El onboarding pregunta “Tus comunidades” y permite elegir varias: El Arte de Vivir, Danzantes, Ashtanga, Hatha, Meditación, Bikram, Tantra, Músicos, Artistas, Servicio y Otros. Reemplaza la denominación Camino espiritual en perfil y filtros. La selección guardada sirve de filtro inicial en Eventos, Desafíos, Clases, Descubrir y recomendaciones de Vibi. Usar la misma normalización y coincidencia OR en todas las superficies, excluyendo perfiles y contenido sin comunidad asignada cuando hay una selección activa. Sin selección, incluir todos. No inferir pertenencia a partir de descripciones. Conservar el acceso al contenido personal ya adquirido o iniciado. Los filtros de exploración permiten cambiar la selección o elegir Todos; no modificar el perfil al hacerlo. La creación de eventos y desafíos permite asignar comunidades mediante los mismos chips.

En Eventos y Desafíos, mostrar la comunidad seleccionada únicamente en DiscoverPathCards, sin duplicarla con chips de filtros activos. Los filtros activos de comunidad se muestran en Clases y Descubrir mediante ActiveCommunityFilters: un chip por comunidad con “×” y una acción Limpiar. Quitar un chip actualiza inmediatamente los resultados de esa pantalla; Limpiar muestra todas las comunidades. No cambiar las comunidades del perfil al quitar filtros. La fila se oculta cuando no hay selecciones y comparte el comportamiento de la barra de filtros del listado.

En Android, KeyboardViewport calcula el solapamiento con la posición absoluta `pageY` de `measure`, sumada a la altura del viewport. No usar `measureInWindow` para este cálculo: en Fabric puede devolver y=0 dentro del SafeAreaView y dejar el compositor debajo del teclado. Conservar la compensación única de adjustResize y descartar mediciones tardías al cerrar el teclado.

## Bienvenida

Welcome muestra AnimatedBrandLogo de 64 × 64, animado en loop y centrado arriba de todo, sin un wordmark estático adicional, una ilustración de comunidad y el mensaje “Encontrá tu comunidad. Conectá con tu bienestar.”. Crear cuenta e Iniciar sesión reutilizan VibesActionButton, con primario oscuro primaryText y texto surface para Crear cuenta, y secundario de contorno azul para Iniciar sesión. El primario compartido usa texto primaryText 18/24 Bold. Mantener las acciones en el flujo y toda la bienvenida en una pantalla: ilustración flexible sin altura mínima, marca y tipografía más compactas cuando el alto útil es menor a 700. Permitir scroll únicamente como alternativa con escalado de accesibilidad mayor a 1,3.

Inicio no muestra filtros de comunidad ni filtra sus recomendaciones de personas, eventos o desafíos por comunidad. La coincidencia de comunidad tampoco suma prioridad al ordenar personas sugeridas en Inicio; conservar los demás criterios de edad, proximidad y propósitos.

El título Configuracion se mantiene sin acento por pedido del usuario y en una sola línea con ajuste automático al ancho disponible, sin dejar la última letra en un segundo renglón.

Tus Vibes presenta un tablero compacto (total 38/46, ilustración de 64 y estadísticas de 20/26), seguido de Tu actividad. Seguí sumando se ubica al final, debajo del historial y de Ver más actividad, y abre AnimatedSheetModal con las reglas y los puntajes. El botón Registrar mi meditación y la opción de meditación +10 permanecen ocultos por el momento; conservar los registros históricos y las reglas del servidor. Esperar onClosed del sheet antes de abrir el registro. Omitir los bloques promocionales de cabecera y pie en la pantalla principal.

En Inicio, Nuevas conexiones queda cerca de la cabecera: margen inferior del saludo 8 y separación entre título y fotos 4 en ConnectionStrip compacto. Conservar el área táctil del título y el espacio del badge sobre las fotos.

La ilustración de bienvenida lleva tres esferas suaves con opacidad 0,24: mostaza de 42% del alto, coral y azul de 38%. No mostrar aro azul. Cada esfera elige destinos y escalas aleatorios independientes, con transiciones suaves de 3,2 a 5,8 segundos. Al terminar una transición elige otra, sin recorrido fijo ni ida y vuelta repetida. Limitar desplazamiento horizontal al 20% del ancho (máximo 90) y vertical entre -110 y 20. Esperar la carga de la ilustración; cancelar animaciones y temporizadores fuera de foco, en segundo plano o al desmontar. Con reducción de movimiento se muestran estáticas. La ilustración y los botones permanecen estables.

En la bienvenida, “Encontrá tu comunidad.” ocupa una sola línea con ajuste automático de fuente al ancho disponible, y “Conectá con tu bienestar.” ocupa otra línea debajo, también con ajuste automático.

La bienvenida alinea el contenido hacia arriba: sin padding superior extra, ilustración con proporción 1,5 y altura máxima 300 (sin crecer para rellenar la pantalla), margen superior 8 e inferior 4 antes del título. Mantener foto, mensaje y acciones próximos.

DiscoverPathCards usa chips compactos de comunidad: alto mínimo táctil 44, padding horizontal 10 y vertical 6, texto oscuro 13/18 SemiBold en una línea, sin iconos decorativos ni radios de selección vacíos. La selección muestra tilde y borde mostaza sobre fondo mostaza suave. El ancho acompaña el nombre completo y la fila permite desplazamiento horizontal.

Eventos no muestra la fila Todos/Frecuentes en pantalla. La opción Frecuencia (Todos/Frecuentes) se elige dentro de Más filtros, se confirma con Aplicar y se restablece con Limpiar. Mantener búsqueda, Fecha, Ubicación, Más filtros y comunidades.

En la bienvenida, Crear cuenta e Iniciar sesión se apoyan al pie del alto útil mediante marginTop auto, con separación mínima superior 16 y respetando el safe area inferior; la ilustración y el mensaje quedan arriba.

La bienvenida reparte el espacio libre entre logo e ilustración y entre mensaje y botones mediante márgenes automáticos; mantiene foto y título próximos y el logo con padding superior 8.

Inicio de sesión muestra Volver, símbolo centrado, ilustración de dos personas sobre círculo mostaza suave y el título Qué bueno verte de nuevo en 23/29 Bold, sin el subtítulo Volvé a conectar con tu comunidad. Google y Apple conservan sus componentes y comportamiento. Campos con labels Email/Contraseña en caja normal, bordes secundarios suaves, mostrar contraseña accesible, recuperación y crear cuenta en azul. Iniciar sesión usa botón oscuro primaryText con texto surface. Usar KeyboardViewport y scroll para teclado y pantallas pequeñas.

Login mide el alto visible y el formulario real para ajustar la ilustración entre 0 y 170 de alto: priorizar que campos y acciones entren completos, incluso con Apple o un error visible. Cabecera de 56 y logo de 54; conservar scroll como respaldo para teclado y accesibilidad cuando los controles superen el alto útil.

El contenedor de la ilustración de Login permite overflow visible para no cortar la esfera al acercarse al logo; la cabecera permanece por encima con zIndex 1. El círculo de Login comparte useWanderingSphere con la bienvenida: destinos y escalas aleatorios continuos, sin repetir un recorrido fijo, tras cargar la ilustración. Limitar el desplazamiento a 45 horizontal y 30% del alto de imagen (máximo 45) hacia arriba. Respetar reducción de movimiento, foco y segundo plano.

En Login, Iniciar sesión y ¿No tenés cuenta? Crear cuenta forman un pie independiente del formulario, alineado al fondo mediante marginTop auto, dentro del safe area. Medir también el alto del pie al calcular el tamaño de la ilustración.

En Welcome, Crear cuenta e Iniciar sesión tienen idéntico ancho, alto 58, radio pill y texto 18/24 Bold; solo difieren los colores de sus variantes.

Los botones mostaza siempre usan texto e iconos primaryText, también en diálogos, filtros, recuperación, fotos, reportes y confirmaciones. No usar texto surface/blanco sobre mostaza. Mantener texto surface únicamente sobre botones oscuros.

El feature flag Firebase vibes_points_enabled controla la visibilidad del puntaje en Inicio, el acceso Tus Vibes del perfil y la ruta de detalle. Valor local predeterminado false, con actualización en tiempo real igual que Clases. Ocultarlo no elimina el historial ni detiene los créditos del servidor.

Nuevas conexiones no muestra por ahora el botón ni el texto Ocultar. Conservar el resto de accesos y la fila de fotos.

En Chats, ConnectionStrip usa persistent: las nuevas conexiones no caducan por cantidad de sesiones ni por un ocultamiento local previo, y mostrarlas no aumenta el contador de Inicio. Conserva el criterio de conexiones nuevas (activas y cuyo chat aún no se abrió). Inicio mantiene su límite de dos sesiones.

Nuevas conexiones usa presentación comprimida: avatar exterior 54 (48 en Inicio compacto), imagen 48 (42 compacto), separación horizontal 8, nombre a 4 de la foto y margen inferior 12 (8 compacto). Mantener área táctil mínima 44 y no recortar el contador.

En Nuevas conexiones, el título conserva área táctil 44, sin margen inferior de fila y con compensación visual de -8 antes de las fotos. Mantener padding superior 4 para no cortar el badge.

En Inicio, la cabecera de eventos muestra “Tus eventos” cuando hay eventos propios vigentes y “Eventos para vos” cuando no los hay y se muestran sugerencias o el estado vacío. Entre el título de Eventos/Tus desafíos y las tarjetas hay `spacing/1` (4); las filas no llevan chevron. Conservar el área táctil 44 y la separación entre tarjetas.

La comunidad Meditación reemplaza la denominación Meditación trascendental; normalizar los nombres anteriores y la variante trasendental para conservar las selecciones y asociaciones guardadas.

El botón Filtros de Descubrir comparte el diseño de Solicitudes y Comunidad: contorno secundario suave, superficie clara, radio 21, alto mínimo 48 y texto oscuro SemiBold con icono oscuro de 22. Mantener el contador de filtros activos.

El visor ampliado de fotos se inicializa por perfil y foto solicitada, evitando mostrar primero el índice de una apertura anterior. Desactivar fadeDuration de Android en la imagen ampliada y no remontarla solo por cambiar visible. Mantener AnimatedSheetModal y los gestos de zoom.

El visor de fotos mantiene una interfaz mínima: sin ayuda textual permanente, con cierre y contador discretos. Mostrar navegación inferior solo cuando hay más de una foto; conservar gestos y labels accesibles.

El visor ampliado usa AnimatedSheetModal inline y keepMounted dentro del modal del perfil, evitando apilar otro Modal nativo. Entrada y salida sin desplazamiento ni demora, con fundido corto de 120/100 ms, para evitar destellos y cambios de barras del sistema al abrir una foto.

Al abrir el perfil desde Descubrir, la foto entra a escala 1 sin zoom de 0,86 a 1. La medición inicial de altura se aplica directamente, sin animar el reajuste del viewport durante la entrada. Conservar la transición al desplegar detalles y los gestos del perfil.

En ProfileMediaImage, la miniatura y la imagen final comparten contentFit y esperan las dimensiones cuando hay fondo desenfocado. Evitar mostrar primero una miniatura recortada en cover y luego la foto en contain, que produce un salto breve.

Descubrir hidrata sus filtros guardados una sola vez por cuenta: los refetch posteriores al guardado no deben sobrescribir selecciones locales recientes. Abrir o cerrar Comunidad no borra la selección; únicamente cambiar una opción o Limpiar la modifica.

Los modales compartidos usan hardwareAccelerated en Android para componer fotos y capas animadas. UserProfileSheet mantiene photoHeight como Animated.Value estable por instancia, sin recrearlo cuando cambia la medición del viewport al abrir el modal.

Para fotos con bandas desenfocadas, ProfileMediaImage espera onDisplay del fondo antes de revelar la composición y notificar al perfil. Cargar ambas capas con la misma prioridad para evitar que el fondo llegue después de la foto horizontal. Si falla el fondo, permitir mostrar la foto sobre la superficie de respaldo.

Comunidad es el nuevo nombre de Camino: los datos del perfil siguen en spiritual_path y spiritual_path_details (y sus aliases camelCase), con prioridad sobre campos alternativos communities. Conservar rol, años y notas; no crear un perfil de comunidad separado ni perder selecciones anteriores.

En Descubrir, las opciones de comunidad se derivan de las personas disponibles tras aplicar los demás filtros y ocultamientos, antes de aplicar la comunidad seleccionada. No mostrar comunidades sin personas ni reducir las opciones a la comunidad ya elegida. Conservar Todos y los chips activos para poder quitar una selección que dejó de tener resultados.

En onboarding, la elección de comunidades aparece en el primer formulario, en el lugar que ocupaba Algo muy vos. El campo Algo muy vos, con descripción e ideas, ocupa el paso posterior que antes mostraba comunidades (practices), antes de identity. No intercambiar los pasos de identidad por esta modificación.

El onboarding usa cabeceras compactas en todos sus pasos: progreso de 44, padding superior 4, títulos 26–28/32–34 y decoraciones de 64–82 de alto. Empecemos por vos usa 28/32, logo 72×82 y saludo compacto. Reducir márgenes entre bloques a 8–14; opciones de al menos 52 y acciones secundarias de al menos 44, conservando inputs legibles y escalado accesible.

Tus comunidades usa título 22/28, decoración 44×48 y opciones a 6 de la cabecera, con separación 8 entre opciones. Sin margen superior adicional en el bloque.

Crear/editar evento permite elegir entre direcciones publicadas mediante AnimatedSheetModal con búsqueda, carga, error y vacío. Deduplicar direcciones, reutilizar coordenadas existentes y mantener entrada manual y validación de direcciones nuevas.

### Tag · tonos (`components/ui/Tag.tsx`, 1/12)
Tag informativo no interactivo con `tone` (Figma Tag · Tone): `info` (default) `feedback/info-bg` + texto `color/blue`; `neutral` `bg/subtle` + `text/secondary` (estados apagados, p. ej. "Cancelada"); `warning` `feedback/warning-bg` + `text/primary` (p. ej. "Pago pendiente"). Mismo padding `spacing/3`×`spacing/1`, pill y `text/label-medium` en los tres. El ícono opcional toma el color del texto.

### IconButton (`components/ui/IconButton.tsx`, 1/12)
Botón de solo ícono (Ionicons). Variante `subtle`: 44 × 44 (`touchTarget`), fondo `bg/subtle`, `radius/md`, ícono `iconSize.lg` en `icon/default`; deshabilitado con `opacity.disabled`. Requiere `accessibilityLabel`. Uso: cerrar el sheet de detalle de sesión (P4.15).

### Input (`components/ui/Input.tsx`, 1/12)
Campo de texto del DS (Figma Input): alto 48 (`componentSize.button.md`), padding X `spacing/4`, `radius/md`, borde 1 `border/default`, fondo `bg/surface`, texto `text/body` en `text/primary`, placeholder `text/secondary`. Variante `search`: lupa (`search`, `iconSize.md`, `text/secondary`) a la izquierda con gap `spacing/2` y, si se pasa `onClear` y hay texto, botón × de 44 a la derecha ("Limpiar búsqueda"). Acepta las props de `TextInput`; `style` es el del contenedor. Uso: buscador de Explorar (Clases y Sesiones).

### ThumbImage (`components/ui/ThumbImage.tsx`, 2/12)
Thumbnails: logo Vibes sobre `bg/subtle` mientras carga o si falla; inicial para facilitadores sin foto.

Miniatura con placeholder local precargado, sin shimmer: el logo de Vibes (`VIBES_LOGO` en `assets/branding/vibes-logo-palette.png`, el mismo asset de `BrandImagePlaceholder`) va al 58 % del lado del thumbnail (55–60 %, Layla 2/12) sobre `bg/subtle`. Es también el fallback si la foto falla (`onError`). La foto queda visible apenas hay URI; el crossfade de `motion.modal.sheetInOpacityDuration` (190) es una mejora si llega `onLoad` y no debe ocultarla. `onLoadStart` no pone la capa en 0 (en iOS ese evento puede repetirse después de un `onLoad` de caché y dejar solo el logo). Radio `radii.md` por defecto. Uso: NextUpCard (clases y sesiones con foto), `Photo` / `ActivityCard` de Explorar › Clases, y las cards de facilitador de Explorar › Sesiones.

`InitialThumb` (facilitador sin foto, Layla 2/12): misma geometría (`componentSize.cardThumb` 76 en NextUpCard, `radii.md`), fondo `bg/avatarInitials` (mustard 27 %), inicial en `text/heading` semibold y `text/primary`. No hay token `bodyLarge` en el DS; se usa `heading` (20 / 26, el semibold existente más cercano). Nunca el logo ni el ícono de calendario en una sesión sin foto.

### SegmentedControl compacto (`components/ui/SegmentedControl.tsx`, `variant="compact"`, 1/12)
Selector chico dentro de una fila, sin alto extra (Actividades P4). Pista `bg/subtle`; opción elegida `bg/surface` + `shadows.sm` (no `action/primary`). Texto: opciones de 28 (`componentSize.segmentedCompact.option`), pill, padding X `spacing/2`, `text/caption` (`text/primary` elegida, `text/secondary` sin elegir); pista pill con `inset`/`gap` `spacing/0.5` (2). Solo ícono (`iconOnly`): opciones 36 × 38, `radius/md`, ícono `iconSize.md` en `icon/default`, pista `radius/lg` con `inset` `spacing/0.75` (3); el label queda como label accesible. Touch target 44 por hitSlop vertical. Uso: Mes | Semana del calendario y lista | calendario de Mis actividades.

### Skeletons (`components/ui/Skeleton.tsx`, 25/11)
Carga inicial de listas y cards: bloques `text/secondary` con `opacity.soft` que reservan la geometría real (`SkeletonGroup` con un único label "Cargando …" y `busy`, `CardRowSkeleton`, `SkeletonLine`, `SkeletonPill`, `SkeletonChips`, `SkeletonBlock`). Un refetch conserva las tarjetas visibles. No usar spinners de sección ni textos "Cargando…" visibles.

### SectionHeader (`components/ui/SectionHeader.tsx`, 30/10)
Título de sección en `textStyles.heading` (`text/primary`). Con `onPress` se vuelve link de sección ("ver todo"): toda la fila es tocable (touch target 44 por hitSlop, sin inflar la fila), role `link`, label `Ver <título>` (sobrescribible) y chevron `chevron-forward` de 20 (`iconSize.md`) en el token nuevo `icon/accent` (mustard). Los chevrons dentro de cards siguen en `icon/muted`. Con `action` (25/11; sin subrayado desde 1/12) aparece a la derecha una acción, sin convertir el título en link y sin combinarse con `onPress`: texto en variante `action` (`text/label`, sin subrayado), o un ícono (`action.icon`, `iconSize.lg` en `icon/default`, área táctil 44), role `button`. El margen inferior lo pone la pantalla (12 al primer card). Uso: Home (Eventos para vos, Tus desafíos, Personas con tu vibe) y ConnectionStrip (Nuevas conexiones).

### TabBarItem (`components/CustomTabBar.tsx`, restaurado 2/11)
La barra ocupa todo el ancho y conserva el safe area inferior. Restaurar la burbuja elevada de 48 para la pestaña seleccionada, con transición horizontal y acentos intercalados (Inicio coral). Las pestañas no seleccionadas muestran icono y label compacto. La guía FTUX sigue la geometría de la burbuja mediante TAB_FLOATING_BUTTON_SIZE y TAB_FLOATING_TOP. Se reemplaza la variante pill 48×28 por pedido del usuario.

Tokens (2/11, mismo look): burbuja `componentSize.tabBubble` (48), separación desde el borde superior de la barra `componentSize.tabBubbleRise` (6), halo `componentSize.tabBubbleHalo` (56) con `opacity.halo` (0.34) y sombra `glow.tab` (geometría de `shadows.md`, color del acento del tab), anillo FTUX `componentSize.tabFtuxRing` (66, borde 3, `base.mustard` sobre `bg/surface`), badge de no leídos en `componentSize.tabBadgeOffset` (top −7, right −13). Acentos por tab con `colors.base.coral` / `blue` / `mustard`; íconos y label en `text/primary` / `text/secondary`, fondo `bg/screen`. Íconos: activo `iconSize.lg` (24) con `strokeWidth.active` (2.25), resto `iconSize.lg` con `strokeWidth.default` (2.05). Pressed: `opacity.pressed`. Animación en `motion.tabBar`: `bubbleDuration` 520, `iconInDuration` 360, `ftuxRingInDuration` 240, `selectedRise` −18, `selectedScale` 0.84, `iconInOffsetY` 12, `iconInScale` 0.76. `lint:ds` falla si `CustomTabBar.tsx` o `tabBarLayout.ts` vuelven a usar `vibesTheme.*`. Se eliminó `componentSize.tabIndicator` (pill 48×28) sin usos.

### Miniaturas de cards (`componentSize.cardThumb*`, 30/10)
`componentSize.cardThumb` = 76 (cuadrada, desafíos) y `componentSize.cardThumbWide` = 112×76 (eventos), con `radii.md` (12) para la media interna. Foto del facilitador en sesiones (card de Explorar › Sesiones, sheet y detalle de sesión, SessionCard): `componentSize.facilitatorPhoto` = 64 con `radii.md` (Layla 1/12). Uso: HomeOverview (cards de desafío y evento), placeholders de Home y ChallengeFeedCard.

### PersonCard (`components/ui/PersonCard.tsx`, 30/10)
Card chica de persona para carruseles: ancho y foto `componentSize.personCard` (96), `radii.lg`, borde 1 `border/default`, fondo `bg/surface`, padding `spacing/2`. Nombre `textStyles.subtitle` (1 línea), tag opcional `textStyles.micro` `text/secondary` (2 líneas). Toda la card es tocable (>44), role button con label `Ver perfil de <nombre>`, pressed `opacity.pressed`. `blurred` desenfoca la foto (`componentSize.personCardBlur`). Uso: Home "Personas con tu vibe".

### Card compacta (`cardStyles.paddingCompact`, 30/10)
Para cards-fila con miniatura (Home: desafíos y eventos): padding vertical `spacing/3` (12) y horizontal `spacing/4` (16). El resto de las cards usa `cardStyles.padding` (16).

### Títulos de sección en sheets de filtros (30/10)
En los sheets de Filtros (Descubrir e Inicio) los títulos de sección (Género, Edad, Distancia, Nacionalidad…) usan `textStyles.subtitle` (16/22 semibold, `text/primary`), por debajo del título del sheet. `RangeSlider` acepta `labelStyle="section"` para usar ese estilo (por defecto `textStyles.title`) y `hideUnlimitedUpper` para no repetir "Sin límite" abajo cuando no hay máximo (el botón de arriba ya lo muestra y resetea).

Inicio carga su contenido después de navegar: reservar dos filas compactas de eventos y tres de desafíos mediante skeletons con la geometría de las tarjetas reales y secondaryText con opacidad. Cada sección reemplaza sus placeholders al resolver su consulta; los refetch con datos conservan las tarjetas visibles. La apertura solo espera sesión, validación de cuenta, perfil para onboarding y actualización obligatoria, con comprobaciones independientes en paralelo y tiempos acotados.

Personas con tu vibe reserva seis PersonCardSkeleton con la geometría de PersonCard durante la consulta inicial. Al llegar los perfiles muestra sus textos y reemplaza el skeleton de cada foto independientemente al terminar de cargar (o mostrar su fallback). Sin spinner global ni espera por la última imagen; conservar las tarjetas durante refetch.

Las miniaturas progresivas de Personas con tu vibe usan cover sin composición de fondo desenfocado, para revelar cada foto en cuanto se muestre su propia imagen. Su identidad de caché ignora la rotación del token firmado, evitando reactivar el skeleton por una renovación de URL.

Eventos ofrece accesos Calendario y Mapa sobre el listado, conservando todos los filtros activos. Ambas vistas usan AnimatedSheetModal y ScreenContainer. Calendario marca días con eventos, permite cambiar de mes y lista las ocurrencias del día, incluyendo las fechas recurrentes guardadas. Mapa permite zoom/desplazamiento y abrir eventos desde puntos; excluye online y coordenadas inválidas, informa cuántos eventos no tienen punto y conserva una lista accesible. No solicitar ubicación del usuario. Marcadores mostaza con borde y texto oscuro; atribución cartográfica visible.

Las filas del día seleccionado en Calendario y del Mapa de eventos muestran una miniatura cuadrada cardThumb (76), con caché de MediaImage, junto al título, horario y lugar. Conservar fallback cuando no hay imagen y toda la fila como acceso al detalle.

Calendario y Mapa de eventos muestran BackButton de 44×44 arriba a la izquierda, con label Volver a eventos; permanece fuera del contenido desplazable y cierra la vista conservando el listado y sus filtros.

Calendario y Mapa se presentan como sheet de pantalla completa con safe area superior e inferior. La cabecera fija muestra flecha y texto Volver para hacer explícita la salida. Calendario usa título Tu próximo encuentro, mes/año y acción Hoy; cada día ocupa una celda de al menos 54 y un círculo de 44. Hoy tiene contorno azul, selección mostaza con texto oscuro y puntos de eventos oscuros. Conservar navegación entre meses y miniaturas del día elegido.

En Calendario, los días con eventos a los que la persona ya se anotó usan superficie azul suave y tilde oscura sobre badge coral. Mantener la tilde sobre el día seleccionado mostaza y explicarla con leyenda y label accesible. Las filas correspondientes indican Ya estás anotado; derivar el estado de las membresías reales de eventos.

La cabecera de Calendario y Mapa usa BackButton a la izquierda, título centrado y espacio de 44 a la derecha para centrarlo respecto a la pantalla. Mantener la cabecera fija y el safe area superior. Este formato reemplaza la cabecera con texto Volver.

Mapa abre con todos los eventos vigentes sin heredar los filtros del listado. Incluye búsqueda por nombre/lugar, Mis eventos, Gratis, Próximos 7 días y tipos presentes en el feed, con selección visible y Limpiar. Los resultados sin coordenadas permanecen accesibles en la lista bajo el mapa; los online no generan marcadores.

En sheets de pantalla completa dentro de un Modal nativo en iOS, SafeAreaView puede recibir insets en cero. Calendario y Mapa leen useSafeAreaInsets desde el proveedor padre y aplican padding explícito en los cuatro lados, sumando el espaciado del DS en los laterales. Usar ScreenContainer con edges vacíos en ese caso para no duplicar los insets; Android conserva los edges nativos. No sustituir el inset superior por una altura fija de barra de estado.

### Clases: controles y accesibilidad (2/11)

Clases usa exclusivamente tokens semánticos y presets compartidos: `buttonStyle`/`buttonLabel` para primario mostaza y secundario contorneado, `chipStyles` para filtros, `Typography` para texto. `LearningUI.Button` adapta esos presets sin añadir tamaños ni tipografías. Los enlaces Ver perfil/Ver lugar son filas con texto flexible y ChevronRight independiente (nunca flechas escritas dentro de labels). Perfil corresponde a una ficha interna; las referencias de lugar abren su detalle con Ver lugar y no inventan un perfil.

Las solicitudes y la acción Alumnos y asistencia viven en `LearningActionDock`, fuera del scroll, dentro de `LearningDockHost`; reservar el safe area inferior. El contenido sigue desplazándose sin quedar cubierto. En detalles de lugares sin perfil, Contactar al organizador se alinea al final del contenido, después de dirección, mapa y descripción. Los selectores de mes usan filas de al menos 48 y separación `spacing/3`.

Las invitaciones compartidas usan `KeyboardSheetModal`, que mide el solapamiento real del teclado; la lista mantiene taps y scroll para elegir resultados con el teclado visible. Clases filtra por localidades (ciudad/barrio), nunca por direcciones completas. Fecha de encuentro usa calendario con rango desde/hasta, extremos seleccionados y rango suave; los filtros combinan modalidad, localidad y fechas.

El badge new de Clases usa mostaza y texto oscuro, separado del contador de chats, tanto en la pestaña inactiva como en la burbuja activa. El override `EXPO_PUBLIC_LOCAL_CLASSES=true` funciona únicamente con `__DEV__`: habilita la vista local y no cambia Firebase ni permisos del servidor.

### Regla de reutilización

Para cada pantalla se elige un rol existente de tipografía y un componente/preset existente. Si falta una variante, documentar su geometría, estados y alcance aquí antes de reutilizarla; no agregar overrides aislados. `AGENTS.md` referencia esta norma y `npm run lint:ds` verifica estilos fuera de tokens. Las diferencias heredadas se corrigen en los elementos afectados por cada cambio.

### Detalle de actividad de Clases (2/11)

`LearningDetailParts` comparte la composición de clases internas y referencias: imagen 3:2 a todo el ancho, radio xl, etiqueta de práctica/modalidad sobre superficie informativa suave, título display y horario en bloque sutil con icono de reloj. Cabecera Actividad con BackButton y compartir (sin agregar guardados ficticios). Las filas de profesores usan Avatar md, nombre subtitle y Ver perfil con chevron independiente; si no existe perfil interno, mostrar solo los datos reales sin enlace. El lugar se agrupa en una superficie suave con nombre, dirección, acceso al detalle y mapa con Cómo llegar. Reservas y asistencia permanecen en el dock existente; se conservan fechas, confirmaciones e invitaciones.

Esta composición reemplaza en el detalle externo la regla anterior de colocar el nombre de la clase en la cabecera: ahora el título aparece debajo de la fotografía, dentro de LearningHero. No modificar las fotos originales ni introducir colores de la referencia; utilizar tokens semánticos de Vibes. Los títulos, cuerpos y botones conservan los roles del sistema.

Programa y encuentros usa LearningSchedule debajo de los horarios de Sobre el encuentro y arriba de la price card. En el detalle muestra la sección Próximos encuentros con hasta tres chips (`learningSchedulePreview.preview`) en la zona horaria de la clase, en formato «Vie 4 dic · 19:30», con los estilos de Chip del sistema (sin acción ni estado pressed hasta definir qué ocurre al tocarlos). Si no caben, la fila hace scroll horizontal y asoma el borde del siguiente chip. Con una sola fecha hay un solo chip; con más de tres aparece el enlace Ver todos › (variante action, color accent), que abre el sheet Programa y encuentros; con cero fechas futuras la sección se oculta. El encuentro en curso lleva la marca En curso (badge mostaza suave) y el chip del encuentro vigente o próximo se distingue con el estado selected del Chip. Dentro del sheet, lista única de filas compactas con fecha a la izquierda, horario de inicio/fin en la zona de la clase y badge Próximo mostaza suave. En curso se distingue de Próximo. Las opciones para participar quedan después del programa. La portada de LearningHero usa relación 1,85 para mantener compacto el detalle.

En el detalle de actividad, Editar actividad se encuentra en un menú de tres puntos al extremo derecho de la cabecera. El menú solo aparece cuando managed_ids incluye al organizador; reutilizar AnimatedSheetModal y conservar las restricciones de estado y la autorización del servidor. Eliminar el enlace de edición al pie del detalle. Compartir conserva su acceso independiente.

Programa y encuentros se abre desde Ver todos › en un AnimatedSheetModal cuando hay más de tres encuentros vigentes. El detalle conserva la mini lista de chips; las fechas completas, estados y la expansión de la lista quedan dentro del modal con cierre fijo, scroll y safe area inferior.

Solicitar reserva en el detalle de Clases abre la ruta LearningReservation con el ID de la clase. Esa pantalla usa Page/ScreenContainer, título de clase, modalidad Clase suelta/Plan mensual, mes, frecuencia o fecha con horario, resumen de fechas y confirmación fija al pie. El detalle ya no muestra los selectores de reserva. Resolver las fechas desde los datos reales al entrar; conservar las solicitudes existentes, confirmación pendiente y acceso al chat. El flujo mantiene sin cobros hasta que se defina explícitamente la integración de pagos.

Próximos encuentros excluye todas las sesiones cuya hora de finalización ya pasó, tanto del resumen como de Ver todos. Conservar las sesiones en curso hasta su finalización y ocultar el acceso si no quedan sesiones vigentes; no incluir el último encuentro pasado.

El bloque de lugar del detalle de Clases es compacto: nombre/dirección en superficie sutil y Cómo llegar separado por un borde, abriendo el mapa externo sin miniatura incrustada. Sobre el encuentro usa título title, cuerpo body y filas con iconos para horarios/ingreso explícitos en la descripción. No inventar datos. El precio informativo usa display sobre mostaza suave, moneda/unidad y cupos solo cuando se conocen. Invitar a alguien usa el preset ghost (sin borde ni fondo) con ícono y etiqueta en text/icon accent. Solicitar reserva es el único botón accent de la pantalla, en la barra fija. Mantener la solicitud en su ruta separada y sin cobros.

La tarjeta de lugar de Clases vuelve a incluir una miniatura de mapa de 96 de alto entre la dirección y Cómo llegar. Usar ClassLocationMap compact sin duplicar el pie del mapa; conservar la acción de direcciones y el fallback si no carga la imagen.

El toque sobre la foto principal del perfil no abre el visor ampliado. El zoom se ofrece únicamente en las fotos del perfil completo después de Ver más/deslizar hacia arriba. Conservar navegación entre fotos y gestos de conectar/pasar; cerrar el visor al salir del detalle. No anunciar acciones de ampliación en la foto principal.

El toque breve sin desplazamiento en la foto principal del perfil avanza a la siguiente imagen y vuelve a la primera después de la última. No abre zoom ni ejecuta conectar/pasar; conservar los gestos de navegación y las acciones accesibles de siguiente/anterior. El zoom sigue disponible únicamente dentro del perfil completo.

### Actividades · Prototipo 4 (`screens/ClassesHub.tsx`, 1/12)
La pestaña de clases es un solo tab sin pestañas internas. El título grande (`text/display`) es el selector "Mis actividades ⌄" / "Explorar ⌄" (chevron `iconSize.lg`, centrado verticalmente con el cuerpo de la letra —misma altura `fontSize`, también al achicarse a 28—; `alignItems: "center"`, sin offsets): a 360 el toggle lista/calendario se queda a la derecha y el título se achica hasta `componentSize.displayTitleMin` (28) antes de cortar (nunca "Mis rese…"). Abre un menú chico (`bg/surface`, `radius/lg`, padding `spacing/2`, `shadows.md`, 280 de ancho) sobre el scrim, con `AnimatedSheetModal`: ítems con ícono 24, `text/subtitle` + subtítulo `text/caption` secondary, elegido con `bg/selected` y check. Punto coral de 10 junto al título cuando hay algo para confirmar o pagar. Abre en Mis actividades si la persona reservó alguna vez (aunque haya cancelado) y en Explorar si nunca reservó; "reservó alguna vez" se guarda por usuario.

Mis actividades: toggle lista | calendario (SegmentedControl compacto) a la derecha del título; la app recuerda la vista y Mes/Semana por usuario. Lista: Banner warning si hay algo para confirmar o pagar, "Tu próxima actividad" (card con borde 1 `border/default`, el mismo de las otras cards, sin naranja; miniatura 76 `radii.md` con `ThumbImage` —logo de Vibes mientras carga o si falla—; en sesiones, foto del facilitador en cover, o `InitialThumb` si no hay foto, nunca el ícono de calendario; orden: "En 2 h" en `text/accent` —único acento naranja de la card—, título, fecha/hora, el nombre del facilitador en `text/body-small` secondary a 1 línea con elipsis, y debajo lugar/dirección; si hay lugar o dirección, una fila tocable de al menos `touchTarget` (44) con ícono `location-outline` a la izquierda, el texto en `text/secondary` (el mismo de la línea del facilitador) con subrayado sutil y chevron `icon/muted` a la derecha (pressed con `opacity.pressed`; `accessibilityLabel` "Cómo llegar a {dirección}", `accessibilityRole` button; abre mapas como antes); si no hay ubicación (sesión online) la fila se oculta. Debajo, un único "Ver detalle" secondary/sm a ancho completo, pill) y el resto agrupado por día de Buenos Aires (`text/label` secondary). BookingRow: hora `text/label` + duración `text/caption`, regla 1 × 44 `border/subtle`, título `text/subtitle`, detalle `text/body-small` secondary (en sesiones, precedido por el `Avatar` del facilitador de `iconSize.md`; placeholder si no hay foto; el nombre del facilitador a 1 línea y el lugar en su propia línea, hasta 2 líneas y recién ahí elipsis), Tags de tipo (Clase / Sesión, `info`) y estado (Cancelada `neutral`, Pago pendiente `warning`, Te toca confirmar / Lista de espera / Pendiente de confirmación `info`) y chevron `icon/muted`. Canceladas: título tachado y gris. Calendario: fila con el mes o la semana (`text/heading`), Mes | Semana y flechas 32 en `bg/subtle` (gap `spacing/1.5`; las flechas no se mueven; el mes va completo cuando entra —"Diciembre 2026" entra a 390— y la forma corta "Dic 2026" solo si no entra, siempre en una línea y sin cortar; último recurso `adjustsFontSizeToFit` con `minimumFontScale` 0,8); grilla L–D con celdas de 46 (`radius/md`; hoy con `border/default` y contraste completo aunque sea de otro mes, elegido con `bg/selected` + `border/selected`, otros meses con `opacity.disabled`), puntos de 6 por día (uno por tipo de reserva, máximo 4, en el orden de la leyenda) y leyenda (Clase mustard, Sesión azul, Requiere acción coral, Cancelada `text/secondary`). Día sin reservas: card con "Buscar actividades para ese día"; semana sin reservas: card con "Explorar actividades de esta semana" (ambos abren Explorar con ese rango). Vacíos: EmptyState (IconCircle lg, `text/heading`, `text/body` secondary, botón primary md) con "Explorar actividades"; sin próximas suma "Anteriores · Ver historial"; nunca reservó suma "Para arrancar · Ver todo".

El acceso Mis clases abre LearningStudentScreen: resumen Tu próxima práctica, tabs Agenda/Mis actividades/Historial y fechas reales por día. Distinguir reserva confirmada y solicitud pendiente, conservar estados del backend y no convertir solicitudes en confirmaciones. Cancelar solicitud confirma que se cancelan todas sus fechas. No mostrar packs, créditos ni lista de espera inventados cuando el contrato aún no los ofrece; mantener sin cobros.

El nuevo modo alumno del portal se activa con el flag remoto `clases` y usa el contrato portal_student de vibes-web. Reservar, Mis actividades, Historial, Mis packs, Rutinas y Avisos reutilizan Page, Chips, Button y tokens. Distinguir confirmada/espera/cancelada, mostrar plazos y consentimiento explícito para espera y WhatsApp. No mostrar cupos libres calculados con datos incompletos ni compras móviles; saldo incluye solo packs acreditados y vigentes. Conservar el acceso al flujo anterior. Contrato y activación: docs/learning-student-contract.md.

Explorar (P4.4 / P4.13, 1/12): búsqueda = `<Input variant="search">` del DS. En Clases, a la derecha el botón Filtros (44, `bg/subtle`, `radius/lg`, ícono `options-outline` 24) abre el sheet de filtros existente. Debajo, el grupo Filtros (gap `spacing/3`): `SegmentedControl` principal Clases / Sesiones (solo con los dos flags) y chips ("Todas las prácticas" / "Todas las especialidades"). Clases: "Esta semana" (`SectionHeader` con acción "Ver todo"; 4 `ActivityCard compact` ordenadas por el próximo encuentro de los próximos 7 días) y "Más clases" (el resto y el catálogo externo); con un rango de fechas, "Resultados" sin recorte. Mis clases, Lugares y las cards de caminos no se muestran en el Explorar nuevo (P4.4, confirmado por Agus 2/12): las reservas viven en Mis actividades, y los caminos siguen en Descubrir y Eventos. El botón + Crear clase se mantiene a la derecha del título cuando el flag de gestión docente está activo. Sesiones: card de facilitador con borde `border/default`, foto `componentSize.facilitatorPhoto` (64) `radius/md`, nombre `text/subtitle`, prácticas y lugar (Ionicons `location-outline` 16) en `text/body-small` secondary y "Ver disponibilidad" `text/label` + chevron 20. Las miniaturas de `ActivityCard` / `Photo` y de las cards de facilitador usan `ThumbImage` (logo de Vibes local mientras carga o si falla).

Detalle de sesión (P4.15, `components/sessions/SessionSheet.tsx`): desde Mis actividades, o desde Home › Próximas actividades (navega a `ClassesTab` con `section: "mine"` y `sessionId`), tocar una sesión abre el mismo bottom sheet (`AnimatedSheetModal`, `bg/surface`, radios superiores `xl`, padding X `spacing/6`, arriba `spacing/3`, abajo `spacing/8` o el safe area, handle 40 × 4 `border/default`, máx. 85 % del alto). Título `text/title` + `IconButton` subtle "Cerrar". El resumen lo comparte `SessionSummary` (foto, facilitador, fecha/horario, lugar y `Tag` de estado). Si el estado es "Pago pendiente", el tag abre un modal "Información del pago" con las condiciones de Mercado Pago, el vencimiento de la retención si hay hold, y la nota de que no hay reintegro automático. Pago: card `border/default` con "Pago" (`text/label` secondary), total `text/body`, "Pagar" primary md a todo el ancho y la nota en `text/caption` secondary. Si el facilitador la agendó: Banner warning con "Confirmar sesión" (primary) y "Rechazar" (secondary). "Escribir por WhatsApp" secondary md y "Cancelar sesión" ghost md. La confirmación de cancelar / rechazar va dentro del mismo sheet (card con destructive + ghost "Volver"), sin abrir otro modal encima. Las reglas de pago y estados son las de `src/sessions/sessions.ts`; `SessionDetail` sigue para deep links, la vuelta del checkout y el historial (solo lectura).

### Actividades: clases y sesiones

La pestaña `ClassesTab` de la bottom bar se llama siempre `Actividades` (Agus, 3/12), sin depender de los flags `clases` / `sesiones`. Desde el Prototipo 4 (1/12), Mis actividades ya no es un botón con sheet en la cabecera: es una de las dos vistas del título (ver "Actividades · Prototipo 4"), y en Explorar, por ahora, solo se muestran las clases: no hay selector Clases / Sesiones ni lista de sesiones (Agus, 3/12). `MyReservationsSheet` y `SessionCard` en Mis actividades quedan reemplazados por `MyReservations` (BookingRow / calendario) y `SessionSheet`. Al abrir un detalle desde el sheet, primero se cierra y se navega en `onClosed`. Si el detalle es una sesión, el atrás (cabecera, gesto o hardware) vuelve a abrir Mis actividades (`ClassesTab`, `section: "mine"`) y no se muestra el botón "Ver mis actividades". A la derecha de los títulos Sesiones y Clases, un botón de ícono `time-outline` (44, `iconSize.lg`, `icon/default`, label "Ver historial de sesiones/clases") abre el historial correspondiente; las canceladas llevan un `Tag`. El detalle de una reserva de clase (`ClassBookingDetail`) sigue la misma estructura que el de sesión (card con título, fecha y estado, cancelación en `AnimatedSheetModal`). El título de la sesión en `SessionDetail` va solo en la cabecera (con "Sesión" de fallback mientras carga o si falta); si es largo, se recorta a dos líneas. La miniatura del facilitador (`useOrganizerProfilePhoto` + `Avatar` con `componentSize.facilitatorPhoto` y `radii.md`, igual que en SessionCard) va en el panel de datos, junto al nombre, la fecha, el lugar y el estado. Tras confirmar una cancelación se cierra la confirmación y se espera `onClosed` antes de volver a Mis actividades; no navegar ni presentar otro modal mientras el anterior sigue cerrándose. La lista se refresca. El error al abrir el pago se muestra en `action/destructive`. Las tarjetas de sesión (`components/sessions/SessionCard`) usan `cardStyles.base` y pasan a `cardStyles.accent` cuando el alumno tiene que confirmar o pagar; el estado va en una pastilla `feedback.infoBg` / `feedback.warningBg`. Incluyen la miniatura del facilitador (`useOrganizerProfilePhoto` + `Avatar` con `componentSize.facilitatorPhoto` y `radii.md`). Selección de servicio, duración, día y horario con `Chips`; con un solo servicio, su nombre se muestra como `Tag` (no interactivo). Debajo, "¿Ninguno de estos horarios te sirve?" va como contenido plano (sin card ni borde) con la acción "Consultar por horarios fuera de turno" en la variante `action` y WhatsApp como secundario. Las cargas iniciales (lista de facilitadores, perfil, disponibilidad, precio, Mis actividades, detalle de sesión, agenda y encuentros de Clases) usan skeletons; confirmaciones y cancelaciones en `AnimatedSheetModal` con botón primario + secundario. El pago al reservar siempre dice "A coordinar con el facilitador." En Home, "Próximas actividades" (`SectionHeader`, aviso `cardStyles.accent` si hay sesiones para confirmar o pagar, y filas de clase/sesión al estilo compacto de desafíos, sin chevron ni rótulo "Próxima sesión") solo aparece con flags y datos. En las filas, el título de la actividad va arriba (`text/subtitle`) y, si hay, el nombre del facilitador debajo (`text/body-small` secondary, 1 línea con elipsis); si no hay facilitador, esa línea no se muestra. En la fila de sesión se conserva la miniatura del facilitador (`learning_profiles`, placeholder de `Avatar` si no hay) y no se agrega otra foto; "Pago pendiente" sigue en un `Tag` solo si corresponde. En la fila de clase se conserva el ícono de calendario, sin foto extra; el nombre sale de `organizer_name` de la actividad de estudio. Tocar una sesión abre el mismo `SessionSheet` de Mis actividades (`ClassesTab`, `section: "mine"` + `sessionId`); no se abre `SessionDetail`. Las clases siguen yendo a `ClassBookingDetail`. La gestión docente vive en el portal: las pantallas de edición quedan detrás de `EXPO_PUBLIC_APP_TEACHER_MANAGEMENT`.

### Respuestas de selección única sin valor inicial

`components/ui/RadioOption.tsx` reutiliza `optionCardStyles`: ancho completo, alto mínimo `componentSize.optionCard`, radio `lg`, padding horizontal `spacing/4`, vertical `spacing/3` y separación `spacing/3`. Texto `subtitle` oscuro, borde `border/default` y fondo `bg/surface`; seleccionado usa `bg/selected` y `border/selected`. El indicador `iconSize.md` en `icon/default` muestra un círculo vacío o marcado; la selección no depende solo del color. Rol radio con estado checked y disabled; opacidad de presión y deshabilitado del DS.

La pregunta de servicio de Vibi presenta Sí y Todavía no en filas separadas por `spacing/2`, sin selección inicial salvo una respuesta guardada. Guardar requiere una respuesta explícita; Ahora no cierra sin guardar.

### Detalle de sesiones · propuesta Vibes (2/12)
El sheet y la pantalla de detalle comparten `SessionSummary`: foto panorámica en proporción 2:1 (`componentSize.sessionDetailPhotoRatio`), sin deformación, placeholder de marca si falta o falla. Nombre y Tag de estado debajo; fecha y horario separados, ubicación opcional, iconos sobre superficie azul suave. La imagen conserva sus colores naturales. El bloque de pago usa `cardStyles.accent` cuando hay que pagar, total destacado y botón `primary` oscuro (`action/primary`, texto `text/on-dark`) “Pagar con Mercado Pago”. `LearningUI.Button primary` expone este preset para el detalle. Cancelar es un enlace subrayado sin card. Mantener todos los estados, vencimiento, errores y confirmación de cancelación.

En el detalle de sesiones, el Tag “Pago pendiente” es un botón con área mínima `touchTarget` e icono informativo. Abre `AnimatedSheetModal` con la explicación de Mercado Pago, retención del horario cuando corresponde y condiciones de reintegro; cierre accesible y botón primario “Entendido”. Estos textos no se repiten debajo del botón de pago.
