# Meteoro IA

Módulo web de reportes ciudadanos e inteligencia artificial para identificar y organizar incidencias relacionadas con lluvias intensas y otros efectos del Fenómeno El Niño en Trujillo y La Libertad.

## Objetivo

Facilitar que la ciudadanía registre incidencias con descripción, evidencia y ubicación. El sistema analiza cada reporte para sugerir una categoría, prioridad orientativa y posibles reportes relacionados. Las sugerencias de IA deben ser revisadas por un responsable antes de considerarse verificadas.

## Alcance del módulo

- Portal web responsive para registrar incidencias.
- Panel web administrativo para revisar, validar y dar seguimiento.
- API REST independiente para integrar el módulo con otras soluciones de la hackatón.
- Persistencia de reportes y ubicaciones geográficas.
- Servicio de IA desacoplado para clasificación y búsqueda de reportes similares.
- Diseño pensado para conexiones limitadas y uso desde celulares.

## Arquitectura prevista

| Parte | Tecnología prevista | Responsabilidad |
|---|---|---|
| Frontend | Angular | Portal ciudadano y panel administrativo |
| Backend | Java + Spring Boot | API REST, reglas de negocio y persistencia |
| Base de datos | PostgreSQL + PostGIS | Reportes y datos geográficos |
| IA | Servicio independiente con Ollama/Qwen y BGE-M3 | Clasificación y similitud semántica |
| Mapas | Leaflet + OpenStreetMap | Visualización de incidencias |

Las versiones y el despliegue se definirán al preparar los entornos de desarrollo. La IA no reemplaza la evaluación de autoridades ni constituye una declaración oficial de riesgo.

## Estructura

```text
meteoro-ia/
├── backend-spring/  # API Java / Spring Boot
├── frontend-angular/ # Aplicación web Angular
├── ai-service/      # Adaptador y lógica de IA
├── database/        # Esquema y migraciones SQL
└── docs/            # Arquitectura y contratos de integración
```

## Documentos

- [Arquitectura](docs/architecture.md)
- [Contrato inicial de API](docs/api-contract.md)
- [Borrador del pitch de una página](docs/pitch-propuesta.md)
- [Esquema inicial de base de datos](database/schema.sql)

## Estado del proyecto

Etapa inicial: definición de arquitectura, contratos y estructura para el desarrollo colaborativo de la I Hackatón Cibertec Trujillo — Desafío Legión.

## Principios de trabajo

1. Mantener este módulo independiente de los demás equipos.
2. Integrar con otros módulos mediante contratos HTTP documentados.
3. Tratar la clasificación y prioridad de IA como sugerencias sujetas a revisión.
4. No eliminar automáticamente reportes que parezcan duplicados.
5. No subir credenciales, archivos `.env`, datos personales ni evidencias privadas al repositorio.
6. Citar y conservar la procedencia de cualquier dato oficial que se incorpore.

## Licencia

Pendiente de definir por el equipo.
