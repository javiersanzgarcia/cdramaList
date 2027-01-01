# CdramaList

PWA para reunir las partes de una historia de YouTube, guardar el progreso y verlas dentro de la app con el reproductor embebido de YouTube.

**Demo:** <https://javiersanzgarcia.github.io/cdramaList/>

## Novedades de la 1.40.12

- **Imports agrupados y comentarios reducidos.** Todos los archivos ordenan los imports en externos, internos, tipos y estilos; se eliminan los bloques JSDoc y comentarios no imprescindibles del código y de la configuración.

## Novedades de la 1.40.11

- **Casts evitables eliminados.** `getSyncBase` valida y normaliza el snapshot con los tipos compartidos en lugar de castear; `upcomingEpisodes` y `searchYouTubeVideos` estrechan los tipos antes de usar `publishedAt` y `videoId`.

## Novedades de la 1.40.10

- **Gestión de foco en modales y diálogos.** Nuevo hook `useDialogFocus` con foco inicial, trampa de `Tab` y restauración del foco previo, aplicado a `SeriesSheet`, `AddSeriesSheet`, `PlayerSheet`, `TagManagerSheet`, `CollectionManagerSheet`, `AccountSheet`, `BackupPassphraseDialog` y al lightbox de `SeriesCover`.

## Novedades de la 1.40.9

- **Textos de UI movidos a i18n.** `CandidateCard`, `SettingsInstallCard`, `AccountSyncSection`, `useDriveSync` y `seriesUpdateSemantic` usan ahora las claves compartidas de `src/i18n/es.json`; se añade la clave `sync.auto_merged` para el aviso de combinación automática.

## Novedades de la 1.40.8

- **Un icono por archivo.** Los 40 iconos de `components/icons` pasan a vivir en archivos individuales y `Icons.tsx` queda como barrel de exportaciones, manteniendo las mismas importaciones.

## Novedades de la 1.40.7

- **Retornos tipados en hooks y servicios.** `useLibraryState`, `useBusyGuard`, `useAppController`, `useAppRefreshState`, `useInstallPrompt`, `useSheet`, `useAppOverlaysState`, `useTagActions`, `useSeriesActions`, `useAddSeriesDraft`, `useFavoritesRefresh`, `useDriveAuth`, `useYouTubeConfiguration`, `buildShareableSeries` y `revokeGoogleToken` declaran ahora su tipo de retorno explícito.

## Novedades de la 1.40.6

- **Lógica extraída a hooks.** `PlayerSheet`, `SeriesSheet`, `SettingsDataCard`, `SettingsApiKeyCard`, `ContinueWatchingRow` y `SeriesCover` delegan estado y efectos en hooks propios (`usePlayerSheet`, `useSeriesSheet`, `useSettingsDataCard`, `useSettingsApiKey`, `useHorizontalWheelScroll`, `useSeriesCover`), sin cambios de comportamiento.

## Novedades de la 1.40.5

- **Componentes grandes divididos en subcomponentes.** `ListView`, `SeriesPartsList`, `SeriesRefreshPanel`, `SeriesSheet`, `PlayerSheet` y `SettingsDataCard` pasan a estar por debajo de 300 líneas extrayendo piezas reutilizables, sin cambios de comportamiento.

## Novedades de la 1.40.4

- **Agente React definido para OpenCode.** Se añade `.opencode/agents/react-developer.md` para poder usar la guía de desarrollo React + TypeScript como agente de OpenCode.

## Novedades de la 1.40.3

- **Sincronización más estable en móvil tras recargar la app.** La base de la última sincronización (series, etiquetas y colecciones) se guarda en local para que el merge automático funcione también después de cerrar o recargar la PWA. Esto evita mezclas incorrectas cuando se sincroniza desde un dispositivo que había quedado con una sesión antigua.

## Novedades de la 1.40.2

- **Menos conflictos de sincronización en móvil.** Cuando el dispositivo local y Google Drive han cambiado a la vez, la app combina los cambios automáticamente (series, etiquetas y colecciones) en lugar de bloquear la sincronización con un conflicto manual. El mensaje de sincronización indica cuándo se ha hecho esa combinación.

## Novedades de la 1.40.1

- **Corregidos los errores en la revisión masiva de favoritas.** El Worker proxy ahora admite `commentThreads` y `channelSections` (antes devolvía «Petición no válida» a esas llamadas) y eleva su límite interno a 600 peticiones por IP y minuto. La app espacia las series de un lote 250 ms y reintenta automáticamente las respuestas 429/503 transitorias respetando `Retry-After`, sin confundirlas con el agotamiento de cuota diaria. **Importante:** hay que redesplegar `cloudflare/youtube-proxy` para que el Worker aplicue los nuevos endpoints y límite.

## Novedades de la 1.40.0

- **Sugerencias más útiles y colapsables.** Las sugerencias priorizan las series pendientes con varios capítulos por encima de las de un solo vídeo (y luego por afinidad de etiquetas), y el bloque se puede colapsar/expandir pulsando su cabecera; al colapsarlo, esas series pasan a mostrarse en el listado general sin desaparecer.

## Novedades de la 1.39.4

- **Etiqueta «Completada» en la ficha de serie.** Se recupera la etiqueta de texto anterior encima del título en lugar del icono de check, que se mantiene en las tarjetas de la biblioteca.

## Novedades de la 1.39.3

- **Eliminada la búsqueda por icono/emoji.** Ya no se extrae ni compara ninguna firma de emojis ni se bonifica por símbolos compartidos: los candidatos se detectan por enlaces del comentario principal, por marcador de temporada (`Season N` / `Temporada N`) en el mismo canal con numeración plausible, o por similitud de título/descripción y lista de reproducción. Tampoco se usa la duración parecida como motivo de inclusión.

## Novedades de la 1.39.2

- **Menos candidatos sin relación del mismo canal.** La firma de emojis se toma solo de los títulos de la serie (ya no de las descripciones, que suelen repetir emojis de plantilla) y solo propone continuaciones con marcador `Season N` y numeración plausible, dejando de usar la duración parecida como motivo de inclusión. El bonus de firma se aplica únicamente a candidatos aceptados o enlazados desde el comentario, sin inflar el análisis semántico; los enlaces del comentario se limitan a 5 y se filtran al mismo canal o a vídeos con marcador de temporada, y la continuación por número siguiente exige también fecha posterior.

## Novedades de la 1.39.1

- **Duración visible en los candidatos.** Se completa la duración de los candidatos que llegaran sin ella con una única petición `videos.list` (1 unidad por tanda, con caché), y se muestra en una etiqueta separada que no se recorta junto al nombre del canal, además del badge sobre la miniatura con mejor contraste.

## Novedades de la 1.39.0

- **Detección de temporadas por comentario y firma.** Se lee el comentario principal de hasta 2 vídeos conocidos (`commentThreads.list`, 1 unidad cada uno y con caché) para extraer enlaces a otras temporadas, y se refuerza el ranking con la firma de la serie (mismo canal + emoji compartido + marcador `Season N` + duración similar). Permite proponer automáticamente segundas partes con títulos completamente distintos, sin gastar `search.list`.

## Novedades de la 1.38.2

- **Contraste del icono de completada.** Fondo verde sólido (`success-deep`) con el check en blanco, tanto en la ficha como en las tarjetas.
- **Progreso uniforme en la biblioteca.** La insignia de las tarjetas muestra `0/X` (igual que en «Continuar viendo»), sin el sufijo «partes».

## Novedades de la 1.38.1

- **Icono verde de «Completada».** La etiqueta «Completada» de la ficha de serie y de las tarjetas de la biblioteca se sustituye por un icono de visto/check en verde (con etiqueta accesible y tooltip).

## Novedades de la 1.38.0

- **Botón Atrás de Android en móvil.** Abrir la ficha de una serie (o el reproductor, formularios, cuenta o gestor de etiquetas) añade una entrada al historial, de modo que el gesto/botón nativo de Atrás cierra la capa actual y vuelve a la lista en lugar de minimizar la app. Cerrar desde los botones de la interfaz sincroniza el historial, y se respeta la protección de refresco en curso.

## Novedades de la 1.37.1

- **Compatibilidad del snapshot de Drive.** La validación de integridad acepta snapshots v4 con o sin el campo de cuota diaria, evitando rechazos por diferencias de formato entre versiones.

## Novedades de la 1.37.0

- **Cuota diaria compartida entre dispositivos.** El contador estimado de YouTube se guarda en el JSON de Google Drive (y en las copias exportadas/importadas), con firma de integridad. Al sincronizar se combina con el máximo del mismo día para no infravalorar el consumo, y se aplica antes de iniciar una tanda de favoritas.
- **Indicador en vivo en Ajustes.** El contador de cuota se actualiza automáticamente tras cada petición o sincronización sin recargar la página.

## Novedades de la 1.36.4

- **Favoritas sin límite por tanda.** «Actualizar todas las favoritas» revisa todas las favoritas (normales y superfavoritas) en cada pasada, sin límite de 25.
- **Tope de seguridad por cuota estimada.** Si la cuota local estimada llega a 8.000 se detienen las normales; las superfavoritas siguen revisándose hasta 9.999.
- **Resumen simplificado.** El mensaje final indica si se revisaron todas o si se detuvo por cuota.

## Novedades de la 1.36.3

- **Mensaje de tanda de favoritas más claro.** El resumen explica que las favoritas normales se revisan en lotes de 25 y van rotando, por eso pueden quedar normales fuera de cada tanda; las superfavoritas se revisan siempre.

## Novedades de la 1.36.2

- **Resumen de refresco de favoritas detallado.** El mensaje explica qué ha pasado en la tanda: cuántas favoritas se han revisado del total (diferenciando normales y superfavoritas), resultado (novedades, sin novedades y errores) y cuántas favoritas normales quedan pendientes para otra tanda.

