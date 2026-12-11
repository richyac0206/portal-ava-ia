# Portal AVA IA

**Portal de trabajo con IA para despachos de propiedad intelectual en México.**
Convierte un oficio del IMPI en el reporte para el cliente o en la contestación, prepara búsquedas de viabilidad para Marcanet, clasifica productos y servicios conforme a Niza y responde consultas jurídicas, siempre con el estilo de redacción de cada abogado y listo en Word.

> **English summary.** AVA IA is an AI work portal for Mexican IP law firms. It reads official actions from the Mexican Trademark Office (IMPI) from a photo or PDF and drafts the client report or the formal response, prepares trademark clearance searches, suggests Nice classifications and answers legal questions — in each lawyer's own writing style, exported to Word. It runs as a Claude artifact: every user works with their own Claude account, so the firm carries no AI token costs.

**Demo en vivo:** https://claude.ai/artifact/WEovfmDLyusPL9T8ZgN3FT (se abre con una cuenta de Claude)
**Video:** [ENLACE AL VIDEO]

![Inicio del portal](docs/capturas/inicio.png)

---

## El problema

En un despacho de PI, buena parte del día se va en trabajo repetitivo y de alto riesgo:

- Leer cada oficio del IMPI, extraer expediente, folio, objeciones y anterioridades, calcular el plazo y redactar el reporte al cliente y la contestación.
- Preparar búsquedas de viabilidad: proponer clases, criterios de búsqueda, revisar resultados de Marcanet uno por uno y redactar el informe.
- Mantener el estilo del despacho cuando escriben varias personas.

Un error de plazo, un folio equivocado o un residuo de otro caso tiene consecuencias para el cliente.

## La solución

| Módulo | Qué hace |
|---|---|
| **Oficios** | Foto o PDF del oficio → lectura de datos (expediente, folio, signo, titular, clases, objeciones, anterioridades) → cálculo del plazo y la prórroga → reporte al cliente (ES/EN) y/o contestación al IMPI → revisión independiente por un segundo paso de IA → Word. |
| **Búsqueda** | Signo y productos → clases de Niza y criterios para Marcanet (y códigos de Viena si hay diseño) → clasificación por riesgo de los resultados → análisis de vigencia, declaración de uso y vulnerabilidad de cada antecedente → informe de viabilidad en Word. |
| **Clasificación** | Descripción del negocio → clases y redacción aceptable para el IMPI, marcando cada término como Niza, IMPI o por verificar. |
| **Consultas** | Chat jurídico de PI y derecho mexicano, con documentos e imágenes adjuntos. |
| **Mis estilos** | Cada usuario sube sus propios escritos y el portal genera su guía de estilo, **por módulo**. Los documentos salen con su estructura, fórmulas y tono. |
| **Perfil del despacho** | Apoderado, domicilio, correo de notificaciones y autorizados, compartidos con el equipo. No hay datos de ningún despacho escritos en el código. |

### Conector Marcanet 2.0

[`conector-marcanet/`](conector-marcanet/) es una extensión para Chrome o Edge que consulta **Marcanet 2.0 del IMPI** directamente: búsqueda fonética, simple y con sinónimos, filtrada por clase, y la ficha completa de cada expediente (titular, vigencia, productos, códigos de Viena, oficios y liga a ViDoc). Con un clic copia los resultados o la ficha en el formato que el portal ya sabe leer. **Ya no hay que subir capturas ni PDFs.**

Es importante porque el 31 de diciembre de 2026 dejan de funcionar el Marcanet anterior, ClasNiza y MARCia. Instalación y uso en su [README](conector-marcanet/README.md).

### Salvaguardas

- **Nada se inventa:** artículos, tesis y tarifas dudosos se marcan como `[VERIFICAR]`; los datos faltantes quedan como marcadores resaltados en el Word.
- **Revisión independiente:** un segundo paso, que solo ve el oficio y el borrador, corrige datos y lista lo que no pudo confirmar.
- **El usuario confirma:** los datos tomados de la ficha pública del IMPI se proponen y el abogado decide cuáles aplicar.
- **Confidencialidad:** las imágenes del oficio no se guardan; los estilos de cada usuario son privados; ningún formato con datos de clientes forma parte del código.

### Capturas

