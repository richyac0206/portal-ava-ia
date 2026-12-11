# AVA IA · Conector Marcanet 2.0

Extensión para Chrome o Edge que consulta **Marcanet 2.0 (IMPI)** directamente y entrega los resultados listos para AVA IA, sin capturas ni PDFs.

## Qué hace
- **Búsqueda fonética** (como la del IMPI, umbral 75; requiere clase), **simple** (la palabra contenida en la denominación) y **simple con sinónimos**.
- Filtra por clases de Niza y recorre todas las páginas (hasta 500 resultados por consulta, con una pausa entre páginas).
- **Ficha del expediente**: titular, apoderado, licenciatarios, fechas, vigencia, productos y servicios por clase, códigos de Viena y la liga a sus documentos en ViDoc.
- Botones **Copiar para AVA** (resultados marcados o ficha) y **Descargar CSV**.

## Instalación (una vez por equipo)
1. Abre `chrome://extensions` (en Edge: `edge://extensions`).
2. Activa el **Modo de desarrollador**.
3. Haz clic en **Cargar descomprimida** y elige esta carpeta (`conector-marcanet`).
4. Fija el ícono en la barra. Al hacer clic se abre una **ventanita** bajo el ícono para traer fichas por número; su enlace "Abrir el Conector completo" abre la búsqueda por denominación en una pestaña.

## Uso con AVA IA
- **Búsqueda de viabilidad:** busca, deja marcados los antecedentes relevantes, **Copiar marcados para AVA** y pégalo en AVA IA → Búsqueda → "pega aquí el texto de los resultados".
- **Oficios (expediente y todas las anterioridades de un jalón):** en AVA IA → Oficios, después de leer el oficio, botón **Copiar números para el Conector**. Haz clic en el ícono del Conector: en la ventanita, **Pegar números** y **Traer fichas y copiar** (busca por número de expediente o de registro y las copia solas). Lo mismo sirve en Búsqueda, paso 3, para los posibles obstáculos. Pégalas en AVA IA → "Completar con la base del IMPI" → **Leer ficha del IMPI**: el portal propone titular, clases, productos, estatus y vigencia del expediente y de cada anterioridad, con notas para la estrategia (por ejemplo, posible caducidad).
- **Fichas sueltas:** botón **Ficha** → **Copiar ficha para AVA** y pégala en AVA IA → Nuevo oficio → "Completar con la base del IMPI".

## Importante
- Usa los mismos servicios públicos que la página de Marcanet 2.0. No son una API documentada: si el IMPI cambia la página, hay que ajustar `marcanet.js`.
- Es para consultas puntuales del equipo, no para descargas masivas.
- Los resultados son orientativos; verifica siempre en la fuente oficial.