## Novedades de la 1.36.1

- **Mensaje de refresco de favoritas más claro.** Al actualizar favoritas se indica cuántas se han revisado hoy y cuántas quedan pendientes (por ejemplo: «Hoy se han revisado 9 favoritas y quedan pendientes otras 16 series»).

## Novedades de la 1.36.0

- **Mensaje de favoritas corregido.** Cuando quedan series fuera de la tanda, el aviso indica que quedan por revisar en esta tanda (no en una “próxima pulsación” con espera).
- **Cuota visible en Ajustes.** El contador acumulado de YouTube (`consultas / 10.000` y porcentaje estimado) se muestra en Ajustes; se quita de la ficha de actualización para no repetirlo en cada búsqueda.

## Novedades de la 1.35.0

- **Favoritas masivas más amplias y bajo control.** «Actualizar todas las favoritas» revisa hasta 25 favoritas pendientes por tanda y todas las superfavoritas, sin cooldown de 2 días.
- **Contador de cuota visible.** El indicador de YouTube muestra `consultas / 10.000` y el porcentaje estimado del día para controlar el gasto.

## Novedades de la 1.34.0

- **Cero búsquedas caras cuando ya hay pista.** Si la playlist o el canal aportan novedades (incluido un siguiente capítulo o un hueco de numeración), la actualización no lanza `search.list` (100 unidades por consulta).
- **Favoritas masivas en modo barato.** «Actualizar todas las favoritas» escanea playlist y canal sin gastar búsquedas globales; ahorra hasta 2.400 unidades por tanda y deja las búsquedas para la ficha individual.
- **Detección de playlist con tregua.** Si no se encuentra playlist, se guarda la marca de comprobación durante 7 días para no repetir `channelSections`/`playlists` en cada refresco (la búsqueda profunda siempre puede reintentarlo).
- **Caché persistente entre sesiones.** Las respuestas de metadatos, channels, playlists y playlistItems se guardan en `localStorage` con su caducidad, en vez de perderse al recargar la página.

## Novedades de la 1.33.0

- **Actualizar serie más eficaz y barata.** La actualización normal detecta y guarda la `playlistId` cuando falta, escanea la playlist completa como fuente fiable y no usa `publishedAfter` cuando hay huecos de numeración, para no perder capítulos antiguos mal fechados.
- **Búsqueda profunda más barata.** La búsqueda manual mantiene el escaneo completo de canal/lista y la detección de playlist, pero limita las búsquedas globales (2 si las fuentes baratas ya aportan novedades, hasta 4 si no) en vez de lanzar 6 siempre.
- **Menos falsos descartes por fecha.** Los vídeos antiguos del canal ya no se descartan por fecha antes de evaluar su relevancia; el filtro por fecha se reserva a resultados de búsqueda global cuando no hay huecos.

## Novedades de la 1.32.0

- **Seguir la playlist real.** Las series creadas desde una lista de reproducción guardan su `playlistId` y consultan `playlistItems` en cada actualización. En la búsqueda profunda, si el canal no tiene lista guardada, se detecta automáticamente entre las listas destacadas del canal por similitud con el título de la serie. Los vídeos de la lista se priorizan y se proponen aunque cambien de título.
- **Fecha del último capítulo conocido.** Las búsquedas normales usan `publishedAfter` con la fecha de la última parte conocida y descartan re-subidas antiguas, salvo que ocupen un hueco de numeración o provengan de la playlist de la serie.
- **Búsqueda profunda manual.** Un botón en la ficha de la serie amplía temporalmente las subidas del canal, los elementos de la lista y el número de consultas (hasta 6) sin `publishedAfter`, para casos difíciles sin gastar cuota extra en las actualizaciones automáticas.

## Novedades de la 1.31.0

- **Búsquedas acotadas al canal.** Cuando la serie tiene canal conocido, las búsquedas de YouTube se limitan a ese canal para encontrar continuaciones con más precisión.
- **Consultas por siguiente capítulo.** La actualización incluye consultas dirigidas al siguiente número y a huecos de numeración detectados en la serie.
- **Continuaciones del mismo canal con título distinto.** Si un vídeo del canal encaja con el siguiente capítulo o un hueco, se propone como candidato aunque el título localizado haya cambiado.

## Novedades de la 1.30.0

- **Menos búsquedas cuando el canal ya ayuda.** Actualizar serie baja de 4 a 2 búsquedas globales si las subidas recientes del canal ya contienen capítulos nuevos; el modo masivo mantiene su límite de 2 por serie.
- **Caché de sesión de YouTube.** Las respuestas de metadatos, canales, listas y elementos de lista se reutilizan con una caducidad distinta por tipo. Las búsquedas no se cachean y la caché se limpia al guardar series.
- **Ranking de candidatos más preciso.** Además del título, se tienen en cuenta una duración parecida, la continuidad de la numeración y una fecha de publicación posterior; los números repetidos se penalizan.
- **Cargar más candidatos.** La ficha de serie y el alta muestran 12 candidatos y permiten ampliar la lista hasta 60 sin repetir búsquedas.
- **Filtro «Solo este canal».** En la ficha y en el alta de serie puedes centrarte en los candidatos del canal y ver un aviso cuando no hay ninguno.
- **Indicador local de uso de YouTube.** La ficha de serie muestra las consultas estimadas del día y la hora de la última petición, sin claves ni datos personales.

## Novedades de la 1.29.7

- **Errores de YouTube más claros.** Los rechazos 400/403 distinguen entre clave inválida, API no habilitada, permisos denegados y restricciones de dominio/IP, y conservan el detalle en el diagnóstico.
- **Avisos al actualizar referencias.** La búsqueda avisa cuando no puede refrescar los metadatos de las partes conocidas y no marca como no disponibles los vídeos que el fallback no puede verificar.
- **Configuración del proxy unificada.** La URL del proxy de YouTube tiene una única fuente de verdad, compartida por la UI y las peticiones.

## Novedades de la 1.29.6

- **Filtros de la portada ajustados.** «Superfavoritas» sigue disponible en la página principal y «Sin etiquetar» queda reservado para la vista de lista.

## Novedades de la 1.29.5

- **Filtro de superfavoritas en la portada.** La página principal vuelve a mostrar la opción «Superfavoritas» en el selector de filtros.

## Novedades de la 1.29.4

- **Aviso de bundle ajustado.** El límite de tamaño de chunk de Vite pasa a 600 kB para evitar avisos de bundles que siguen dentro del umbral aceptado.

## Novedades de la 1.29.3

- **Superfavoritas protegidas en la sincronización.** El merge tridireccional conserva la marca superfavorita al mezclar dispositivos y los snapshots v4 validan correctamente sus colecciones.

## Novedades de la 1.29.2

- **Catálogo de literales.** `src/i18n/es.json` reúne todos los textos visibles de la aplicación con claves estables, marcadores `{{...}}` y variantes `_one`/`_other`, preparado para aplicar multidioma en el futuro.

## Novedades de la 1.29.1

- **Duplicados al añadir, sin decisiones accidentales.** Si el vídeo, el canal con el mismo título o un título idéntico ya está en la lista, el botón de guardar queda bloqueado hasta elegir «Añadir a la existente» o confirmar «Crear otra serie». Las series borradas ya no se proponen como duplicado.

## Novedades de la 1.29.0

- **Modo sin conexión visible.** Ajustes muestra el estado de conexión y permite abrir la biblioteca o exportar datos sin Internet.
- **Compartir una serie.** Desde la ficha puedes compartir un archivo con título, canal y partes sin progreso, valoración ni notas personales.
- **Historial reciente.** Se registran altas, progreso, movimientos y eliminaciones en este dispositivo.
- **Reordenación masiva.** Puedes asignar posiciones a varias partes y aplicar el orden de una vez.
- **Importación externa.** Ajustes permite pegar varios enlaces de vídeos, listas o canales; los JSON compatibles siguen importándose desde Mis datos.
- **Continuar desde la tarjeta.** El botón de reproducción aparece centrado sobre la portada, separado de la barra de progreso.

## Novedades de la 1.28.0

- **Búsqueda avanzada.** La lista permite filtrar por canal, país, año, duración y valoración.
- **Tres modos de vista.** Tarjetas, lista compacta y tabla, con preferencia guardada en el dispositivo. Cada modo tiene un icono propio y la tabla muestra estado y progreso en columnas.
- **Colecciones personales.** Puedes crear grupos de series, asignarlas y filtrarlas; también se sincronizan con Google Drive.
- **Estadísticas personales.** Ajustes muestra series completadas, partes y tiempo visto, países y valoración media.
- **Próximos capítulos.** Inicio muestra las fechas futuras conocidas de los capítulos de tus series.
- **Recomendaciones por similitud.** La ficha propone series relacionadas por fingerprint semántico, etiquetas, país y título.

## Novedades de la 1.27.0

- **Diagnóstico exportable.** Los últimos errores de YouTube y Google Drive se guardan localmente con versión, estado del proxy/sync y código HTTP/razón; desde Ajustes se puede exportar un JSON sin claves, tokens ni URLs completas.

## Novedades de la 1.26.1

- **Flujos críticos cubiertos por tests.** Se verifican conflictos de Drive y su resolución, cifrado y migración v3→v4, parada de actualización masiva por cuota agotada, y el recorrido añadir → reproducir → guardar progreso.

## Novedades de la 1.26.0

- **Duplicados detectados al añadir.** La app reconoce coincidencias por vídeo, canal y título, permite añadir partes a la serie existente y bloquea la creación accidental de otra serie; solo se permite crear duplicado cuando se elige explícitamente.

## Novedades de la 1.25.0

