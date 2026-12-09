# Frontend — Angular

Aplicación web responsive de Meteoro IA.

## Interfaces

### Portal ciudadano
- Formulario accesible para registrar incidencias.
- Adjuntar evidencia fotográfica.
- Capturar ubicación con permiso explícito del navegador o permitir selección manual.
- Mostrar código de seguimiento y estado público.

### Panel administrativo
- Listado paginado y filtrable.
- Detalle de reporte y evidencias.
- Categoría y prioridad sugeridas por IA.
- Revisión y corrección humana.
- Mapa de reportes y seguimiento de estados.

## Organización prevista

```text
src/app/
├── core/          # configuración, interceptores y sesión
├── shared/        # componentes reutilizables
├── features/
│   ├── citizen-report/
│   ├── tracking/
│   ├── admin-reports/
│   └── incident-map/
└── app.routes.ts
```

La interfaz debe funcionar en pantallas pequeñas, mostrar claramente los errores de conexión y conservar el borrador del formulario cuando sea posible. No asumir que todos los ciudadanos tienen GPS o conexión estable.
