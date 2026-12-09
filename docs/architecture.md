# Arquitectura inicial

## 1. Propósito

Meteoro IA es el módulo web de reportes ciudadanos para la I Hackatón Cibertec Trujillo — Desafío Legión. Su responsabilidad es recibir, clasificar y facilitar el seguimiento de incidencias relacionadas con lluvias intensas y otros efectos del Fenómeno El Niño.

El módulo se desarrolla de manera independiente para integrarse posteriormente con los demás componentes mediante API REST.

## 2. Componentes

| Componente | Tecnología prevista | Responsabilidad |
|---|---|---|
| Portal y panel | Angular | Registro ciudadano y gestión administrativa |
| API principal | Java + Spring Boot | Reglas de negocio, validación, persistencia y API pública |
| Base de datos | PostgreSQL + PostGIS | Reportes, estados, análisis y coordenadas |
| Servicio de IA | Servicio HTTP independiente | Clasificación de texto y búsqueda de reportes similares |
| Mapas | Leaflet + OpenStreetMap | Mostrar incidencias con ubicación disponible |

La versión exacta de cada framework y la tecnología interna del servicio de IA se fijarán al configurar el entorno. Se prioriza reutilizar los modelos y la experiencia de IA ya probados por el equipo, sin acoplar el backend a un proveedor concreto.

## 3. Flujo principal

1. El ciudadano completa un formulario con una descripción y la ubicación de la incidencia.
2. El backend valida los datos mínimos y registra el reporte con estado `RECEIVED`.
3. El backend solicita un análisis al servicio de IA.
4. La IA devuelve una categoría sugerida, prioridad orientativa, resumen, nivel de confianza del modelo y posibles reportes relacionados.
5. El backend guarda el resultado y actualiza el estado a `AI_ANALYZED`.
6. Un administrador revisa la evidencia y puede confirmar o corregir categoría y prioridad.
7. El administrador actualiza el seguimiento hasta que la incidencia se resuelva.

El análisis de IA puede ejecutarse de forma asíncrona para que una demora del modelo no impida registrar el reporte. Mientras se procesa, el ciudadano recibe un código de seguimiento.

## 4. Categorías iniciales

- `FLOODING`: inundación o aniego.
- `LANDSLIDE`: huaico o deslizamiento.
- `SEWER_OVERFLOW`: desborde o colapso de desagüe.
- `ROAD_BLOCKED`: vía bloqueada.
- `INFRASTRUCTURE_DAMAGE`: infraestructura dañada.
- `PUBLIC_SERVICES_AFFECTED`: servicio público afectado.
- `OTHER`: otra incidencia.

El catálogo es inicial y puede ajustarse con el mentor y el equipo, procurando mantener los mismos códigos en frontend, backend e IA.

## 5. Prioridad orientativa

- `LOW`
- `MEDIUM`
- `HIGH`
- `CRITICAL`

La prioridad generada por IA es una recomendación para organizar la revisión, no una evaluación oficial del riesgo ni una instrucción de evacuación. Los reportes con posible peligro inmediato deben derivarse a los canales oficiales de emergencia. La clasificación requiere revisión humana.

## 6. Estados del reporte

- `RECEIVED`: reporte registrado.
- `AI_ANALYZED`: análisis automático disponible.
- `UNDER_REVIEW`: pendiente de revisión administrativa.
- `VERIFIED`: incidencia verificada por un responsable.
- `IN_PROGRESS`: atención o seguimiento en curso.
- `RESOLVED`: incidencia marcada como resuelta.
- `REJECTED`: reporte descartado por un responsable, indicando motivo.

Los cambios de estado deben conservar un historial.

## 7. Detección de reportes similares

La similitud semántica se utiliza para sugerir reportes que podrían describir el mismo evento. La comparación debe considerar también proximidad geográfica y tiempo. Nunca se elimina ni se oculta automáticamente un reporte por parecer duplicado: puede contener evidencia adicional o describir una afectación distinta.

## 8. Datos geográficos y evidencias

- Las coordenadas se reciben en WGS84 (latitud y longitud).
- PostGIS permite consultas geográficas y visualización de reportes en un mapa.
- Las fotografías se guardan en almacenamiento de archivos; la base de datos conserva una referencia, metadatos y vínculo con el reporte.
- No se deben subir fotografías privadas ni datos personales al repositorio Git.

## 9. Integración con otros módulos

Los demás equipos consumirán los endpoints documentados en [api-contract.md](api-contract.md). No deben consultar directamente nuestras tablas ni depender de clases internas de Spring Boot.

Los contratos se versionan bajo `/api/v1`. Los cambios incompatibles requerirán una nueva versión o un periodo de compatibilidad.

## 10. Consideraciones de calidad

- Diseño responsive para celulares y computadoras.
- Formularios breves y mensajes claros.
- Manejo de errores de red y reintentos controlados.
- No depender de que la IA responda para aceptar un reporte.
- Validación de archivos y campos de entrada.
- Acceso administrativo protegido.
- Minimización de datos personales.
- Registro de quién valida o modifica una incidencia.
