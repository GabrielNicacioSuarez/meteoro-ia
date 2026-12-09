# Backend — Spring Boot

API REST principal de Meteoro IA.

## Responsabilidades

- Recibir y validar reportes ciudadanos.
- Guardar reportes, evidencias y ubicaciones.
- Exponer endpoints públicos de registro y seguimiento.
- Proteger endpoints administrativos.
- Solicitar análisis al servicio de IA y guardar sus resultados.
- Registrar revisiones humanas e historial de estados.
- Exponer datos controlados para el mapa y para módulos externos.

## Paquetes previstos

```text
pe.cibertec.meteoro
├── report/
│   ├── controller/
│   ├── service/
│   ├── repository/
│   ├── entity/
│   └── dto/
├── ai/
│   ├── client/
│   ├── service/
│   └── dto/
├── evidence/
├── security/
└── shared/
```

Los nombres son una guía inicial y podrán ajustarse al generar el proyecto. No guardar credenciales en el código. La configuración local debe venir de variables de entorno.