- **Conflictos de Drive explícitos.** Cuando local y Google Drive cambian desde la última sincronización, la app muestra un resumen de series y etiquetas en cada versión y permite combinar, conservar el dispositivo o usar Drive; antes de reemplazar datos locales se guarda una copia de seguridad.

## Novedades de la 1.24.0

- **Copia local antes de cambios destructivos.** Se guarda automáticamente un snapshot en IndexedDB antes de importar una copia, restaurar desde Google Drive o borrar los datos; desde Ajustes puedes “Deshacer” la última acción.

## Novedades de la 1.23.1

- **Ajuste de valoración personal.** Se aclara que la nota/puntuación también se guarda en Google Drive cuando la sincronización está conectada, y se compacta el espaciado del bloque.

## Novedades de la 1.23.0

- **Valoración personal por serie.** Puedes guardar una puntuación (1-5) y una nota corta en la ficha de cada serie; se mantiene en local y en la copia de seguridad.

## Novedades de la 1.22.4

- **Reproducción continua configurable.** En Ajustes puedes activar o desactivar “Siguiente automáticamente”; al terminar la última parte, el reproductor muestra un estado final claro.

## Novedades de la 1.22.3

- **Vídeos eliminados detectados con `videos.list`.** La disponibilidad usa primero la API de YouTube: si el vídeo no aparece, se marca como no disponible aunque oEmbed responda `200` con metadatos de respaldo.

## Novedades de la 1.22.2

- **Detección de no disponibles más fiable.** La comprobación manual reconoce también los vídeos que YouTube marca como no disponibles aunque oEmbed responda con error genérico.

## Novedades de la 1.22.1

- **Comprobación manual de disponibilidad.** Desde la ficha de una serie puedes comprobar si sus partes siguen en YouTube; las no disponibles se quitan y, si la serie se queda sin partes, se elimina.

## Novedades de la 1.22.0

- **Importar playlist o canal.** Al añadir una serie puedes pegar la URL de una lista de reproducción o de un canal de YouTube y elegir qué vídeos importar.

## Novedades de la 1.21.4

- **Coste de YouTube visible.** Ajustes muestra un contador local de consultas del día y la última revisión automática aparece en favoritas y en la ficha de la serie.

## Novedades de la 1.21.3

- **“Seguir viendo” con orden real.** La app guarda la última reproducción y ordena la fila por lo que viste de verdad, no solo por la última apertura.

## Novedades de la 1.21.2

- **Quitar partes no disponibles en lote.** En la ficha de la serie, cuando hay partes caídas en YouTube, se pueden eliminar todas a la vez tras confirmación.

## Novedades de la 1.21.1

- **Lint sin supresiones.** El barrel de iconos usa exportaciones nombradas explícitas y `oxlint` pasa sin avisos ni desactivaciones.

## Novedades de la 1.21.0

- **Código más legible por dominios.** El estado de UI, las acciones de series, la sincronización, las consultas de actualización y el servicio de series se separan en módulos independientes; los contratos se agrupan por responsabilidad y se eliminan comentarios narrativos redundantes.

## Novedades de la 1.20.1

- **Store Zustand nombrado correctamente.** El módulo global pasa de `context` a `store`, reflejando su responsabilidad real.

## Novedades de la 1.20.0

- **Estado y configuración separados por dominio.** El controlador se organiza en grupos de navegación, overlays, datos, acciones y persistencia; la configuración global se consume directamente desde hooks especializados.

## Novedades de la 1.19.7

- **Aviso del proxy corregido.** La PWA reconoce el Worker de YouTube como búsqueda configurada y ya no pide una clave local cuando el proxy está activo.

## Novedades de la 1.19.6

- **Convenciones de código.** Errores silenciosos registrados, nombre accesible en la tarjeta de reproducción, textos repetidos centralizados y comentarios innecesarios eliminados.

## Novedades de la 1.19.5

- **Ajustes sin campo de clave en producción.** La clave manual queda reservada al desarrollo local; la app publicada solo muestra el estado del proxy de YouTube.

## Novedades de la 1.19.4

- **Error de clave más claro con el proxy.** Si YouTube rechaza la clave del Worker, el aviso habla del secreto de Cloudflare y de la API habilitada en Google Cloud, en lugar de pedir que la revises en Ajustes.

## Novedades de la 1.19.3

- **Límite del proxy ajustado y Referer global.** El Worker de YouTube admite el lote completo de favoritas y documenta cómo limitar la cuota en Google Cloud y Cloudflare. Toda la app envía `Referer: no-referrer` por defecto.

## Novedades de la 1.19.2

- **Copias cifradas corregidas.** La exportación con contraseña vuelve a incluir las series: el snapshot con huella SHA-256 se genera antes de cifrarlo.

## Novedades de la 1.19.1

- **Sin Referer en las miniaturas.** Las imágenes de portadas y capítulos se cargan con `referrerPolicy="no-referrer"`, para no enviar la URL de la app a los hosts que sirven las miniaturas.

## Novedades de la 1.19.0

- **Clave de YouTube como secreto de Cloudflare.** Un Worker proxy guarda la clave con `wrangler secret put YOUTUBE_API_KEY` y atiende las consultas de la PWA; la clave deja de aparecer en el bundle. Se configura con `VITE_YOUTUBE_PROXY_URL`. La clave local sigue disponible como fallback de desarrollo.

## Novedades de la 1.18.3

- **Integridad del archivo de Drive.** El snapshot incluye una huella SHA-256 y se rechaza si el contenido fue modificado o corrompido. Se siguen aceptando snapshots antiguos sin huella para poder migrarlos.

## Novedades de la 1.18.2

- **Documentación simplificada.** Eliminada la guía de acceso desde Fire TV con TV Bro, porque no es un acceso viable.

## Novedades de la 1.18.1

- **Versión visible en Ajustes.** La versión actual de la aplicación se indica al final de la pantalla de Ajustes.

## Novedades de la 1.18.0

- **Copias cifradas.** En Ajustes > Mis datos se puede exportar una copia protegida con contraseña e importarla después. El cifrado usa AES-GCM con una clave derivada de la contraseña (PBKDF2-SHA-256); sin la contraseña no se puede restaurar.

## Novedades de la 1.17.4

- **Limpieza al sincronizar.** Si una serie se queda sin capítulos (incluso si estaba completada o en curso), se elimina durante la sincronización con Google Drive.

## Novedades de la 1.17.3

- **Token de Google solo en memoria.** El token de acceso de Drive ya no se guarda en `localStorage`. Se mantiene solo en memoria y, al reabrir la app, se renueva en silencio si la sesión de Google sigue activa.

## Novedades de la 1.17.2

- **Sincronización más segura.** La sincronización con Google Drive exige una sesión válida de Google. Si la sesión caduca o falla la autenticación, se limpia el estado de conexión y hay que volver a iniciar sesión.
- **Comprobación de cuenta.** Al reconectar, se verifica que la cuenta de Google coincida con la cuenta conectada.
- **Subir/Bajar desde Drive más claros.** Si no hay sesión activa, la app pide iniciar sesión y luego realiza la acción solicitada.

## Novedades de la 1.17.1

- **Ver portada en grande.** En la ficha de una serie, junto a “Cambiar portada”, se puede abrir la portada en grande a ancho completo en móvil.
- **Mensajes de cuota de YouTube más claros.** El aviso de cuota agotada indica la hora de reinicio en hora peninsular española (09:00).

## Novedades de la 1.16.3

- **Filtro “Sin etiquetar” en Mi lista.** Permite ver rápidamente las series que todavía no tienen ninguna etiqueta.

## Novedades de la 1.16.2

- **Autoetiquetado de pendientes al sincronizar.** Durante la sincronización con Google Drive, las series pendientes sin etiquetas se autoetiquetan según su título.

## Novedades de la 1.16.1

- **Autoetiquetado más robusto.** La coincidencia de etiquetas en el título usa límites de palabra para nombres alfanuméricos (evita falsos positivos como “AI” dentro de otra palabra) y una longitud mínima para nombres con símbolos.

## Novedades de la 1.16.0

- **Sugerencias en «Mi lista».** Basándose en las etiquetas de las series completadas, Mi lista sugiere qué series pendientes ver primero y muestra el motivo (etiquetas afines).

## Novedades de la 1.15.1

- **Visibilidad de la limpieza de vídeos.** En Cuenta/Sincronización se muestra la fecha de la última comprobación de vídeos y su resultado (series eliminadas y partes marcadas como no disponibles).

## Novedades de la 1.15.0

- **Métricas rápidas en «Mi lista».** La lista muestra contadores de series pendientes, en curso y completadas, y un filtro rápido para ver las favoritas con capítulos nuevos.

## Novedades de la 1.14.1

- **Revisión interna de tipos y comentarios.** Se alinean los tipos compartidos con la convención del proyecto (los contratos cross-módulo van a `types/`) y se eliminan comentarios innecesarios, dejando solo los que aportan límites, cuotas o tiempos.

## Novedades de la 1.14.0

- **Autoetiquetado al crear series.** Al crear una serie nueva, si el nombre de una etiqueta aparece en el título, la etiqueta se asigna automáticamente. No se aplica a series ya existentes.
- **Partes no disponibles en YouTube.** La comprobación diaria al sincronizar con Drive también detecta caídas parciales: si solo faltan algunos vídeos, la serie no se elimina y las partes afectadas se marcan como no disponibles para poder quitarlas o refrescar la serie.

## Novedades de la 1.13.0

- **Limpieza automática de series con vídeos eliminados.** Al sincronizar con Google Drive, una vez al día la app comprueba si los vídeos de las series siguen disponibles en YouTube (sin usar la cuota de la API de YouTube). Si todos los vídeos de una serie han desaparecido, la serie se marca como eliminada automáticamente y ese borrado se sincroniza con Drive.

