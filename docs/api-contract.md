# Contrato inicial de API — Meteoro IA

Este documento define el contrato entre el portal Angular, el backend Meteoro IA y los módulos de otros equipos. Es una primera versión de trabajo; se actualizará al implementar y probar los endpoints.

## Convenciones

- Base path: `/api/v1`
- Formato de intercambio: JSON UTF-8.
- Fechas y horas: ISO 8601 en UTC.
- Identificadores internos: UUID.
- Coordenadas: latitud y longitud WGS84.
- Los endpoints administrativos requieren autenticación y autorización; el mecanismo se definirá en la implementación.
- No exponer datos personales ni notas internas en consultas públicas.

## Catálogos

### Categoría

`FLOODING`, `LANDSLIDE`, `SEWER_OVERFLOW`, `ROAD_BLOCKED`, `INFRASTRUCTURE_DAMAGE`, `PUBLIC_SERVICES_AFFECTED`, `OTHER`.

### Prioridad sugerida

`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.

### Estado

`RECEIVED`, `AI_ANALYZED`, `UNDER_REVIEW`, `VERIFIED`, `IN_PROGRESS`, `RESOLVED`, `REJECTED`.

## 1. Registrar reporte ciudadano

`POST /api/v1/reports`

Request:

```json
{
  "description": "El agua de la lluvia se está acumulando frente a varias viviendas.",
  "occurredAt": "2026-12-09T17:30:00Z",
  "location": {
    "latitude": -8.0800,
    "longitude": -79.0500
  },
  "addressReference": "Referencia proporcionada por el ciudadano"
}
```

`occurredAt` y `addressReference` pueden ser nulos si el ciudadano no conoce esos datos. La descripción y la ubicación deben validarse antes de registrar.

Response — `201 Created`:

```json
{
  "reportId": "uuid",
  "trackingCode": "codigo-no-secuencial",
  "status": "AI_ANALYZED",
  "suggestedCategory": "FLOODING",
  "suggestedPriority": "MEDIUM",
  "aiSummary": "Posible acumulación de agua por lluvias.",
  "aiConfidence": 0.86,
  "createdAt": "2026-12-09T18:00:00Z"
}
```

El código de seguimiento debe ser difícil de adivinar. Si el análisis de IA no está disponible o falla su validación, el reporte se conserva en estado `RECEIVED` y los campos de clasificación quedan en `null`. La llamada a IA es síncrona en esta primera versión. La consulta pública asociada solo devuelve información no sensible.

## 2. Adjuntar evidencia

`POST /api/v1/reports/{reportId}/evidence`

- Content-Type: `multipart/form-data`.
- Campo: `file`.
- El backend valida tipo y tamaño, almacena el archivo fuera del repositorio y registra su referencia.
- No se aceptan ejecutables ni formatos no permitidos.

Response — `201 Created`:

```json
{
  "evidenceId": "uuid",
  "reportId": "uuid",
  "uploadedAt": "2026-12-09T18:02:00Z"
}
```

Los límites de tamaño y formatos permitidos se definirán al configurar el almacenamiento.

## 3. Consultar estado público

`GET /api/v1/public/reports/{trackingCode}`

Response — `200 OK`:

```json
{
  "trackingCode": "codigo-no-secuencial",
  "status": "AI_ANALYZED",
  "category": "FLOODING",
  "createdAt": "2026-12-09T18:00:00Z",
  "lastUpdatedAt": "2026-12-09T18:03:00Z"
}
```

No incluir nombre, teléfono, correo, evidencia privada, notas de revisión ni información de otros ciudadanos.

## 4. Listar reportes para administración

`GET /api/v1/admin/reports?status=UNDER_REVIEW&category=FLOODING&page=0&size=20`

Requiere autenticación administrativa. Debe soportar paginación y filtros opcionales por estado, categoría y rango de fecha.

## 5. Consultar detalle administrativo

`GET /api/v1/admin/reports/{reportId}`

Devuelve descripción, ubicación, evidencias autorizadas, historial, análisis de IA y decisiones humanas. Requiere rol autorizado.

## 6. Consultar reportes para mapa

`GET /api/v1/admin/reports/map?south=-8.15&west=-79.10&north=-8.00&east=-78.95`

Devuelve solo los campos necesarios para los marcadores del mapa y respeta los permisos del usuario.

## 7. Revisar y validar una clasificación

`PATCH /api/v1/admin/reports/{reportId}/review`

Request:

```json
{
  "confirmedCategory": "FLOODING",
  "confirmedPriority": "HIGH",
  "decisionNotes": "Se revisó la descripción y la evidencia adjunta."
}
```

La revisión humana prevalece sobre la sugerencia de IA. Debe registrarse el responsable y la fecha de revisión.

## 8. Actualizar estado

`PATCH /api/v1/admin/reports/{reportId}/status`

Request:

```json
{
  "status": "IN_PROGRESS",
  "note": "Se deriva para seguimiento."
}
```

Los cambios válidos de estado se controlan en el backend y se guardan en el historial.

## 9. Contrato interno del análisis de IA

Este contrato es entre el backend y el servicio de IA; no es un endpoint público.

Request:

```json
{
  "reportId": "uuid",
  "description": "El agua de la lluvia se está acumulando frente a varias viviendas.",
  "location": {
    "latitude": -8.0800,
    "longitude": -79.0500
  },
  "occurredAt": "2026-12-09T17:30:00Z"
}
```

Response:

```json
{
  "reportId": "uuid",
  "suggestedCategory": "FLOODING",
  "suggestedPriority": "MEDIUM",
  "summary": "Posible acumulación de agua por lluvias.",
  "confidence": 0.86,
  "relatedReportIds": [],
  "model": "modelo-configurado",
  "analyzedAt": "2026-12-09T18:03:00Z"
}
```

`confidence` es una puntuación orientativa entregada por el modelo, no una probabilidad calibrada ni una medición oficial de riesgo. Si el modelo no puede clasificar con suficiente información, debe devolver una categoría conservadora como `OTHER` y explicar la incertidumbre.

## Códigos HTTP esperados

- `200`: consulta o actualización correcta.
- `201`: recurso creado.
- `400`: datos inválidos.
- `401`: falta autenticación.
- `403`: no autorizado.
- `404`: recurso no encontrado.
- `409`: conflicto de estado o duplicidad de una operación.
- `413`: archivo demasiado grande.
- `415`: tipo de archivo no admitido.
- `500`: error interno.

Los mensajes de error no deben incluir trazas, credenciales ni datos sensibles.
