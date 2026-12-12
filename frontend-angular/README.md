# Frontend — Angular

Portal ciudadano responsive de Meteoro IA (Angular 22 + Leaflet/OpenStreetMap).

## Implementado

Diseño pensado primero para web de escritorio (formulario en dos columnas, seguimiento con línea de avance horizontal) y adaptado a tablet y celular. Incluye tema claro y oscuro (usa el del sistema la primera vez).

- **Reportar** (`/`): descripción, fecha opcional, ubicación con GPS del celular o tocando el mapa (el pin se puede arrastrar) y referencia.
  - El borrador se guarda en el navegador: si se cae la señal no se pierde lo escrito.
  - Permite adjuntar hasta 5 fotografías JPG/PNG (5 MB cada una) con vista previa; si falla la carga de una foto, el reporte principal se conserva.
  - Al enviar muestra el código de seguimiento en grupos de 4 (fácil de dictar), el tipo sugerido por la IA y cuántos reportes parecidos hay cerca.
  - Aviso visible de llamar al 116 (Bomberos) o 105 (Policía) si hay personas en peligro.
- **Seguir mi reporte** (`/seguimiento` y `/seguimiento/{codigo}`): acepta el código con espacios, guiones o minúsculas y muestra el avance del reporte.
- **Panel de revisión** (`/panel`): requiere la clave `ADMIN_API_KEY` configurada en el backend; permite filtrar, revisar reportes, consultar reportes parecidos, actualizar su estado, separar mensajes públicos de notas internas y visualizar las fotografías adjuntas mediante peticiones autenticadas.
- **Mapa administrativo**: muestra ubicaciones de hasta 500 reportes por consulta, con filtros de estado y categoría. Al seleccionar un marcador abre la ficha del reporte.
- **Búsqueda de ubicación**: permite localizar una calle o lugar con Nominatim/OpenStreetMap, además de marcar y mover el pin manualmente.

## Requisitos

- Node.js 22.22.3 o superior (o 24.15+).
- Backend Spring Boot corriendo en `http://localhost:8080`.

## Ejecutar en local

```powershell
cd frontend-angular
npm install
npm start
```

Abrir `http://localhost:4200`. `proxy.conf.json` redirige `/api` al backend en el puerto 8080, así que no hace falta configurar CORS en desarrollo.

Para probar desde el celular en la misma red Wi-Fi:

```powershell
npx ng serve --host 0.0.0.0
```

y abrir `http://IP-DE-TU-PC:4200`. La geolocalización del navegador necesita un contexto seguro (HTTPS, o `localhost` en desarrollo). En equipos Windows activa Servicios de ubicación y permite la ubicación para Edge. Si el proveedor no responde, busca la dirección o marca el pin en el mapa.

## Pruebas y build

```powershell
npm test -- --watch=false
npm run build
```

## Organización

```text
src/app/
├── core/       # modelos, servicio de API, etiquetas en español, borrador, código de seguimiento
├── shared/     # selector de ubicación (Leaflet) y ticket del código
└── features/
    ├── citizen-report/   # formulario de reporte
    └── tracking/         # consulta pública del estado
```

## Pendiente

- Adjuntar fotografías de evidencia al reporte.
- Vista pública de incidencias cercanas con filtros y marcadores agrupados.
- Notificaciones al ciudadano cuando cambie el estado.

## Detalles de sitio web

- Íconos SVG propios (se ven igual en Windows, Mac y Linux), favicon SVG y tema aplicado antes de cargar para evitar parpadeos.
- La rueda del mouse sigue desplazando la página sobre el mapa; solo acerca el mapa después de hacer clic en él.
- El código de seguimiento se puede copiar como código o como enlace directo.
- Los reportes enviados desde un equipo se listan en la página de seguimiento. Se guardan solo en ese navegador y se pueden borrar.