## Novedades de la 1.12.3

- **Mejoras internas sin cambios de uso.** Se aclara la convención de tipos: las props (`*Props`) se quedan en su componente y los contratos compartidos en `types/`. También se limpian exports de tipos internos sin uso.

## Novedades de la 1.12.2

- **Mejoras internas sin cambios de uso.** La guía de agentes enlaza la instrucción principal de React y afina la convención sobre tipos del proyecto.

## Novedades de la 1.12.1

- **Mejoras internas sin cambios de uso.** Los contratos compartidos entre componentes y hooks (`CandidateMessage`, `FavoritesRefreshResult` y `FavoritesMessage`) pasan a los `types/` de su feature. La guía documenta cuándo un tipo debe vivir junto al componente y cuándo en `types/`.

## Novedades de la 1.12.0

- **Mejoras internas sin cambios de uso.** El código se reorganiza por funcionalidad con una estructura común: `components/`, `hooks/`, `services/` y `types/` dentro de cada feature, más un `index.ts` por feature que expone su API pública. Las piezas compartidas pasan a `components/`, `hooks/`, `utils/`, `store/`, `types/` y `pages/` en la raíz de `src/`. La app sigue funcionando igual.

## Novedades de la 1.11.10

- **Mejoras internas sin cambios de uso.** Los componentes más grandes de la app se dividen en piezas más pequeñas y fáciles de mantener: portada, ajustes, cuenta, fichas, reproductor e iconos. La app sigue funcionando igual.

## Novedades de la 1.11.9

- **Mejoras internas sin cambios de uso.** Los imports usan el alias `@/` (configurado en TypeScript, Vite y Vitest), la ficha de serie se divide en componentes más pequeños y la guía interna pasa a usar oxlint. La app sigue funcionando igual.

## Novedades de la 1.11.8

- **Filtro «Superfavoritas» en «Mi lista».** El selector de filtros de la pestaña «Mi lista» incluye ahora **Superfavoritas**, que muestra solo las favoritas marcadas con la estrella. En Inicio el filtro sigue igual, sin esa opción.

## Novedades de la 1.11.7

- **Superfavoritas: las series que quieres comprobar siempre.** Dentro de tus favoritas, marca con la estrella las que no quieres perder de vista. Al pulsar **Actualizar todas las favoritas** se revisan siempre, aunque se hayan comprobado hace menos de 48 horas y sin consumir el hueco de las 12 favoritas normales del lote. La estrella aparece en la ficha y junto al canal en las tarjetas, y se sincroniza con Drive. Si quitas una serie de favoritas, también deja de ser superfavorita.

## Novedades de la 1.11.6

- **Todos los canales de una serie, desde su ficha.** Cada capítulo guarda el canal del que procede, también cuando una lista mezcla vídeos de varios canales. La ficha muestra la sección «Canal» o «Canales» con un enlace a cada uno y cuántos capítulos aporta, así que ya no hace falta abrir el reproductor para llegar a ellos. La lista de capítulos indica el canal cuando es distinto del principal y el reproductor muestra el canal del capítulo que estás viendo. Las series antiguas completan esta información al abrir su ficha o actualizarlas, reutilizando las consultas de metadatos que ya se hacían.

## Novedades de la 1.11.5

- **Los títulos ya no se recortan.** La ficha de la serie muestra el título completo, y la lista de capítulos, los candidatos sugeridos y el reproductor muestran el título entero de cada vídeo, envolviendo en varias líneas cuando hace falta, sin puntos suspensivos ni límite de líneas.

## Novedades de la 1.11.4

- **Los capítulos con títulos chinos tipo «第5季首发» se numeran bien.** YouTube traduce esos títulos al español y quita el número del capítulo, así que la app ahora lee la marca en el título original antes que en el traducido. La lista «5 soldados modernos viajan al pasado» tiene los capítulos desordenados y solo el original indicaba `第1季`…`第10季`: ahora se numeran por ese número y se ordenan correctamente, mostrando siempre el título en español.

## Novedades de la 1.11.3

- **Corregido el error «Failed to open popup window» al arrancar.** Google intenta abrir una ventana cuando no puede renovar el token en silencio; sin una acción del usuario el navegador la bloquea. Ahora esa renovación solo se intenta después de una interacción, y el token se guarda en `localStorage` (caduca en ≈1 h y se borra solo) para que la PWA siga sincronizada al cerrarla y volver a abrirla. Si el token ya caducó y no hay sesión de Google, la app pide reconectar con un mensaje claro en lugar de mostrar un error del navegador.

## Novedades de la 1.11.2

- **Google Drive ya no pide reconectar constantemente.** Cuando el token de acceso caduca (aproximadamente cada hora), la app intenta renovarlo **en silencio** con la sesión que Google mantiene en el navegador (`prompt: 'none'`). Eso incluye la carga inicial, el botón de sincronización y el cambio de pestaña. Solo vuelve a mostrarse «Reconectar Google Drive» si Google ya no tiene sesión o ha retirado el permiso.

## Novedades de la 1.11.1

- **La búsqueda de capítulos también usa el título original del vídeo.** Al actualizar una serie, `videos.list` ya trae el título original junto al traducido al español; ahora ese original se incluye como una de las consultas del límite existente (justo después del título de la serie). Esto ayuda cuando YouTube tiene el título localizado pero los capítulos están subidos solo con el título en coreano, chino, etc. **No aumenta el gasto de cuota**: sigue habiendo como máximo 4 búsquedas al actualizar una serie y 2 por favorita en el botón masivo.

## Novedades de la 1.11.0

- **«Actualizar todas las favoritas» ya no agota la cuota diaria de YouTube.** Cada favorita buscada por este botón queda marcada durante 48 horas, así que no se vuelve a repetir en las siguientes pasadas. Además, el lote revisa como máximo **12 favoritas por pulsación** y usa solo **2 búsquedas globales por serie** (en lugar de 4): con 31 favoritas el gasto baja de ~12 400 a ~2 400 unidades por pasada. La app avisa de las favoritas omitidas y de las que quedan pendientes.
- **Parada inmediata al agotarse la cuota.** Si YouTube devuelve el error de cuota diaria, el lote se detiene y conserva las marcas de las series ya revisadas; las que no se pudieron buscar siguen pendientes para la siguiente pulsación, cuando se reinicie la cuota.
- **El marcador se guarda en Google Drive** y se conserva al sincronizar entre dispositivos. La actualización individual de una serie sigue funcionando igual y **ignora la marca**, para que puedas forzarla cuando quieras.

## Novedades de la 1.10.8

- **Los candidatos encontrados en la búsqueda global también muestran el título en español.** `search.list` no incluye `snippet.localized`: el título coreano se copiaba al capítulo aunque la consulta posterior a `videos.list` ya trajera la traducción. Ahora se aprovecha esa consulta para corregir título y duración a la vez.

## Novedades de la 1.10.7

- **Títulos de capítulos en español cuando YouTube los traduce.** La API devolvía el título original (por ejemplo, en coreano) en `snippet.title` y la traducción en `snippet.localized.title`; la app no pedía `hl=es` y mostraba el original. Ahora se muestra la versión localizada, se conserva el original para la búsqueda y los capítulos ya guardados se actualizan al refrescar la serie. La descripción no se toca.

## Novedades de la 1.10.6

- **Aviso más claro cuando se agota la cuota de YouTube.** YouTube ha cambiado el motivo del error de búsqueda a `rateLimitExceeded` («per day»); la app ahora lo reconoce como cuota diaria agotada e indica cuándo se reinicia (medianoche, hora del Pacífico) en lugar de mostrar un mensaje genérico. La búsqueda léxica y los capítulos ya guardados siguen funcionando.

## Novedades de la 1.10.5

- **El respaldo de Groq/OpenRouter ya responde también con lotes completos.** Los modelos gratuitos de Groq razonan antes de escribir: con 2048 tokens de salida se cortaban y el Worker volvía a mostrar «resultado no válido». Ahora se les dan 8192 tokens, suficientes para 10 entradas (verificado en ~6 s). La clave se guarda como secreto `FALLBACK_API_KEY`, no en el bundle de la PWA.

## Novedades de la 1.10.4

- **Corregidos los avisos «resultado no válido» y el timeout semántico.** Los modelos económicos que se usaban para los fingerprints (`glm-4.7-flash` y `gemma-4`) razonan antes de responder: con 10 entradas agotaban el límite de 2048 tokens en su cadena de pensamiento y devolvían `content: null`, sin el JSON esperado. El Worker usa ahora `mistral-small-3.1-24b-instruct` (no razona, ~15 s por lote) y, si una salida está truncada, descarta ese modelo y prueba el siguiente en lugar de devolver un 502.
- **Hay que redesplegar el Worker** con `npx wrangler deploy`; la PWA y la URL del endpoint no cambian.

## Novedades de la 1.10.3

- **Mucho menos gasto de IA.** Los fingerprints ya no se calculan con el modelo grande de 70B: el Worker prueba primero los modelos económicos de Cloudflare, limita las etiquetas a 8 por categoría y recorta los textos y el número de candidatos analizados. El cuello de botella de las 10 000 neurons diarias queda reducido sin perder las pistas culturales del drama.
- **El respaldo externo funciona también para los fingerprints.** Si Cloudflare agota su cupo (`4006`) o falla un modelo (`5028`), el Worker intenta Groq u OpenRouter para ambos tipos de petición, no solo para inferir el país. Si no hay secreto configurado, la app sigue con la búsqueda léxica y muestra el aviso habitual.
- **Hay que redesplegar el Worker** (`cd cloudflare/semantic-worker && npx wrangler deploy`) para aplicar los modelos y el respaldo; opcionalmente configura `npx wrangler secret put FALLBACK_API_KEY`. La URL de la PWA no cambia.

