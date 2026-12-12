# 🏗️ Módulos y Arquitectura del Proyecto

## 🧩 Listado de Módulos Funcionales

| Módulo (app Django) | Responsabilidad | Estado actual | Prioridad |
|---|---|---|---|
| `usuarios` | Autenticación, gestión de perfiles, roles y permisos (Administrador / Vecino) | Implementado y probado | Alta (MVP) |
| `consorcios` | Alta y administración de consorcios, unidades y porcentajes fiscales | Implementado y probado | Alta (MVP) |
| `economia` | Registro de gastos, liquidaciones mensuales, prorrateo, consulta de saldos y pagos | Implementado y probado | Alta (MVP) |
| `mantenimientos` | Registro y seguimiento de tareas edilicias, fechas, observaciones y costos informativos | Implementado y probado | Media |
| `reunions` | Convocatoria, consulta, estados y registro de resumen/acta de reuniones | Implementado y probado | Media |

---

## 🏛️ Arquitectura del Proyecto

Se utiliza una **arquitectura desacoplada cliente-servidor basada en una API REST**:

- **Backend:** desarrollado con Python y Django REST Framework (DRF). Expone recursos mediante ViewSets y serializadores, aplica validaciones de negocio y controla el acceso según el usuario autenticado y su rol. La autenticación utiliza JSON Web Tokens (JWT).
- **Frontend:** aplicación de una sola página (SPA) desarrollada con React y Vite. Presenta paneles diferenciados para Administrador y Vecino y consume los servicios del backend mediante Fetch API.
- **Base de datos:** PostgreSQL 16, utilizada para persistir usuarios, consorcios, unidades y operaciones económicas, además de los registros de mantenimiento y reuniones.

La separación entre frontend y backend permite mantener la interfaz desacoplada de las reglas y validaciones del servidor. Las restricciones importantes —por ejemplo, permisos, porcentajes fiscales, cierre de liquidaciones y validación del resumen de reuniones— se controlan en el backend; la interfaz facilita su utilización y presenta los resultados.

## Estado de implementación

Los cinco módulos funcionales incluidos en la tabla están desarrollados e integrados con el frontend. Se realizaron pruebas manuales de los flujos principales y verificaciones de compilación del frontend y del sistema Django. Las integraciones con pasarelas de pago, almacenamiento externo de archivos, automatizaciones programadas y firma digital no forman parte de la implementación actual.
