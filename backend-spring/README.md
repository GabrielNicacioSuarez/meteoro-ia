# Backend — Meteoro IA

API REST de reportes ciudadanos construida con Java 25 y Spring Boot 4.2.0.

## Requisitos

- JDK 25.
- Apache Maven 3.6.3 o superior.
- PostgreSQL con la extensión PostGIS disponible.
- Base de datos local llamada `meteoro_ia` (o ajustar `DB_URL`).

## Preparar la base de datos

1. En PostgreSQL, crea una base de datos llamada `meteoro_ia`.
2. Conéctate a esa base desde DBeaver.
3. Abre y ejecuta el archivo `database/schema.sql` del repositorio.
4. Configura las variables `DB_URL`, `DB_USERNAME` y `DB_PASSWORD`.

El backend utiliza `ddl-auto: validate`: valida que el esquema exista, pero no crea ni modifica automáticamente las tablas.

## Configurar variables en PowerShell

Ejecuta estos comandos en la misma ventana en la que iniciarás el backend. Sustituye el usuario y la contraseña por los de tu PostgreSQL local.

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/meteoro_ia"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "TU_CLAVE_LOCAL"
```

No guardes tu contraseña en GitHub.

## Ejecutar

Desde esta carpeta:

```powershell
mvn spring-boot:run
```

La API iniciará en `http://localhost:8080`.

## Configurar Ollama

El backend se conecta al servicio local de Ollama mediante estas variables opcionales:

- `OLLAMA_BASE_URL`: por defecto `http://localhost:11434`.
- `OLLAMA_CHAT_MODEL`: por defecto `qwen3:4b`.

Antes de ejecutar el backend, inicia Ollama y verifica que el modelo exista:

```powershell
ollama list
Invoke-RestMethod http://localhost:11434/api/tags
```

Al registrar un reporte, el backend guarda primero la incidencia y después solicita una clasificación a Qwen. Si Ollama no está disponible o la respuesta no puede validarse, el reporte se conserva en estado `RECEIVED` y el error queda registrado en el log. Si el análisis es válido, se guardan categoría, prioridad orientativa, resumen, confianza reportada por el modelo y nombre del modelo; el estado pasa a `AI_ANALYZED`.

La llamada a IA es síncrona en esta primera versión, por lo que el POST puede tardar mientras Qwen genera la respuesta. Se evaluará pasarla a segundo plano después de validar el prototipo.

## Endpoints implementados

### Registrar reporte

`POST /api/v1/reports`

Ejemplo:

```json
{
  "description": "Se está acumulando agua de lluvia frente a varias viviendas.",
  "occurredAt": "2026-12-09T18:00:00Z",
  "location": {
    "latitude": -8.0800,
    "longitude": -79.0500
  },
  "addressReference": "Referencia de ejemplo en Trujillo"
}
```

Respuesta esperada: `201 Created` con `reportId`, `trackingCode`, `status` y `createdAt`.

### Consultar seguimiento público

`GET /api/v1/public/reports/{trackingCode}`

Devuelve el código, estado, categoría disponible y fechas. No expone descripción, ubicación precisa ni datos personales.

## Alcance actual

Esta primera iteración implementa el registro y seguimiento básico. La autenticación administrativa, la carga de fotografías, el análisis IA, el mapa y el historial de cambios se implementarán en siguientes etapas.

## Seguridad

El endpoint de registro está abierto para el prototipo. Antes de desplegar públicamente, deberán añadirse controles contra abuso, límites de solicitudes, validación reforzada y protección de los endpoints administrativos.