## Novedades de la 1.10.2

- **Vuelve el análisis semántico tras la retirada de modelos de Cloudflare.** Cloudflare dejó de servir el modelo pequeño que usábamos para inferir el país (error `5028`). El Worker prueba ahora varios modelos activos en orden y, si ninguno responde, recurre al respaldo Groq/OpenRouter; una futura retirada no volverá a romper la app. No hay que cambiar la configuración de la PWA, solo **redesplegar el Worker**.

## Novedades de la 1.10.1

- **El respaldo de IA ya no depende de Google.** Si Cloudflare agota su cupo diario, el Worker puede pedir el país a **Groq u OpenRouter** (API compatible con OpenAI, sin Google AI Studio). Se configura con un único secreto (`wrangler secret put FALLBACK_API_KEY`) y los valores de `FALLBACK_API_BASE` y `FALLBACK_MODEL` en `wrangler.toml`. Cloudflare 8B y la caché siguen siendo la vía principal; consulta [cloudflare/semantic-worker/README.md](cloudflare/semantic-worker/README.md).

## Novedades de la 1.10

- **Mucho menos gasto de IA.** Cuando la serie ya tiene huella semántica, la app pide al Worker **solo el país** (`originOnly`) en lugar de regenerar todas las etiquetas, y usa un modelo pequeño de Cloudflare para esa clasificación (~20 veces más barato en _neurons_). El resultado se guarda en caché: si el texto no cambia, no se repite la consulta aunque la respuesta haya sido _Desconocido_.
- **Respaldo gratuito si Cloudflare agota su cupo diario.** El Worker puede usar otro proveedor compatible con OpenAI cuando se alcanzan las 10 000 neurons diarias (error `4006`), sin cambiar la URL configurada en la PWA. La clave se configura como secreto del Worker (`wrangler secret put FALLBACK_API_KEY`); consulta [cloudflare/semantic-worker/README.md](cloudflare/semantic-worker/README.md).

## Novedades de la 1.9

- **El país de origen también puede inferirlo la IA.** Cuando una serie no tiene ninguna pista de país en el título, la descripción, las etiquetas ni el idioma declarado por YouTube, el análisis semántico existente (Cloudflare Workers AI) examina las pistas culturales del título y los capítulos —por ejemplo «harem imperial», «princesa consorte», «xianxia» o «lakorn»— y devuelve un país candidato. La detección por metadatos sigue teniendo prioridad; la IA solo se usa como respaldo y, si tampoco encuentra una señal fiable, se mantiene **Desconocido**. El país elegido a mano nunca se sobrescribe.
- **El Worker semántico debe redesplegarse** para que la PWA reciba este dato. Consulta [cloudflare/semantic-worker/README.md](cloudflare/semantic-worker/README.md).

## Novedades de la 1.8.2

- **Más aciertos al detectar el país.** «Dorama» ya no se cuenta como Japón, porque en español se usa para cualquier drama asiático (un canal de «doramas chinos» daba un empate y acababa en _Desconocido_). La detección también aprovecha el **idioma que declara YouTube** en cada vídeo (`zh`, `ko`, `th`…) cuando el título y la descripción no dan pistas, y reconoce expresiones como «serie china», «surcoreana» o «xianxia».

## Novedades de la 1.8.1

- **Corrección del país de origen.** Las series que seguían como **Desconocido** se vuelven a detectar automáticamente al cargar la app (o al restaurarlas de Drive), sin depender de que haya capítulos nuevos. La detección ahora también lee las **descripciones y etiquetas de YouTube**, que suelen ser la única pista cuando el título está traducido, y **Actualizar serie** guarda el país descubierto aunque la serie no tenga novedades. El país elegido a mano queda marcado como manual y la detección automática nunca lo sobrescribe, también al sincronizar entre dispositivos.

## Novedades de la 1.8

- **País de origen de la serie.** La ficha muestra el país de origen y permite cambiarlo a mano. Al crear, importar o actualizar series, la app intenta detectarlo automáticamente a partir de títulos, alias, canal y nombres de capítulos (China, Corea del Sur, Japón, Tailandia, Turquía, Filipinas y Taiwán; también «Otro»). Si no hay una pista fiable o hay señales contradictorias, se muestra **Desconocido** en lugar de adivinar. El dato se guarda y sincroniza con Drive.

## Novedades de la 1.7.1

- **Estado de Drive visible en el perfil.** La foto de perfil de la barra superior muestra un punto con el estado de conexión a Google Drive: verde cuando la sincronización está al día, amarillo cuando está sincronizando o hay cambios pendientes de subir, y rojo si hay un error de conexión. Al recargar la app y al volver a ella tras un rato, se comprueba la conexión para que el indicador refleje el estado real sin entrar en Ajustes.

## Novedades de la 1.7

- **Más robustez y calidad interna.** La app incorpora un límite de errores en la interfaz para mostrar una recuperación segura si falla el renderizado, activa el modo estricto de TypeScript y corrige dependencias de efectos en el reproductor y las fichas para evitar comportamientos inconsistentes. También se memoizan componentes de listado donde aporta y se mejora la documentación del código.
- **Pruebas automatizadas.** Se añade infraestructura de pruebas con Vitest y React Testing Library, junto con pruebas unitarias y de componentes (formato de datos, lógica de series, estados vacíos y límite de errores) ejecutables con `npm test`.
- **Mantenimiento y revisión de longitud.** Se extrae la lógica de exportar, importar y reiniciar datos a un hook dedicado para simplificar `App.tsx`, y se revisa la longitud de los ficheros para priorizar responsabilidades más acotadas en futuras mejoras.

## Novedades de la 1.6.3

- **Sincronización automática más fiable.** Si la sincronización automática está activada y hay sesión, la app intenta subir y combinar los cambios sin esperar a que pulses «Sincronizar», incluso cuando todavía no se ha completado una primera sincronización correcta, para evitar que los cambios se queden solo en local. Los reintentos automáticos se evitan en bucle tras un error mientras el contenido no cambie.
- **Aviso si no se puede restaurar Google Drive.** Al recargar la página, la app intenta recuperar la sesión de Drive en silencio; si ya no es posible (por ejemplo, porque el acceso ha caducado), ahora muestra un mensaje para que sepas que debes volver a conectar y la sincronización no quede detenida sin aviso.
- **Documentación.** Se corrige en el README el número de búsquedas globales que puede hacer **Actualizar serie** (hasta 4 por actualización, según las consultas que genere).

## Novedades de la 1.6

- **Reanuda cada vídeo donde lo dejaste.** El reproductor guarda la posición real de la parte que estás viendo (cada 30 segundos, al pausar, al cambiar de parte y al cerrar) y la recupera al volver a abrirla. «Continuar viendo» y la ficha muestran **Reanudar Parte N · 12:34**, y abren el vídeo en ese punto **sin autoplay**, así que sigues sin ver la publicidad previa. La posición se guarda en el dispositivo y se sincroniza con Drive; se borra al marcar la parte como vista, al terminarla o al reiniciar el progreso de la serie.
- **1.6.1 · El reproductor de reserva también guarda y avanza.** Cuando la app usa el iframe de reserva (sin la API oficial de YouTube), ahora se comunica con él para detectar el fin del vídeo, la pausa y la posición actual. Así puede pasar a la siguiente parte al terminar y guardar dónde te quedaste al pausar, cambiar de parte o cerrar, igual que en el modo principal y sin autoplay.
- **1.6.2 · Más datos en la ficha y texto corregido.** La ficha de la serie muestra el total declarado de partes (cuando se conoce) y la fecha de publicación, y cada parte indica su fecha en la lista. Se corrige además el mensaje de confirmación al borrar una etiqueta («Pulsa la papelera otra vez»).

## Novedades de la 1.5

- **Ordenación en «Mi lista».** Junto al filtro de estado hay un selector con cinco criterios: **Recientes** (el de siempre), **Creadas** (fecha de creación, de la más nueva a la más antigua), **Título A–Z**, **Progreso** (más avanzadas primero) y **Favoritas** (primero las marcadas como favoritas). Los empates se resuelven por actividad reciente y el criterio se conserva al cambiar de pestaña.

## Novedades de la 1.4

- **Búsqueda en «Mi lista».** La pestaña «Mi lista» tiene su propio buscador: filtra por título, alias o canal y se combina con las etiquetas y con el filtro de estado o favoritas. Es independiente del buscador de Inicio, así que cambiar de pestaña no cambia lo que estás viendo.

## Novedades de la 1.3.1 a la 1.3.6

- **1.3.6 · Cola de novedades sin atascarse.** Al actualizar las favoritas, una serie con capítulos añadidos automáticamente y sin candidatos que validar se da por revisada al abrirla, así que deja de contarse en **Revisar novedades**. Si se descartan todos los candidatos de una serie, el botón **Revisar siguiente serie** sigue disponible hasta pasar a la siguiente.
- **1.3.5 · Renumeración al reordenar.** Al mover un capítulo con las flechas de la ficha, las partes se renumeran según su nueva posición (**Parte 1**, **Parte 2**…) en lugar de conservar el número detectado en el título del vídeo, que podía repetirse o faltar. La renumeración se guarda y se sincroniza con Drive.
- **1.3.4 · Todas las etiquetas visibles en escritorio.** El filtro de «Mi lista» reparte las etiquetas en varias filas cuando no hay puntero táctil (ratón, trackpad o mando de TV). Antes quedaban en una sola fila con scroll horizontal oculto y solo se alcanzaban las primeras; en móvil se mantiene el deslizamiento con el dedo.
- **1.3.3 · Cualquier edición actualiza el archivo de Drive.** La sincronización automática detecta cambios en todos los campos de `cdramalist.json` —alias, confianza de palabras, huella semántica, descripción y orden de las partes, última apertura y etiquetas—, no solo en `updatedAt`. La mezcla conserva los cambios de la copia más reciente sin perder partes, portada ni canal.
- **1.3.2 · Los capítulos se abren en pausa.** El reproductor carga el vídeo con autoplay desactivado, también al cambiar de parte, así que no arranca solo ni reproduce la publicidad previa; empieza cuando pulsas reproducir.
- **1.3.1 · Solo la última parte puede ser final.** Si varios títulos incluyen «Final», la marca se queda únicamente en la última parte, también al cargar datos ya guardados, combinar con Drive o reordenar los capítulos a mano.