| Oficios | Búsqueda |
|---|---|
| ![Oficios](docs/capturas/nuevo.png) | ![Búsqueda](docs/capturas/busqueda.png) |
| **Mis estilos (por módulo)** | **Perfil del despacho** |
| ![Mis estilos](docs/capturas/estilos.png) | ![Perfil del despacho](docs/capturas/despacho.png) |

También funciona en tema oscuro ([captura](docs/capturas/inicio-oscuro.png)) y en teléfono, con el menú como barra horizontal.

## Arquitectura

```
┌──────────────────────────── claude.ai ────────────────────────────┐
│  Portal AVA IA (artefacto: un solo index.html)                    │
│                                                                   │
│  Interfaz y lógica ── claude.use("sample") ──► Claude (cuenta del  │
│  (HTML/CSS/JS)                                  usuario que abre)  │
│        │                                                          │
│        ├── claude.use("db") ──► datos del artefacto                │
│        │     • data/users/<id>/  estilos privados de cada usuario  │
│        │     • despacho/perfil   perfil compartido (solo editores) │
│        └── claude.use("downloads") ──► Word (.docx) generado en    │
│                                         el navegador               │
└───────────────────────────────────────────────────────────────────┘
```

- **Cero costo de tokens para el despacho.** Cada consulta a la IA se hace con la cuenta de Claude de quien abre el portal.
- **Una copia por despacho.** Cada despacho publica su propia copia; sus datos (perfil, estilos y, en fases siguientes, clientes y cláusulas) no se mezclan con los de otro.
- **Sin servidor propio.** Los Word se arman en el navegador (JSZip); los PDF y Word de entrada se leen en el navegador (pdf.js, mammoth).
- **Datos del IMPI sin capturas.** El conector de Marcanet 2.0 corre en el navegador del usuario, consulta los mismos servicios públicos que la página del IMPI y entrega el texto al portal; no hay servidor intermedio.
- **Preparado para crecer.** El plan contempla pasar a un servidor propio con la API de Claude (multiempresa, pagos) aprovechando la interfaz, las instrucciones y la generación de Word.

## Cómo usarlo

**Opción 1 — Demo:** abre el enlace de la demo con una cuenta de Claude.

**Opción 2 — Tu propia copia:**
1. Descarga [`portal/index.html`](portal/index.html).
2. En Claude, pide: *"Publica este archivo como artefacto con las capacidades `sample` (con imágenes), `db`, `downloads` y `user`."*
3. Abre tu copia, llena **Perfil del despacho** y, si quieres, crea tus estilos en **Mis estilos**.
4. Compártela con tu equipo desde **Share**.

> Abrir `index.html` directamente en el navegador muestra la interfaz, pero la IA, el guardado y las descargas solo funcionan dentro de Claude.

## Hoja de ruta

Ver [`docs/plan.md`](docs/plan.md). Ya funcionan: Oficios, Búsqueda, Clasificación, Consultas, **Contratos**, **Reportes de concesión con traducción al inglés del título**, **Cartas frecuentes**, **Cotizaciones**, **Memos y noticias** y **Revisión de contratos de terceros**, cada uno con guía base y estilos propios del usuario, más el conector de Marcanet 2.0. Siguen: directorio de clientes, roles y visto bueno, asistente con acceso a clientes y envío directo de Marcanet 2.0 al portal.

## Aviso

Herramienta de apoyo para abogados. Todo documento generado es un **borrador** que requiere revisión y firma de un abogado titulado. Plazos, costos y antecedentes registrales son orientativos y deben verificarse con las fuentes oficiales del IMPI.

## Tecnología

HTML, CSS y JavaScript sin framework · Claude (artefactos de claude.ai) · [pdf.js](https://mozilla.github.io/pdf.js/) · [mammoth.js](https://github.com/mwilliamson/mammoth.js) · [JSZip](https://stuk.github.io/jszip/) · Public Sans.

## Licencia

[PolyForm Noncommercial 1.0.0](LICENSE.md). Puedes ver, probar y modificar el código para fines **no comerciales** (estudio, investigación, evaluación, uso personal, instituciones educativas o públicas).

**Cualquier uso comercial requiere autorización por escrito del autor**, incluido usar el portal en un despacho o empresa para atender clientes. Para solicitarla, abre un *issue* en este repositorio.

> **License.** [PolyForm Noncommercial 1.0.0](LICENSE.md). Noncommercial use only; any commercial use, including use by a law firm or business to serve clients, requires the author's written permission.
