# Plan del Portal AVA IA

## Decisiones de diseño

| Decisión | Elección | Por qué |
|---|---|---|
| Quién paga la IA | Cada usuario, con su cuenta de Claude | El despacho no carga con el costo de tokens; los límites los gestiona Claude. |
| Varios despachos | Una copia del portal por despacho | Los datos compartidos de una copia los ve todo el que tiene acceso; con copias separadas cada despacho tiene sus datos aparte. |
| Datos del despacho | En el Perfil del despacho, nunca en el código | El mismo código sirve a cualquier despacho. |
| Estilos | Por usuario y por módulo | Cada abogado conserva su forma de escribir en cada tipo de documento. |
| Formatos y machotes | Paquete base separado del código, anonimizado | Se puede incluir o excluir por copia; nunca lleva datos de clientes. |
| Crecimiento | Llamadas a la IA y al almacenamiento concentradas en pocas funciones | Facilita pasar a un servidor propio con la API de Claude (multiempresa, pagos). |

## Fases

| Fase | Contenido | Estado |
|---|---|---|
| 1. Base del portal | Interfaz tipo portal; Oficios, Búsqueda, Clasificación, Consultas; estilos por módulo; perfil del despacho | ✅ Hecha |
| 2. Clientes y roles | Directorio de clientes frecuentes; roles (administrador, socio/revisor, asociado, asistente); flujo de visto bueno (borrador → en revisión → con cambios → aprobado) y bitácora | Siguiente |
| 3. Contratos | Cotitularidad, cesión, licencia, distribución y más; banco de cláusulas; datos del cliente precargados; machotes propios del usuario | ✅ Hecha (guía base de cotitularidad, cesión, licencia, obra por encargo, colaboración y coexistencia; español, inglés o doble columna). Falta: datos de clientes precargados (fase 2) |
| 4. Cotizaciones | Honorarios + derechos del IMPI, IVA y tipo de cambio; conectadas a los reportes | ✅ Hecha |
| 5. Reportes de concesión | Del título de registro al reporte, con vigencia y declaración de uso; **traducción al inglés del título** para clientes que no hablan español, como traducción de cortesía, sin sellos ni logotipos oficiales del IMPI | ✅ Hecha |
| 6. Cartas frecuentes | Consentimiento o coexistencia, requerimiento, poderes, instrucciones a corresponsales | ✅ Hecha |
| 7. Revisión de contratos | Contratos de terceros: puntos de PI con semáforo de riesgo y redacción alternativa | ✅ Hecha |
| 8. Memos y noticias | De la publicación en el DOF al memo para clientes, con sugerencia de destinatarios | ✅ Hecha |
| 9. Asistente AVA | Chat que consulta clientes y expedientes, además de PI y derecho | Pendiente |
| 10. Marcanet 2.0 | Extensión de navegador "Enviar a AVA" y solicitud de acceso a datos al IMPI | 🟡 Extensión hecha (conector-marcanet); falta envío directo al portal |
| 11. Extras | Agenda de plazos, vigilancia de la Gaceta | Pendiente |

## Roles y visto bueno (fase 2)

| Rol | Puede |
|---|---|
| Administrador | Usuarios, formatos, cláusulas, tarifas y clientes |
| Socio / revisor | Aprobar, devolver con cambios o rechazar |
| Asociado / redactor | Generar documentos y mandarlos a revisión |
| Asistente | Capturar clientes, subir oficios y títulos, consultar plazos |

Los documentos que requieren visto bueno solo se descargan como borrador hasta que un socio los aprueba; el Word aprobado lleva "Aprobado por [nombre], [fecha]".

## Integración con Marcanet 2.0

Un artefacto no puede consultar sitios externos. Opciones, en orden de recomendación:

1. **Extensión de navegador "Enviar a AVA":** el usuario busca en Marcanet y con un clic manda resultados o fichas al portal. Estable y sin problemas legales.
2. **Acceso a datos del IMPI:** solicitud formal de una API o de datos abiertos.
3. **Consulta automática desde un servidor propio:** solo con el camino B, sujeta a los términos de uso del sitio.