## Novedades de la 1.3

- **Etiquetas en «Mi lista».** Sustituyen al agrupado por estado: crea etiquetas como «Transmigrar» o «Venganza» y asígnalas a varias series. Al elegir una etiqueta se filtran esas series con independencia de su estado.
- **El estado pasa a ser un filtro extra.** En «Mi lista» puedes combinar la etiqueta activa con **Pendientes**, **En curso**, **Completadas** o **Favoritas**. La lista se muestra como una cuadrícula plana ordenada por actividad reciente.
- **Gestión completa de etiquetas.** Desde **Gestionar** puedes crear, renombrar y borrar etiquetas. Renombrar una etiqueta actualiza al instante todas las series que la usan, porque las series guardan su id y no el texto. Borrar una etiqueta la quita de todas las series y deja una lápida para propagar el borrado al sincronizar.
- **Visibles en las fichas y tarjetas.** Cada ficha permite marcar o desmarcar etiquetas y crear una nueva sin salir de ella; las tarjetas muestran hasta dos etiquetas.
- **Sincronizadas con Drive y en el JSON.** Las etiquetas viajan en el archivo `cdramalist.json` y en las copias exportadas, con mezcla a tres bandas para no perder asignaciones entre dispositivos.

## Novedades de la 1.2

- **Crear una serie ya no se confunde con añadir partes.** Desde la portada, la app ya no adjunta en silencio una serie nueva a otra parecida: si detecta una coincidencia, muestra una tarjeta para elegir entre **Añadir a la existente** o **Crear serie nueva**, sin adjuntar nada por defecto.
- **Añadir partes tiene su propio flujo.** Al entrar desde una serie, la cabecera lo indica, aparece un banner con el nombre y la portada de la serie destino, el título no se puede cambiar y el botón de guardar dice cuántas partes nuevas vas a añadir.
- **Las partes que ya están en la serie se marcan como «Ya en la serie».** Aparecen deshabilitadas, fuera de la selección y «Seleccionar todas» solo afecta a las partes nuevas, así que es imposible duplicarlas por error.

## Novedades de la 1.1

- **Quitar partes de una serie.** Cada parte de la ficha tiene una papelera para sacarla de la serie sin borrar la serie entera. Pide confirmación con una segunda pulsación y limpia también su marca de vista. La parte queda con una lápida (con su momento de borrado), así que no reaparece en las búsquedas ni la reintroduce la sincronización desde otra copia; si más adelante la vuelves a añadir, la lápida se levanta sola.

## Novedades de la 1.0

Primera versión estable. Lo más destacado:

