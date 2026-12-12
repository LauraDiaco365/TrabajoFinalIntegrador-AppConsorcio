# Especificación de API REST - Sistema de Gestión de Consorcios

**Módulo:** Documentación Técnica de Backend  
**Formato de intercambio:** JSON (`application/json`)
**Autenticación:** JWT (JSON Web Tokens). Las operaciones protegidas requieren las credenciales de acceso emitidas por el endpoint de autenticación.

## 1. Base de la API y autenticación

La API se publica bajo el prefijo `/api/`. Las rutas se registran en `backend/config/urls.py` mediante un `DefaultRouter` de Django REST Framework. Por lo tanto, las rutas de recursos se organizan por colección y, para las operaciones de detalle, utilizan el identificador del recurso.

| Método | Endpoint | Descripción | Acceso |
|---|---|---|---|
| `POST` | `/api/token/` | Iniciar sesión y obtener el par de tokens JWT mediante email y contraseña. | Público |
| `POST` | `/api/token/refresh/` | Renovar el token de acceso. | Público |
| `GET` | `/api/usuarios/perfil/` | Consultar el perfil del usuario autenticado. | Autenticado |
| `POST` | `/api/usuarios/registro/` | Registrar un usuario. | Según validaciones del endpoint |

## 2. Recursos registrados en el router

Los siguientes recursos están registrados en `backend/config/urls.py`. Cada ViewSet expone las operaciones que tenga habilitadas (por ejemplo, listado, creación, consulta de detalle, actualización o eliminación). Los permisos y las validaciones específicas se aplican en cada ViewSet y serializer.

| Recurso | Colección | Responsabilidad |
|---|---|---|
| Consorcios | `/api/consorcios/` | Gestión y consulta de consorcios. |
| Unidades | `/api/unidades/` | Gestión y consulta de unidades funcionales. |
| Gastos | `/api/gastos/` | Registro y consulta de gastos. |
| Liquidaciones | `/api/liquidaciones/` | Generación, consulta y cierre de liquidaciones. |
| Pagos | `/api/pagos/` | Registro, consulta y revisión de pagos. |
| Usuarios | `/api/usuarios/` | Gestión de usuarios y perfiles. |
| Mantenimientos | `/api/mantenimientos/` | Registro y seguimiento de mantenimientos. |
| Reuniones | `/api/reuniones/` | Convocatoria y consulta de reuniones. |

## 3. Operaciones y permisos

- **Administrador:** gestiona los recursos de los consorcios que tiene asignados, de acuerdo con los permisos definidos en cada módulo. Puede gestionar usuarios, cargar gastos, generar y cerrar liquidaciones, revisar pagos, registrar mantenimientos y administrar reuniones.
- **Vecino:** consulta la información correspondiente a sus unidades y consorcios, actualiza su perfil y puede registrar pagos. No puede administrar datos generales ni aprobar pagos.
- **Autenticación:** los endpoints protegidos requieren un usuario autenticado. La API valida el rol y el alcance de los datos en el backend; no se debe confiar únicamente en las restricciones visuales del frontend.

## 4. Validaciones relevantes

- Los porcentajes fiscales de las unidades de un consorcio deben sumar el 100 %.
- No se permite duplicar una unidad por combinación de consorcio, piso y departamento.
- No puede existir más de una liquidación por consorcio, mes y año.
- El cierre de una liquidación consolida los importes y protege los gastos asociados.
- Los pagos registrados por vecinos quedan pendientes de revisión administrativa.
- La fecha de inicio de un mantenimiento no puede ser anterior a la fecha de solicitud.
- Una reunión requiere un resumen para pasar al estado `finalizada`; se admiten reuniones con fechas pasadas.

## 5. Respuestas y errores

La API utiliza los códigos HTTP habituales de Django REST Framework. En términos generales, una operación correcta devuelve un código `2xx`; los datos inválidos se informan mediante `400 Bad Request`, la falta de autenticación mediante `401 Unauthorized`, la falta de permisos mediante `403 Forbidden` y un recurso inexistente mediante `404 Not Found`. Los errores de validación incluyen los detalles que el frontend utiliza para mostrar mensajes comprensibles.

> **Nota de mantenimiento:** esta documentación enumera las rutas base confirmadas en `backend/config/urls.py` y los endpoints de autenticación/perfil verificados durante las pruebas. Para documentar acciones particulares de cada ViewSet con su URL exacta, se debe contrastar el método `@action` correspondiente en el código del módulo; no se incluyen rutas anidadas que no están registradas en el router actual.
