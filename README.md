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
- [Pruebas de reportes relacionados](docs/pruebas-reportes-similares.md)

## Estado del proyecto

Backend funcional en local:

- [x] `POST /api/v1/reports`: registro de reportes con ubicación PostGIS y código de seguimiento.
- [x] `GET /api/v1/public/reports/{trackingCode}`: consulta pública del estado.
- [x] Clasificación con Qwen (`qwen3:4b`) vía Ollama: categoría, prioridad, resumen y confianza.
- [x] Embeddings con BGE-M3 (`bge-m3`) vía Ollama y sugerencia de reportes relacionados por texto, distancia y tiempo.
- [x] Frontend Angular responsive: reporte con mapa (Leaflet) y seguimiento por código. Ver [frontend-angular/README.md](frontend-angular/README.md).
- [ ] Panel administrativo y evidencia fotográfica.
- [ ] Autenticación para los endpoints `/admin`.

## Ejecución local del backend

1. Crear la base `meteoro_ia` y ejecutar `database/schema.sql`.
   Si la base ya existía, ejecutar solo las migraciones nuevas de `database/migrations/` (por ejemplo `002_report_embeddings.sql`).
2. Tener Ollama corriendo con los modelos:
   ```powershell
   ollama pull qwen3:4b
   ollama pull bge-m3
   ```
3. Configurar `DB_URL`, `DB_USERNAME` y `DB_PASSWORD` (ver `backend-spring/.env.example`) y ejecutar `MeteoroApplication`.
4. Para reportes creados antes de los embeddings:
   ```powershell
   curl.exe -i -X POST "http://localhost:8080/api/v1/admin/reports/embeddings/backfill?limit=50"
   ```
5. Ver reportes relacionados de un reporte:
   ```powershell
   curl.exe -i "http://localhost:8080/api/v1/admin/reports/{reportId}/related"
   ```

Más detalles en el [contrato de API](docs/api-contract.md).

## Principios de trabajo

1. Mantener este módulo independiente de los demás equipos.
2. Integrar con otros módulos mediante contratos HTTP documentados.
3. Tratar la clasificación y prioridad de IA como sugerencias sujetas a revisión.
4. No eliminar automáticamente reportes que parezcan duplicados.
5. No subir credenciales, archivos `.env`, datos personales ni evidencias privadas al repositorio.
6. Citar y conservar la procedencia de cualquier dato oficial que se incorpore.

## Licencia

Pendiente de definir por el equipo.

## Panel de revisión (`/panel`)

El equipo que atiende los reportes entra en `http://localhost:4200/panel`. Para activarlo, define la clave **solo en tu equipo** antes de iniciar el backend (no la subas al repositorio):

```powershell
$env:ADMIN_API_KEY = "una-clave-larga-y-propia"
```

Sin `ADMIN_API_KEY` los endpoints `/api/v1/admin/**` responden 503 (deshabilitados). Desde el panel se confirma la categoría y la prioridad, se cambia el estado y se escribe un mensaje que el ciudadano ve en su seguimiento.