- **Estados coherentes.** El estado manual manda salvo cuando contradice al progreso, y bajar de «Completada» pide confirmación antes de reiniciar el progreso. Ver [Estados de las series](#estados-de-las-series).
- **Cola de novedades.** «Actualizar todas las favoritas» abre las series con novedades en cola, con **Revisar siguiente serie** y un botón flotante **Revisar novedades (N)** que sobrevive al cerrar la ficha y se recalcula solo, sin recargar la página. Ver [Favoritas y novedades](#favoritas-y-novedades).
- **Duración por parte y total**, con el total marcado como parcial si falta el metadato de algún vídeo.
- **Portada personalizable** por la de cualquiera de las partes de la serie.
- **Sincronización fiable con Drive.** Mezcla a tres bandas campo a campo, lápidas de borrado con purga a los 30 días y aviso si la subida falla.

## Qué hace

- **Encuentra las partes automáticamente.** Pega un enlace de vídeo y la app busca en el canal los vídeos de la misma historia. Reconoce formatos como `Parte 2`, `P2`, `EP2`, `Episode 2`, `E02`, `Vol. 2`, `Pt. 2`, `Part Two`, `第二集`, `第2集`, `2화`, `2/5`, `(2)` y `#2`.
- **Detecta los capítulos finales.** Identifica marcadores como `Final`, `The End`, `Ending`, `Última Parte`, `Cap Final`, `Episodio Final`, `完结` y `结局`, y marca la parte como final automáticamente. Si varios títulos repiten la marca, solo la última parte queda como final.
- **Relaciona títulos por conceptos.** Ignora emojis, hashtags, caracteres decorativos y diferencias de mayúsculas; compara palabras significativas y reconoce algunas variantes de género, plural y conjugación. Por ejemplo, puede relacionar «CEO millonario enamorado» con «Secretaria pobre enamora al CEO millonario».
- **Aprende de tus confirmaciones.** Al añadir una sugerencia, sus palabras clave ganan confianza para esa serie; las coincidencias relacionadas se priorizan en próximas búsquedas. La señal se guarda con la serie, se sincroniza con Drive y tiene límites para evitar que crezca sin control.
- **Importa listas de reproducción completas.** Si el canal agrupa las partes en una playlist, se importan todas en orden.
- **Guarda tu progreso.** Marca partes como vistas, continúa donde lo dejaste y consulta el porcentaje de cada serie. Cada parte recuerda el segundo exacto en que la dejaste y vuelve a abrirse desde ahí, en pausa.
- **Estados claros por serie.** Cada serie es **Pendiente**, está **En curso** o **Completada**, según su progreso o tu elección manual en la ficha. Puedes filtrar por estado; marcar una serie como completada da por vistas todas sus partes.
- **Etiquetas para organizar.** Crea etiquetas propias y asígnalas a las series desde su ficha. En **Mi lista** eliges una etiqueta y ves todas sus series sin importar el estado; el estado y las favoritas quedan como filtros adicionales. Las etiquetas se pueden renombrar y borrar, se sincronizan con Drive y aparecen en las tarjetas.
- **Busca en «Mi lista».** Escribe en el buscador de la pestaña para encontrar una serie por título, alias o canal, con la etiqueta y el estado que ya tengas seleccionados. No comparte texto con el buscador de Inicio.
- **Ordena «Mi lista» a tu gusto.** Por actividad reciente, por fecha de creación, por título, por progreso o poniendo primero las favoritas.
- **Favoritas.** Marca series como favoritas para tenerlas a mano y actualízalas todas de una vez buscando capítulos nuevos.
- **Duración por parte y total.** La ficha muestra la duración de cada parte y la suma de la serie; si falta el metadato de algún vídeo, el total se marca como parcial.
- **Reorganiza los capítulos.** Usa las flechas de la ficha para cambiar el orden de reproducción; el orden manual se conserva al recargar y sincronizar y las partes se renumeran como **Parte 1**, **Parte 2**… También puedes quitar una parte concreta de la serie con la papelera de su fila.
- **Portada personalizable.** Cambia la portada de la serie por la de cualquiera de sus partes.
- **Reproductor integrado.** Las partes se reproducen dentro de la app y avanzan solas al terminar el vídeo. El vídeo se carga en pausa, también al cambiar de parte, y empieza al pulsar reproducir. Si ya habías empezado esa parte, se sitúa en el punto guardado sin iniciarla.
- **Sincronización con Google Drive.** Inicia sesión con Google y guarda tus series en un archivo privado de tu Drive (`appDataFolder`). Funciona entre móvil y ordenador sin servidor propio.
- **Todo sigue siendo local por defecto.** Sin cuenta de Google, las series y la clave de API se guardan en `localStorage`.
- **Estado persistente con Zustand.** Series, preferencias de Drive, clave de YouTube y caché de sinónimos se guardan en un store Zustand con persistencia. Los datos de instalaciones anteriores se migran automáticamente.

## Estados de las series

Desde la ficha de una serie puedes fijar su estado a mano: **Pendientes**, **En curso** o **Completadas**. El estado que elijas manda sobre el automático mientras no contradiga al progreso:

- **Completada ⇒ todas las partes vistas.** Marcar una serie como completada marca todas sus partes como vistas, y cualquier serie con todas las partes vistas se muestra siempre como completada. Así el porcentaje y el estado nunca se contradicen.
- **Dejar de estar completada borra el progreso.** Si marcas como «En curso» o «Pendiente» una serie que estaba al 100 %, se reinicia su progreso para que pueda volver a verse desde el principio. La app pide confirmación antes de borrarlo.
- **Reproducir no cambia lo que hayas elegido.** Ver una parte no pisa un estado manual: una serie marcada como «Pendiente» sigue en «Pendientes» hasta que la completes o cambies el estado tú.
- **«Continuar viendo»** muestra las series en curso con alguna parte pendiente, y el filtro de cada lista se basa tanto en el estado elegido como en el progreso. Si una parte tiene una posición guardada, esa es la que se ofrece primero, con la etiqueta **Reanudar** y el tiempo dejado.
- **El estado es un filtro, no una agrupación.** En «Mi lista» el estado se combina con la etiqueta activa y con **Favoritas**, y la cuadrícula se ordena por actividad reciente, fecha de creación, título, progreso o favoritas, según elijas.

## Etiquetas

Las etiquetas son globales: cada serie guarda solo el id de las que tiene asignadas, así que renombrar una etiqueta actualiza todas sus series sin reescribirlas.

- **Crear y asignar.** Desde **Mi lista → Gestionar** o desde la propia ficha de una serie. En la ficha, los chips de etiqueta se marcan y desmarcan con un toque.
- **Filtrar.** La barra de etiquetas de «Mi lista» muestra **Todas** y cada etiqueta. Debajo, el buscador filtra por título, alias o canal, y el filtro de estado (**Pendientes**, **En curso**, **Completadas**, **Favoritas**) se aplica encima; los tres se pueden combinar. A su lado, el selector de orden elige entre **Recientes**, **Creadas**, **Título A–Z**, **Progreso** y **Favoritas**. Con ratón o trackpad las etiquetas se reparten en varias filas para que se vean todas; en móvil se deslizan en horizontal.
- **Renombrar y borrar.** Renombrar cambia el nombre en todas las series al instante. Borrar pide confirmación, quita la etiqueta de las series y deja una lápida que se propaga al sincronizar; las lápidas se purgan a los 30 días.
- **Sincronización.** Las etiquetas viajan en `cdramalist.json` y en la exportación. La primera mezcla entre dispositivos une las asignaciones para no perder ninguna.

## Favoritas y novedades

Marca series como favoritas (el corazón de la tarjeta o de la ficha) y filtra por **Favoritas**. Con el filtro de favoritas activo aparece el botón **Actualizar todas las favoritas**, que busca capítulos nuevos en todas ellas de una vez.

Las **superfavoritas** son favoritas con estrella: se revisan siempre en ese botón, aunque se hayan buscado hace menos de 48 horas, y no ocupan uno de los 12 huecos reservados a las favoritas normales. Para marcarlas, abre la ficha, pulsa el corazón y después la estrella que aparece debajo. En «Mi lista» puedes elegir el filtro **Superfavoritas** para ver solo esas series.

- Mientras trabaja, la app avisa de que no cierres ni cambies de pantalla, porque el lote puede tardar.
- Las series con novedades se abren **en cola**: revisas la primera y pasas a la siguiente con **Revisar siguiente serie**.
- Si cierras la ficha, la cola **no se pierde**: un botón flotante **Revisar novedades (N)** te deja retomarla sin repetir la búsqueda.
- Al terminar se muestran los avisos de la búsqueda y, si la sincronización con Drive falla, también se indica.

## Clave de YouTube (opcional pero recomendada)

La búsqueda automática usa la [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com). La clave puede vivir como **secreto de Cloudflare** en un Worker proxy, de modo que no aparezca en el bundle de la PWA ni en las peticiones del navegador.

### Desplegar el proxy

1. Habilita **YouTube Data API v3** en Google Cloud y crea una clave en [Credenciales](https://console.cloud.google.com/apis/credentials).
2. Despliega `cloudflare/youtube-proxy`:

   ```bash
   cd cloudflare/youtube-proxy
   npx wrangler login
   npx wrangler secret put YOUTUBE_API_KEY
   npx wrangler deploy
   ```

3. Configura la URL pública del Worker como `VITE_YOUTUBE_PROXY_URL` en `.env` (local) o como variable de repositorio en GitHub Pages.

El Worker solo acepta `videos`, `search`, `playlists`, `playlistItems` y `channels`, limita los orígenes y la frecuencia, y deja pasar los errores de cuota de YouTube para que la app siga avisando igual. Como las peticiones salen desde Cloudflare, la restricción por referrers de Google Cloud ya no protege: habilita **YouTube Data API v3** en el proyecto de la clave, restringe la clave a esa API, pon cupo y alertas en Google Cloud y, si hace falta, una regla de Rate Limiting de Cloudflare. Si YouTube devuelve `Permission denied on the service`, falta habilitar la API. Consulta [cloudflare/youtube-proxy/README.md](cloudflare/youtube-proxy/README.md).

### Fallback local

Si no se configura `VITE_YOUTUBE_PROXY_URL`, la app puede usar `VITE_YOUTUBE_API_KEY` en desarrollo local o una clave pegada en **Ajustes** también durante el desarrollo. `VITE_YOUTUBE_API_KEY` solo se lee en `npm run dev` y no se incluye en el bundle de producción. En la app publicada, **Ajustes** no permite pegar claves: muestra el estado del proxy. Sin búsqueda automática puedes seguir añadiendo vídeos uno a uno en modo manual.

## Fingerprint semántico con Cloudflare Workers AI (opcional)

Un **Worker de Cloudflare** clasifica títulos y descripciones en etiquetas abiertas agrupadas por géneros, tropos, roles, escenarios y elementos de trama; no depende de una lista cerrada. Puede reconocer, por ejemplo, `engineer`, `transmigration`, `modern_person_in_past`, `rebirth`, `ancient_china`, `cultivation`, `secretary` o `revenge`, y añadir otros conceptos relevantes. El fingerprint de la serie se genera una vez y se guarda con ella; en cada actualización se clasifican en una sola petición los candidatos encontrados y se comparan sus etiquetas. Sin servicio configurado, o si falla, se mantiene la búsqueda habitual.

La credencial de Cloudflare vive **solo en el Worker** (binding `AI` de Workers AI). La PWA únicamente conoce la URL pública del endpoint, así que no se incluye ninguna clave de proveedor en el JavaScript publicado.

### Desplegar el Worker

El Worker está en `cloudflare/semantic-worker`:

```bash
cd cloudflare/semantic-worker
npx wrangler login
npx wrangler deploy
```

Antes de desplegar, revisa `wrangler.toml`:

- `AI_MODEL`: modelo de Workers AI (por defecto `@cf/meta/llama-3.3-70b-instruct-fp8-fast`).
- `ALLOWED_ORIGINS`: orígenes permitidos, separados por comas. Incluye `https://javiersanzgarcia.github.io` y, para desarrollo local, `http://localhost:5173`.

Wrangler imprimirá la URL del Worker. El endpoint es:

```text
https://<nombre-del-worker>.<tu-subdominio>.workers.dev/api/semantic-fingerprint
```

### Configurar la PWA

1. En local, añade la URL a `.env`:

   ```bash
   VITE_SEMANTIC_API_URL=https://<nombre-del-worker>.<tu-subdominio>.workers.dev/api/semantic-fingerprint
   ```

2. En GitHub Pages, crea la variable de repositorio `VITE_SEMANTIC_API_URL` en **Settings → Secrets and variables → Actions → Variables**.

Los títulos enviados al Worker salen del dispositivo. La cuota gratuita de Workers AI es limitada y puede cambiar; el Worker limita el tamaño de la petición y la frecuencia por IP.

> Cada búsqueda consume 100 unidades de la cuota gratuita diaria (10.000). Las peticiones de metadatos consumen 1 unidad y se reutilizan entre sesiones. **Actualizar serie** no lanza búsquedas globales cuando la playlist o el canal ya aportan novedades; si no, hace hasta 4 (2 si el canal ya aporta vídeos nuevos), acotadas al canal cuando está identificado. **Actualizar todas las favoritas** usa solo el escaneo barato. El botón manual **Búsqueda profunda** amplía la revisión del canal y de la playlist, evita el filtro por fecha y permite hasta 4 búsquedas globales solo si las fuentes baratas no dan nada.

## Buscar capítulos nuevos

Al **añadir una serie** desde un vídeo, al pulsar **Actualizar serie** y al pulsar **Actualizar todas las favoritas** se usa la misma búsqueda ampliada:

- Revisa las subidas recientes del canal de la serie y, si la serie tiene una playlist guardada (o puede detectarla en el canal), los elementos de esa lista en cada actualización.
- Usa la fecha de publicación de la última parte conocida como `publishedAfter` solo en búsquedas globales cuando no hay huecos de numeración; los vídeos antiguos del canal/playlist siguen evaluándose por relevancia para no perder capítulos mal fechados.
- Lee las descripciones de las partes conocidas para extraer el título real del drama (por ejemplo, `【Títulos】 Apocalipsis de la Lluvia Negra`), porque muchos canales usan el título del vídeo solo como resumen.
- Busca en YouTube con el título principal y añade el título real extraído de las descripciones como referencia. Si el canal de la serie está identificado, acota esas búsquedas a ese canal para localizar mejor las continuaciones. También añade consultas dirigidas al siguiente capítulo y a huecos de numeración.
- Busca también por los **alias manuales** de cada serie. Puedes añadir otros títulos de la misma historia (traducciones o títulos alternativos) desde la ficha de la serie; se combinan con el título principal en la misma consulta OR, así que no se multiplican las llamadas a la API.
- Amplía la búsqueda con **sinónimos en español** de las palabras principales del título (por ejemplo, `lluvia` → `precipitación`, `aguacero`, `chaparrón`; `apocalipsis` → `catástrofe`, `cataclismo`), porque las traducciones automáticas suelen cambiar unas palabras por otras. Los sinónimos se consultan en [rae-api.com](https://rae-api.com), se guardan en caché durante 60 días y, si la API falla o se agota su cuota, la búsqueda continúa con el título original.
- Si se configura el servicio semántico, genera el fingerprint de la serie en el primer refresco y clasifica en lote los candidatos para priorizar historias con atributos compartidos. El fingerprint queda guardado con la serie y se sincroniza con Drive.
- Añade automáticamente solo los vídeos cuyo título base coincide exactamente con el de la serie o con uno de sus alias (por ejemplo, «Mi drama» → «Mi drama - Parte 3» o «Mi drama | Final»).
- Las coincidencias por el título de la descripción y el resto de coincidencias parciales aparecen como **posibles capítulos**: puedes revisar el vídeo, ver el título detectado en la descripción, escribir o editar el número de capítulo, marcarlo como final, añadirlo o descartarlo. Al añadir una serie, los candidatos se incorporan a la vista previa y se guardan junto con ella.
- Cuando la playlist o el canal ya aportan novedades, se omite la búsqueda global para ahorrar cuota; el botón **Búsqueda profunda** amplía la revisión del canal y de la lista, puede reintentar la detección de playlist y evita el filtro por fecha, lanzando búsquedas globales (hasta 4) solo si las fuentes baratas no dan nada.

Los candidatos no se guardan hasta que los validas. Al añadir uno en una serie existente, la serie se sincroniza con Drive si hay una sesión activa.

## Cuenta de Google y sincronización con Drive

La sincronización usa **Google Drive** como almacenamiento y **GitHub Pages solo como hosting**. No hay backend propio: el navegador obtiene un access token OAuth2 y escribe un archivo `cdramalist.json` en la carpeta privada `appDataFolder` de tu Drive.

### Activar Google Drive en Google Cloud

1. Entra en [Credenciales de Google Cloud](https://console.cloud.google.com/apis/credentials) y crea o elige un proyecto.
2. Activa la [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com).
3. Configura la **pantalla de consentimiento** como _External_ y añade tu correo como usuario de prueba.
4. En **Permisos o scopes**, añade:
   - `https://www.googleapis.com/auth/drive.appdata`
   - `openid`, `email` y `profile` (suelen venir por defecto).
5. Pulsa **Crear credenciales → ID de cliente OAuth → Aplicación web**.
6. En **Orígenes JavaScript autorizados** añade, sin barra final:
   - `https://javiersanzgarcia.github.io`
   - `http://localhost:5173`
7. Copia el Client ID (termina en `.apps.googleusercontent.com`).
8. Configúralo de una de estas formas:
   - **Local:** crea un `.env` a partir de `.env.example` y pega el valor en `VITE_GOOGLE_CLIENT_ID`.

     ```bash
     cp .env.example .env
     ```

   - **GitHub Pages:** crea la variable de repositorio `VITE_GOOGLE_CLIENT_ID` en **Settings → Secrets and variables → Actions → Variables**.

El Client ID se lee solo de `VITE_GOOGLE_CLIENT_ID` (en local desde `.env`, en Pages desde la variable del repositorio). No se configura desde la app. El archivo `.env` no se sube al repositorio; solo se versiona `.env.example`.

### Cómo funciona la sincronización

| Acción                        | Qué hace                                                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Conectar con Google Drive** | Pide permiso `drive.appdata` y crea o lee `cdramalist.json` en la carpeta privada de la app.                        |
| **Sincronizar y combinar**    | Lee el archivo de Drive, une las series, el progreso y las etiquetas de ambos lados y vuelve a subir el resultado.  |
| **Subir**                     | Reemplaza el archivo de Drive con las series y etiquetas de este dispositivo.                                       |
| **Bajar**                     | Reemplaza las series y etiquetas de este dispositivo con las de Drive.                                              |
| **Sincronización automática** | Sube los cambios unos 2 segundos después de cualquier edición: series, progreso, etiquetas, alias, orden de partes… |

- Cada cuenta de Google tiene su propio archivo en su propio Drive.
- El token de acceso se guarda en `localStorage` solo hasta que caduca (≈1 h) y se borra al desconectar. Así se conserva al cerrar y volver a abrir la PWA. Si caducó y Google no puede renovarlo en silencio tras una acción tuya, pulsa **Reconectar**.
- Si no hay conexión, los cambios siguen guardándose en el dispositivo y se suben cuando vuelvas a sincronizar.
- Borrar una serie o pulsar **Borrar series y progreso** con la sincronización automática activa también borra esos datos en Drive.
- **Sincronizar y combinar** usa la unión de series y progreso. No resucita una serie borrada si el borrado ya se ha subido, pero si se combina con una copia antigua de Drive puede reaparecer.
- Al borrar una serie se guarda una **lápida** para propagar el borrado a los demás dispositivos. Pasados **30 días** esa lápida se purga sola, de modo que la lista y el archivo de Drive no crecen sin control ni acumulan duplicados al volver a añadir la misma serie.
- Las **etiquetas** se sincronizan en el mismo archivo. Al borrar una etiqueta también se guarda una lápida de 30 días y se quita de todas las series; la primera mezcla entre dispositivos une las asignaciones para no perder ninguna.
- Las **posiciones de reproducción** viajan con cada parte. Si dos dispositivos guardaron la misma parte, gana la más reciente; marcar una parte como vista borra su posición en ambos.

> **Privacidad:** el permiso `drive.appdata` solo da acceso a la carpeta privada de CdramaList. La app no puede leer ni modificar el resto de archivos de tu Google Drive. Si quieres revocar el acceso, hazlo desde [la configuración de tu cuenta de Google](https://myaccount.google.com/permissions).

## Stack

- **React 19** + **TypeScript**
- **Zustand** (estado global y persistencia local)
- **Vite 8**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **vite-plugin-pwa** (service worker + manifest instalable)

## Scripts

```bash
npm install      # instalar dependencias
npm run dev      # servidor de desarrollo en http://localhost:5173
npm run build    # compilar para producción (dist/)
npm run preview  # previsualizar la build
npm run lint     # lint con oxlint
```

## Estructura

```text
src/
├── components/          # UI reutilizable (iconos, barra, overlays, etc.)
├── store/               # estado global con Zustand y migración de localStorage
├── features/
│   ├── discovery/       # services/ (API, playlists, ranking, IA), types/, index.ts
│   ├── library/         # components/, hooks/ e index.ts
│   ├── playback/        # components/, services/ e index.ts
│   ├── series/          # components/, hooks/, services/, types/ e index.ts
│   ├── settings/        # components/ e index.ts
│   ├── sync/            # hooks/, services/, types/ e index.ts
│   └── tags/            # components/, hooks/, services/, types/ e index.ts
├── hooks/               # hooks globales (persistencia, revisión, hojas…)
├── pages/               # composición raíz de la app y overlays
├── styles/
│   └── colors.css       # paleta única de la app (tokens semánticos)
├── types/               # tipos globales de la aplicación
├── utils/               # funciones puras y constantes transversales
├── App.tsx              # entrada de la app
└── index.css            # Tailwind y estilos base
```

Cada feature expone su API pública desde su propio `index.ts`. Las importaciones internas siguen usando el alias `@/` y las rutas concretas para evitar ciclos entre módulos.

Las props de componente (`*Props`) se declaran en su propio archivo. Los tipos de dominio y los contratos compartidos entre módulos viven en `types/`; los contratos específicos de una implementación (handles, APIs externas) se quedan junto a su módulo. Usa `interface` para formas de objeto y `type` para uniones, intersecciones, mapped/conditional y alias derivados. La guía completa está en `AGENTS.md`.

### Colores

Todos los colores viven en `src/styles/colors.css`, que tiene dos capas: `--palette-*` declara cada tono base una sola vez y los tokens semánticos `--color-*` (`canvas`, `surface`, `ink`, `brand`, `success`, `warning`…) lo referencian con `var()`. Los componentes usan utilidades derivadas (`bg-canvas`, `text-ink-muted`, `border-line`, `bg-brand/10`), así que cambiar un tono base actualiza todos los tokens que lo comparten. Evita clases de paleta directas (`bg-zinc-900`, `text-rose-500`) y usar los `--palette-*` en componentes.

## Datos guardados

| Clave                | Contenido                                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------------------- |
| `cdramalist:zustand` | Series, etiquetas, partes, progreso, clave de YouTube, usuario de Google, preferencias de Drive y caché RAE |

Las claves anteriores de series, configuración y caché se migran automáticamente a `cdramalist:zustand`. El token de acceso de Drive se guarda temporalmente en `localStorage` (`cdramalist:driveToken`) para que la sincronización siga activa al cerrar y volver a abrir la PWA. Caduca en aproximadamente una hora y se elimina al detectarlo; si Google no puede renovarlo en silencio, hay que pulsar **Reconectar Google Drive**.

Puedes exportar una copia en JSON desde **Ajustes → Mis datos** e importarla en otro dispositivo. La copia incluye las series, sus etiquetas y las asignaciones entre ambas. La clave de YouTube y el token de Drive nunca se incluyen en esa exportación.

## Instalar en Android

La PWA necesita HTTPS (o `localhost`) para registrarse:

1. Abre la app en Chrome para Android.
2. Toca el menú **⋮** y elige **«Añadir a pantalla de inicio»** o **«Instalar aplicación»**.
3. También puedes usar el botón de descarga que aparece en la cabecera de la app.

## Despliegue en GitHub Pages

El repositorio incluye el workflow `.github/workflows/deploy.yml`, que compila y publica la app en GitHub Pages en cada push a `main`.

1. Sube el repositorio a GitHub (rama `main`).
2. En GitHub, entra en **Settings → Pages → Build and deployment** y selecciona **GitHub Actions** como _Source_.
3. En **Settings → Secrets and variables → Actions**, crea `VITE_GOOGLE_CLIENT_ID` como variable. Si usas la similitud semántica, añade también `VITE_SEMANTIC_API_URL` como variable con la URL del Worker. Es una URL pública, no una credencial: la clave de Cloudflare permanece en el Worker.
4. Ve a la pestaña **Actions** y espera a que termine el workflow **Deploy to GitHub Pages**.
5. La app quedará disponible en:

```text
https://TU_USUARIO.github.io/cdramaList/
```

La ruta base se detecta automáticamente en GitHub Actions a partir del nombre del repositorio (`/cdramaList/`), por lo que no hace falta cambiar `vite.config.ts`. En local se sigue usando `/`.

También puedes desplegar la carpeta `dist/` en cualquier otro hosting estático con HTTPS (Netlify, Vercel, Cloudflare Pages…).
