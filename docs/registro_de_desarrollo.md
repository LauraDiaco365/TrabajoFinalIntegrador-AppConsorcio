# Registro de desarrollo ETAPA FINAL– Consorcio360

Este documento registra las modificaciones realizadas durante la implementación del sistema, surgidas de las revisiones del proyecto, las correcciones indicadas por la docente y las necesidades detectadas durante el desarrollo. Su contenido será revisado al finalizar la implementación para determinar qué información corresponde incorporar a la documentación definitiva.

## 04/12/2026 – Actualización del modelo de Unidades

A partir de las correcciones indicadas por la docente y de la revisión del diseño entidad-relación, se adecuó el modelo `Unidad` de la aplicación `consorcios`, debido a que la implementación original no coincidía con la estructura definida para el proyecto. Se reemplazó el campo `numero` por `departamento`, definido como un campo de tipo cadena de caracteres (`CharField`), al igual que `piso`. Se eligió este tipo de dato porque ambos campos pueden contener valores alfanuméricos o abreviaturas, como «PB» para planta baja o letras para identificar departamentos, por lo que no corresponde representarlos exclusivamente como números. Ambos campos se establecieron como obligatorios, ya que son necesarios para identificar la ubicación de cada unidad dentro del edificio.

También se modificó la restricción de unicidad para establecer que la combinación de `consorcio`, `piso` y `departamento` sea única. Esto permite evitar identificaciones duplicadas dentro de un mismo consorcio, sin impedir que diferentes consorcios tengan unidades con la misma ubicación.

Finalmente, se actualizó la configuración del administrador de Django para reflejar los nuevos campos y se generó y aplicó la migración correspondiente (`0003`), necesaria para trasladar los cambios del modelo a la base de datos. Se verificó que los modelos y las migraciones se encontraran sincronizados.

## 04/12/2026 – Actualización del modelo de Usuarios

A partir de la revisión del modelo de usuarios y de su correspondencia con el diseño entidad-relación, se realizaron modificaciones en la aplicación `usuarios`. Se mantuvo `AbstractUser` como modelo base de Django, evitando duplicar los campos que ya proporciona para la autenticación y la administración de cuentas.

Se estableció que el correo electrónico sea único para evitar registros con direcciones repetidas y se incorporó el campo `telefono`, definido como opcional. Además, se configuró el rol `vecino` como valor predeterminado para los nuevos usuarios, manteniendo los roles `administrador` y `vecino` definidos para el sistema.

Se generó y aplicó la migración correspondiente (`0002`). Finalmente, se actualizó el rol del superusuario existente a `administrador` y se verificó que las migraciones estuvieran aplicadas y que los datos del usuario fueran correctos.

## 04/12/2026 – Implementación del registro de usuarios

Se incorporó un endpoint de registro público en la aplicación `usuarios`, permitiendo que los vecinos creen sus propias cuentas sin intervención directa del administrador. Para ello, se implementó un serializador específico que recibe los datos personales y la contraseña, sin permitir que el usuario determine su propio rol.

El sistema asigna automáticamente el rol `vecino` y utiliza el mecanismo de Django para almacenar las contraseñas de forma segura. Se verificó el funcionamiento del endpoint y se comprobó tanto la asignación del rol como el almacenamiento y la validación de la contraseña.

## 04/12/2026 – Implementación de autenticación mediante JWT

Se incorporó la autenticación mediante JSON Web Tokens (JWT) a la API, utilizando la biblioteca SimpleJWT. Se configuró Django REST Framework para utilizar JWT como mecanismo de autenticación predeterminado y requerir usuarios autenticados para acceder a los endpoints, salvo aquellos que permiten expresamente el acceso público.

Se agregaron los endpoints para obtener y renovar tokens (`/api/token/` y `/api/token/refresh/`). El registro de usuarios se mantuvo como una operación pública, permitiendo que los nuevos vecinos creen sus cuentas sin iniciar sesión previamente.

Finalmente, se verificó la resolución de las rutas y se realizaron pruebas de autenticación con una cuenta de vecino. Se comprobó la obtención de los tokens y el acceso satisfactorio a un endpoint protegido mediante el envío del token de acceso.

## 04/12/2026 – Implementación de permisos por rol en Usuarios

Se incorporaron permisos personalizados en la aplicación `usuarios` para diferenciar las operaciones disponibles según el rol de cada cuenta. Se estableció que los administradores puedan consultar y gestionar los usuarios, mientras que los vecinos únicamente puedan consultar y modificar sus propios datos.

Se separaron los serializadores de administración y de perfil para impedir que los vecinos puedan modificar campos restringidos, como el rol y el estado de la cuenta. También se incorporaron controles para evitar que un administrador elimine su propia cuenta o que el sistema quede sin administradores activos por una eliminación, desactivación o modificación de rol.

Finalmente, se realizaron pruebas con cuentas de administrador y vecino mediante solicitudes a la API. Se verificó el acceso al perfil propio, la restricción sobre otros usuarios, la protección del rol y las operaciones administrativas. Todos los resultados obtenidos coincidieron con los comportamientos esperados.

## 05/12/2026 – Implementación del manejo centralizado de excepciones

Se incorporó un manejador personalizado de excepciones en la configuración de Django REST Framework, ubicado en `config/exceptions.py`. Su objetivo es unificar las respuestas de error de la API y facilitar su interpretación por parte del frontend.

Se estableció una estructura común con el estado de la operación, el código HTTP, un mensaje descriptivo y los detalles correspondientes. También se adaptaron los mensajes de autenticación, permisos y recursos inexistentes, y se normalizaron los errores de validación para evitar respuestas con objetos internos del framework.

Se verificó el funcionamiento mediante pruebas de acceso sin autenticación, consulta de un recurso inexistente y registro con un nombre de usuario duplicado. Los tres escenarios devolvieron los códigos HTTP, mensajes y estructuras esperados.

05/12/2026 – Seguridad de consorcios y unidades

- Se incorporaron permisos según el rol de usuario: los administradores gestionan sus consorcios y los vecinos acceden únicamente a sus datos.
- Se agregaron filtros de acceso y validaciones para impedir operaciones sobre consorcios ajenos.
- Se implementaron 13 pruebas automatizadas de permisos y operaciones. Todas aprobaron.
- Se verificó la configuración de Django y que no existan migraciones pendientes.
- Se habilitó CREATEDB para el usuario de desarrollo de PostgreSQL, permitiendo ejecutar las pruebas automatizadas.



### Revisión del diseño de liquidaciones y arrastre de deuda

Durante el desarrollo del módulo de economía se identificó la necesidad de contemplar el arrastre de deudas pendientes de períodos anteriores en las nuevas liquidaciones.

Se analizó inicialmente la posibilidad de resolverlo sin incorporar una nueva entidad, reutilizando los modelos y métodos existentes.

Se evaluaron las siguientes alternativas:

- Utilizar variables locales o globales para conservar temporalmente los saldos calculados. Se descartó esta posibilidad porque las variables no proporcionan persistencia ni garantizan la conservación de información entre solicitudes.
- Calcular dinámicamente la deuda consultando las liquidaciones anteriores. Si bien permite obtener el saldo pendiente, no conserva una fotografía histórica e inmutable de la deuda anterior al momento de generar una nueva liquidación.
- Incorporar un campo de deuda en el modelo `Unidad`. Se descartó porque almacenaría un saldo acumulado independiente de cada período, dificultando la trazabilidad histórica y la conservación de los importes correspondientes a cada liquidación.
- Incorporar un campo general de deuda en `Liquidacion`. Se descartó porque no permitiría representar individualmente los importes adeudados por cada unidad.
- Se evaluó la posibilidad de evitar una entidad adicional y calcular dinámicamente el saldo anterior de cada unidad consultando las liquidaciones y los pagos de períodos anteriores. Si bien esta alternativa simplificaba inicialmente el modelo, se consideró que podía generar deuda técnica a futuro, ya que obligaría a mantener una lógica de cálculo cada vez más compleja y dificultaría conservar la trazabilidad histórica de las obligaciones de cada unidad. Además, los saldos mostrados en liquidaciones anteriores podrían variar como consecuencia de pagos registrados posteriormente, impidiendo contar con un registro histórico estable. Por este motivo, se decidió incorporar DetalleLiquidacion, que permite almacenar por cada unidad el saldo pendiente acumulado y el cargo correspondiente al período, manteniendo la información histórica y facilitando futuras ampliaciones del sistema. Se priorizó así una estructura inicial ligeramente más completa, pero más consistente y preparada para evolucionar, evitando soluciones que pudieran requerir refactorizaciones importantes a medida que crezcan las funcionalidades.

Luego de evaluar estas alternativas, se considera más adecuado incorporar una entidad intermedia denominada `DetalleLiquidacion`, que permita relacionar cada liquidación con las unidades del consorcio.

Esta entidad permitirá registrar por unidad:

- La deuda pendiente de períodos anteriores.
- El cargo correspondiente al período actual.
- El importe total correspondiente a la unidad.

La decisión busca mejorar la integridad y trazabilidad de la información económica, preservar el historial de las liquidaciones cerradas y facilitar futuras consultas de saldos individuales.

Se reconoce que esta modificación implica adaptar parte del modelo de datos y del módulo de economía. Sin embargo, se considera conveniente realizarla en esta etapa del desarrollo, antes de avanzar con el frontend y otros componentes que dependerán de la estructura de las liquidaciones.

Por este motivo, se decidió incorporar DetalleLiquidacion, que permite registrar para cada unidad el saldo pendiente de períodos anteriores y el cargo correspondiente al período actual. Esta decisión no solo resuelve una necesidad actual, sino que también proporciona una estructura extensible para futuras funcionalidades, como la asignación de gastos extraordinarios a unidades específicas, cargos por reparaciones particulares u otros conceptos económicos que no necesariamente se distribuyan mediante el coeficiente fiscal. De esta manera, se prioriza un diseño consistente, trazable y preparado para evolucionar, evitando soluciones que puedan requerir refactorizaciones importantes a medida que crezcan las funcionalidades del sistema.

**Estado:** decisión de diseño propuesta, pendiente de implementación y validación

**Incorporación del saldo a favor en DetalleLiquidacion:** Se decidió ampliar la entidad `DetalleLiquidacion` para contemplar no solamente las deudas pendientes de cada unidad, sino también los saldos a favor originados por pagos que superen el importe adeudado. Esta decisión permite representar situaciones habituales en la administración de consorcios, donde un propietario puede realizar un pago superior a su obligación y utilizar el excedente para cancelar cargos de períodos posteriores. El saldo a favor se registra y se traslada a la siguiente liquidación, donde se descuenta automáticamente del importe correspondiente. Si el crédito supera el cargo del nuevo período, el excedente continúa acumulándose para períodos siguientes. Solamente los pagos confirmados intervienen en estos cálculos; los pagos pendientes o rechazados no modifican la situación económica de la unidad. De esta manera, `DetalleLiquidacion` conserva un registro histórico de las obligaciones, los créditos y los cargos de cada unidad, proporcionando una visión más completa y consistente de su situación económica.

### Distribución de importes y control de redondeo en las liquidaciones

Se decidió implementar un mecanismo de distribución de los importes de cada liquidación que garantiza que la suma de los cargos asignados a todas las unidades coincida exactamente con el monto total de los gastos del período.

El cálculo de cada cargo se realiza inicialmente aplicando el coeficiente fiscal correspondiente a cada unidad. Sin embargo, como los importes monetarios se expresan con dos decimales, el redondeo individual de cada resultado podía generar pequeñas diferencias entre la suma de los cargos y el total real de la liquidación.

Para evitar este inconveniente, se incorporó un método de distribución basado en el criterio de los mayores restos. Primero se calcula la participación exacta de cada unidad y se toma su importe con dos decimales, sin redondear hacia arriba. Luego, los centavos que quedan pendientes de distribuir se asignan a las unidades que presentan las mayores fracciones decimales.

De esta manera, se garantiza que todos los importes asignados sean válidos para operaciones monetarias y que la suma de los cargos individuales coincida exactamente con el total de la liquidación, sin generar diferencias contables por redondeo.

Esta solución permite mantener la precisión de los cálculos y la consistencia de la información económica, utilizando un criterio de distribución equitativo, determinista y sencillo de mantener.

## 06/12/2026 - Finalización y pruebas de lógica del módulo de economía

### Distribución de importes de las liquidaciones

Se incorporó un mecanismo de distribución de los cargos por unidad basado en el criterio de los mayores restos. El objetivo es evitar diferencias contables ocasionadas por el redondeo individual de los importes.

El procedimiento calcula primero la participación exacta de cada unidad según su coeficiente fiscal, toma los importes con dos decimales sin redondear hacia arriba y distribuye los centavos restantes entre las unidades con mayores fracciones decimales. De esta manera, la suma de los cargos individuales coincide exactamente con el monto total de la liquidación.

### Validaciones del modelo Pago

Se reforzaron las validaciones del modelo `Pago` para proteger las reglas de negocio independientemente del mecanismo utilizado para registrar la información.

Se incorporaron controles para garantizar que:

- Los pagos se registren únicamente en liquidaciones cerradas.
- La unidad tenga un detalle asociado a la liquidación correspondiente.
- La unidad y la liquidación pertenezcan al mismo consorcio.
- No se registren nuevos pagos sobre liquidaciones cuyo saldo ya fue trasladado a un período posterior.
- Todo pago nuevo comience en estado PENDIENTE.
- Los pagos confirmados o rechazados no puedan cambiar nuevamente de estado.

Las validaciones y permisos existentes en la API se mantienen, por lo que el modelo constituye una capa adicional de protección de las reglas de negocio.

### Pruebas de lógica del módulo de economía

Se conservaron las ocho pruebas originales de `ProrrateoTests` y se incorporaron siete pruebas adicionales para cubrir las nuevas funcionalidades económicas.

Las pruebas verifican:

- Distribución de importes según los coeficientes fiscales.
- Cierre de liquidaciones y asociación de gastos.
- Validación de la suma de los coeficientes fiscales.
- Protección de gastos pertenecientes a períodos cerrados.
- Persistencia del monto total de una liquidación cerrada.
- Distribución de centavos mediante el criterio de mayores restos.
- Registro de pagos parciales y reducción de la deuda luego de su confirmación.
- Ausencia de impacto contable de los pagos pendientes y rechazados.
- Traslado de saldos pendientes a liquidaciones posteriores.
- Generación y aplicación de saldos a favor.
- Conservación del crédito excedente durante varios períodos.
- Bloqueo de nuevos pagos sobre liquidaciones anteriores cuyo saldo ya fue trasladado.

### Resultado de las verificaciones

Se ejecutó la suite completa del módulo de economía mediante:

`python manage.py test economia`

Resultado: **15 pruebas aprobadas correctamente**.

También se ejecutaron las siguientes verificaciones:

- `python manage.py check`: sin problemas detectados.
- `python manage.py makemigrations --check --dry-run`: no se detectaron cambios de modelos que requieran nuevas migraciones.

Con estos resultados se considera validada la lógica de negocio principal del módulo de economía en los escenarios cubiertos por las pruebas.

## Módulo Mantenimientos – 06/12/2026

Se completó la implementación del módulo de mantenimientos, incorporando validaciones en el modelo, serialización, permisos y filtrado de registros según el rol del usuario.

### Modelo y validaciones

Se incorporaron validaciones para garantizar la consistencia de los datos:
- El monto del mantenimiento, cuando se informa, no puede ser negativo.
- La fecha de inicio no puede ser anterior a la fecha de solicitud.
- La fecha de finalización no puede ser anterior a la fecha de inicio.
- Las validaciones se ejecutan al guardar el modelo mediante `full_clean()`.

No fue necesario generar nuevas migraciones, ya que los cambios realizados no modificaron la estructura de la base de datos.

### Permisos y acceso a la información

Se implementó `PermisoMantenimiento`, estableciendo las siguientes reglas:
- Los administradores pueden crear, consultar, modificar y eliminar mantenimientos.
- Cada administrador únicamente puede gestionar los mantenimientos correspondientes a los consorcios que administra.
- Los vecinos tienen acceso exclusivamente de lectura.
- Los vecinos únicamente pueden consultar los mantenimientos de los consorcios en los que poseen unidades.
- Los usuarios no autenticados no pueden acceder al módulo.

El filtrado se implementó mediante `get_queryset()` en `MantenimientoViewSet`, evitando que un usuario pueda acceder a información de otros consorcios mediante consultas directas a la API.

### Pruebas realizadas

Se incorporaron siete pruebas automatizadas para verificar los permisos y el aislamiento de la información:

1. El administrador solo visualiza los mantenimientos de sus propios consorcios.
2. El vecino solo visualiza los mantenimientos de los consorcios donde posee unidades.
3. El vecino no puede crear mantenimientos.
4. El vecino no puede modificar mantenimientos.
5. El vecino no puede eliminar mantenimientos.
6. Un administrador no puede consultar mantenimientos pertenecientes a otro consorcio.
7. El administrador puede crear mantenimientos en sus propios consorcios.

Las siete pruebas finalizaron correctamente.

### Verificaciones generales

Se ejecutaron satisfactoriamente los siguientes comandos:

- `python manage.py check`: sin problemas detectados.
- `python manage.py makemigrations --check --dry-run`: no se detectaron cambios pendientes de migración.
- `python manage.py test`: todas las pruebas del proyecto finalizaron correctamente.

Con estas verificaciones se confirma que el módulo funciona correctamente y que su incorporación no afectó el funcionamiento de los módulos desarrollados anteriormente.

**Estado: módulo Mantenimientos completado.**

## Módulo Reuniones – 06/12/2026

Se completó la implementación del módulo de reuniones, incorporando el registro de actas o resúmenes, validaciones, permisos y filtrado de información según el rol del usuario.

### Modelo y validaciones

Se modificó el modelo `Reunion` incorporando el campo `resumen`, de tipo `TextField`, para almacenar el resumen o acta de cada reunión.

Se estableció que:
- Las reuniones pueden permanecer pendientes sin tener un resumen.
- Una reunión no puede pasar al estado FINALIZADA si no tiene un resumen o acta.
- La validación se implementa en el modelo mediante `clean()` y `save()`.
- También se valida desde el serializer para devolver respuestas controladas de la API cuando se intenta finalizar una reunión sin completar el resumen.

Se generó y aplicó la migración correspondiente a la incorporación del nuevo campo.

### Permisos y acceso a la información

Se creó `PermisoReunion`, estableciendo las siguientes reglas:
- Los administradores pueden crear, consultar, modificar y eliminar reuniones.
- Cada administrador únicamente puede gestionar reuniones de los consorcios que administra.
- Los vecinos pueden consultar las reuniones de los consorcios donde poseen unidades.
- Los vecinos no pueden crear, modificar ni eliminar reuniones.
- Los usuarios no autenticados no pueden acceder al módulo.

El filtrado se implementó mediante `get_queryset()` en `ReunionViewSet`, garantizando que los usuarios no puedan consultar reuniones pertenecientes a otros consorcios.

### Pruebas realizadas

Se incorporaron diez pruebas automatizadas:

1. El administrador solo visualiza reuniones de sus propios consorcios.
2. El vecino solo visualiza reuniones de los consorcios donde posee unidades.
3. El vecino no puede crear reuniones.
4. El vecino no puede modificar reuniones.
5. El vecino no puede eliminar reuniones.
6. Un administrador no puede consultar reuniones de otro consorcio.
7. El administrador puede crear reuniones en sus propios consorcios.
8. El administrador no puede crear reuniones en consorcios ajenos.
9. No se puede finalizar una reunión sin completar el resumen.
10. Se puede finalizar una reunión cuando se proporciona el resumen correspondiente.

Las diez pruebas finalizaron correctamente.

### Verificaciones generales

Se ejecutaron satisfactoriamente los siguientes comandos:

- `python manage.py check`: sin problemas detectados.
- `python manage.py makemigrations --check --dry-run`: no se detectaron cambios pendientes de migración.
- `python manage.py test`: todas las pruebas del proyecto finalizaron correctamente.

**Estado: módulo Reuniones completado.**

## Usuarios: obligatoriedad de nombre y apellido

**Fecha:** 06/12/2026

Se estableció que el nombre y el apellido sean datos obligatorios para todos los usuarios del sistema. Esta decisión permite contar con una identificación personal más completa y evita que los usuarios queden registrados únicamente con un nombre de usuario.

La obligatoriedad se implementó en tres niveles:

- **Modelo:** los campos `first_name` y `last_name` se definieron como obligatorios.
- **API:** los serializers validan que ambos campos contengan texto y rechazan valores vacíos o compuestos únicamente por espacios.
- **Base de datos:** se incorporaron restricciones `CHECK` para impedir que se almacenen nombres o apellidos vacíos. También se mantiene la restricción que limita los roles a los valores permitidos.

Se generó y aplicó la migración `0003_alter_usuario_options_alter_usuario_first_name_and_more`.

Se verificó el funcionamiento mediante las pruebas automatizadas del módulo `usuarios`. También se ejecutaron `manage.py check` y `makemigrations --check --dry-run`, sin errores.

### Pruebas de API y corrección del registro de pagos (08/12/2026)

Se completaron las pruebas de integración de la API del módulo de Economía. Se verificó que administradores y vecinos puedan consultar los recursos económicos correspondientes a sus permisos y que los vecinos puedan registrar pagos únicamente para sus propias unidades.

Se corrigió la validación del campo `registrado_por` en `PagoSerializer`. Como este dato se asigna automáticamente desde la vista utilizando el usuario autenticado, se incorporó esa asignación durante la validación para evitar que el modelo rechazara el pago por considerar que el campo estaba vacío. El usuario que registra el pago continúa siendo determinado por el servidor y el estado inicial se establece automáticamente como pendiente.

También se verificaron las acciones de confirmación y rechazo de pagos por parte del administrador, así como las restricciones que impiden que un administrador registre pagos directamente o que un vecino registre pagos de otra unidad.

Las pruebas de Economía finalizaron correctamente. Además, se ejecutaron las verificaciones generales de Django y de migraciones, sin detectar problemas ni cambios pendientes en los modelos.

## 09/12/2026 – Inicio del frontend e identidad visual

Se creó la estructura inicial del frontend utilizando React y Vite, organizando los recursos, componentes, páginas, servicios, contexto y estilos en carpetas separadas. Se incorporó el logo original de Consorcio360 y se definió una identidad visual basada en los colores institucionales azul, naranja, celeste y verde, complementados con tonos neutros.

Se implementó una primera versión de la pantalla de inicio de sesión, con diseño adaptable a distintos tamaños de pantalla, campos de acceso, opción para mostrar u ocultar la contraseña y validaciones básicas del formulario. Se establecieron estilos generales reutilizables para mantener la coherencia visual de las futuras pantallas.

La propuesta de diseño aplica criterios de UX/UI relacionados con jerarquía visual, legibilidad, consistencia, accesibilidad y facilidad de navegación. La interfaz inicial fue compilada y verificada correctamente. La autenticación todavía no está conectada con Django; esa integración se realizará en una etapa posterior.

### Integración inicial de autenticación para el frontend (09/12/2026)

Se adaptó la autenticación JWT para permitir el inicio de sesión mediante correo electrónico y contraseña, sin modificar el modelo de usuario ni generar migraciones. También se incorporó el endpoint `GET /api/usuarios/perfil/`, que devuelve los datos del usuario autenticado. Se verificaron las rutas, el inicio de sesión con una cuenta administradora y la consulta de su perfil, comprobando que el token permite acceder correctamente a los datos y obtener el rol del usuario.

### Integración de autenticación frontend-backend (09/12/2026)

Se implementó la autenticación del frontend mediante Fetch API y JWT, conectando React con los endpoints de Django. Se centralizó el estado de autenticación mediante AuthContext, incluyendo inicio de sesión, obtención del perfil, recuperación de la sesión mediante sessionStorage y cierre de sesión. También se incorporó la identificación del rol del usuario. Se verificó el inicio de sesión real, la persistencia al actualizar la página y el cierre de sesión. Las pruebas finalizaron correctamente.

### Ajustes visuales del panel de administración (09/12/2026)

Se actualizó la identidad visual del panel de administración con una paleta basada en azul petróleo y detalles naranja. Se incorporó el logo original de Consorcio360 en la barra lateral y una imagen de fondo en el área de bienvenida, acompañada por una superposición azul para mantener la legibilidad. Se conservaron la navegación, los accesos a módulos, la identificación del usuario y el cierre de sesión. También se adaptaron los estilos para dispositivos de menor tamaño. Se verificó la compilación del frontend mediante `npm run build`, sin errores.

### Creación del panel inicial del vecino (09/12/2026)

Se reemplazó la pantalla provisoria del vecino por un panel propio, con identidad visual basada en verde salvia y tonos cálidos. Se incorporó el logo original, una imagen de bienvenida y accesos a Mis expensas, Mis pagos, Mantenimientos, Reuniones y Mi perfil. Se mantuvo la autenticación existente y se diferenciaron las opciones disponibles para el vecino respecto del administrador. Las secciones se encuentran preparadas visualmente para su posterior conexión con el backend. Se verificó la compilación del frontend sin errores.

### Refinamiento visual del frontend

Se completó el diseño visual de los paneles de administrador y vecino, manteniendo una identidad común y diferenciando cada perfil mediante su paleta de colores. Se incorporaron la imagen de bienvenida, tarjetas con una estética unificada, tipografía Montserrat y ajustes de distribución y legibilidad para mejorar la experiencia de uso y la adaptación a distintos tamaños de pantalla.
Se reorganizaron los estilos del frontend para mejorar su mantenimiento y reutilización. Se incorporaron archivos independientes para los estilos globales y los estilos compartidos de los paneles, se unificó la tipografía Montserrat y se conservaron las identidades visuales diferenciadas del administrador y del vecino. Se verificó la compilación y el resultado visual en ambos paneles, sin inconvenientes.
Se completó la conexión del módulo de usuarios para el administrador y del perfil personal para el vecino. La gestión permite consultar, registrar vecinos, modificar roles y estados, y eliminar cuentas, respetando las restricciones de seguridad del backend. El vecino puede actualizar sus datos personales, mientras que el nombre de usuario y el rol permanecen protegidos. Se incorporaron búsqueda, indicadores y mensajes de operación. La compilación del frontend finalizó correctamente.

### Verificación integral del backend y gestión de consorcios

Se completó la corrección de los datos de los usuarios utilizados en las pruebas automatizadas para adecuarlos a las nuevas restricciones de nombre y apellido obligatorios. Se ejecutó la suite completa del backend y los 69 tests finalizaron correctamente. También se verificó la configuración de Django y se compiló el frontend sin errores. Se incorporaron las vistas de administración de consorcios y unidades, junto con la consulta de información propia para el vecino, respetando las restricciones de acceso según el rol.

## Protección del rol de administrador

Se realizó una modificación en el módulo de usuarios para evitar que el administrador pueda cambiar su propio rol desde el panel de administración.

Anteriormente, el sistema permitía seleccionar otro rol para cualquier usuario, incluido el administrador que tenía la sesión iniciada. Esto podía provocar que perdiera sus permisos de administración.

Para evitarlo, se realizaron dos modificaciones:

**1. Backend – `backend/usuarios/views.py`**

Se modificó el método `perform_update()` del `UsuarioViewSet` para controlar los cambios de rol.

Ahora, si el administrador intenta modificar su propio rol, el sistema rechaza la operación y devuelve un mensaje indicando que no puede cambiar su propio rol.

También se mantiene una validación para impedir que se quite el rol o se desactive la cuenta del último administrador activo. De esta manera, se evita que el sistema quede sin usuarios con permisos de administración.

**2. Frontend – `frontend/src/components/AdminUsersSection.jsx`**

Se modificó el selector de roles de la tabla de usuarios para que aparezca deshabilitado cuando corresponde al administrador que inició sesión.

Así, el administrador puede seguir visualizando su rol, pero no puede modificarlo desde la interfaz.

**Funcionamiento final**

- El administrador no puede cambiar su propio rol.
- Puede cambiar el rol de otros usuarios.
- Puede promover a un vecino para que sea administrador.
- Puede cambiar el rol de otro administrador si existe otro administrador activo.
- No puede eliminar su propia cuenta.
- El sistema impide quitar o desactivar al último administrador activo.
- Los vecinos no pueden modificar su propio rol.

Con estos controles se busca mantener la seguridad de la administración del sistema y evitar que se pierdan los permisos necesarios para gestionar el consorcio.
### Corrección en el manejo de errores al registrar usuarios

Durante las pruebas del registro de vecinos desde el panel de administración, se detectó que, al ingresar una contraseña que no cumplía con los requisitos establecidos, el sistema mostraba un mensaje genérico: «Se encontraron errores en los datos enviados», sin explicar cuál era el problema.

Se revisó la comunicación entre el frontend y el backend y se comprobó que el servidor estaba devolviendo correctamente los errores de validación, incluyendo el detalle correspondiente al campo `password`. El inconveniente estaba en el archivo `frontend/src/services/api.js`, donde la función encargada de procesar las respuestas no estaba recuperando los detalles específicos del error.

Se modificó el manejo de respuestas para priorizar los mensajes incluidos en `error.details`, antes de utilizar el mensaje general. También se agregó el lanzamiento de la excepción mediante `throw new Error(message)`, para que el formulario pudiera recibir el error y mostrarlo correctamente.

Con esta corrección, cuando se ingresa una contraseña demasiado corta, el sistema informa el motivo concreto: «La contraseña es demasiado corta. Debe contener por lo menos 8 caracteres». Si los datos son válidos, el registro se realiza normalmente.

La modificación mejora la claridad de los mensajes para el usuario, mantiene las validaciones de seguridad existentes en el backend y evita que el frontend informe una creación exitosa cuando el servidor rechazó la solicitud.

# Correcciones y mejoras del módulo de Economía

Durante las pruebas del módulo de Economía se fueron detectando algunos aspectos que necesitaban revisión.

### 1. Organización de Economía

Se observó que la sección de Economía del administrador solamente mostraba la gestión de pagos. Para facilitar el acceso a las operaciones económicas, se incorporaron apartados separados para Gastos, Liquidaciones y Pagos.

También se agregaron las funciones necesarias para consultar y registrar gastos desde el frontend. Durante la integración se detectó que faltaban algunas funciones en `api.js`, lo que provocaba errores de compilación. Se agregaron las funciones correspondientes y se volvió a ejecutar la compilación, que finalizó correctamente.

### 2. Pruebas y validaciones de liquidaciones

Se probaron distintas situaciones para comprobar las reglas de distribución de gastos. El sistema rechazó correctamente los porcentajes que no sumaban el 100 % y también impidió asignar el mismo piso a más de un vecino dentro de un consorcio.

Luego se realizó una prueba con porcentajes válidos y la liquidación se generó correctamente.

### 3. Investigación del importe en cero

Al consultar una liquidación de diciembre, se observó que el importe aparecía en cero a pesar de que ya había gastos registrados para ese período.

Se revisó el funcionamiento del modelo y del procedimiento de cierre en el backend. Se comprobó que el importe definitivo se calcula cuando se ejecuta el cierre, no mientras la liquidación permanece abierta. Se realizó la prueba de cierre y el importe se actualizó correctamente.

Por lo tanto, se determinó que no era un error de cálculo, sino una cuestión de cómo se presenta la información antes del cierre.

### 4. Mejoras acordadas

A partir de lo observado, se decidió implementar una vista previa que muestre la suma de los gastos cargados mientras la liquidación está abierta, sin modificar su estado ni generar los detalles definitivos.

También se acordó incorporar un aviso con la fecha sugerida de cierre, correspondiente al último día de cada mes. Si la liquidación continúa abierta después de esa fecha, se mostrará un recordatorio al administrador.

Se decidió mantener el cierre manual para que el administrador pueda revisar los gastos antes de confirmar la operación. No se realizará un cierre automático.

Por último, se propuso reemplazar las tarjetas de liquidaciones por una tabla para facilitar su consulta cuando haya muchos períodos o unidades, y mostrar los detalles por unidad en una tabla separada.

Estas últimas mejoras quedan pendientes de implementación.
### Mejora en la gestión y visualización de pagos

Se mejoró el módulo de pagos para que tanto el administrador como los vecinos puedan consultar con mayor claridad la situación económica de cada unidad. En el perfil del vecino se incorporó una tabla con el total a pagar, los importes abonados, el saldo pendiente y el saldo a favor, utilizando los valores calculados por el backend. En el panel de administración se reorganizó la información para consultar los saldos por consorcio, período y unidad, incorporando filtros y un resumen de los importes liquidados, recaudados, pendientes y a favor. También se mantuvo la gestión individual de los pagos registrados por los vecinos, permitiendo al administrador confirmar o rechazar los pagos pendientes. Finalmente, se ajustaron los estilos de ambas pantallas para mejorar la separación de filas y columnas, la lectura de los períodos y la presentación de los filtros y totales.

## Revisión de los módulos de Mantenimiento y Reuniones

### Mantenimiento

Durante las pruebas del módulo se detectó un error al registrar un mantenimiento. El servidor respondía con un error 500 cuando la fecha de inicio era anterior a la fecha de solicitud.

Al revisar el problema se comprobó que el modelo ya tenía una validación para impedir esa situación, pero el serializer no estaba convirtiendo correctamente la excepción de Django en un error de validación de Django REST Framework.

Se corrigió `backend/mantenimientos/serializers.py` incorporando un método para ejecutar `full_clean()` y capturar las excepciones de validación del modelo. De esta manera, los errores se devuelven correctamente al frontend y no provocan un error interno del servidor.

Se mantuvo la regla de negocio existente: la fecha de inicio no puede ser anterior a la fecha de solicitud. Luego de aplicar el cambio se volvió a probar el registro y se confirmó que funciona correctamente.

### Reuniones

Se revisó el registro y la actualización de reuniones. Se comprobó que el sistema permite registrar reuniones con fechas pasadas, algo necesario para poder incorporar reuniones que ya se realizaron y conservar sus antecedentes.

También se verificó que, para pasar una reunión al estado **Finalizada**, es obligatorio completar el resumen de lo tratado. Esta validación está contemplada tanto en el modelo como en el serializer del backend.

Durante las pruebas se actualizó una reunión, se cambió su estado a Finalizada y el sistema confirmó que la actualización se realizó correctamente.

A partir de estas pruebas se identificó una mejora de usabilidad: cuando una reunión ya está finalizada, sería más claro mostrar el resumen como un acta y ocultar el formulario de edición para evitar que parezca que todavía hay cambios pendientes de guardar.

### Mejora de organización pendiente

También se identificó que, cuando un administrador gestiona varios consorcios, mostrar todas las reuniones únicamente mediante cards puede dificultar la consulta.

Se propone conservar el diseño actual e incorporar filtros por consorcio y estado, además de ordenar las reuniones por fecha. Cuando se consulten todos los consorcios, se podrán agrupar visualmente para identificar con facilidad a cuál pertenece cada reunión.

Estas mejoras de presentación quedan pendientes de implementación y prueba.

### Mejoras en la gestión y consulta de reuniones

Durante las pruebas del módulo de reuniones se detectó que, una vez finalizada una reunión, el formulario de edición continuaba disponible y no resultaba suficientemente claro dónde consultar el resumen de lo tratado. También se consideró que, cuando un administrador gestiona varios consorcios, la cantidad de reuniones podía dificultar su consulta.

A partir de estas observaciones se decidió mejorar la organización y visualización del módulo sin modificar su modelo de datos ni incorporar nuevas reglas innecesarias. Se incorporaron filtros combinados por consorcio y estado, junto con un ordenamiento que prioriza las reuniones pendientes y las próximas fechas.

Además, cuando una reunión se encuentra finalizada, el sistema presenta el resumen o acta para su consulta y oculta las opciones de edición. Las reuniones canceladas también dejan de mostrar el formulario de modificación. De esta manera, se evita que una reunión cuyo ciclo ya terminó pueda modificarse accidentalmente y se facilita el acceso a la información histórica.

Se mantuvo la posibilidad de registrar reuniones con fechas pasadas, ya que resulta necesario poder incorporar reuniones que ya se realizaron y documentar sus resultados. También se conserva la validación del backend que exige completar el resumen para poder marcar una reunión como finalizada.

Las modificaciones se probaron desde el panel de administración, verificando los filtros, el ordenamiento, la visualización de las actas y las restricciones de edición según el estado de la reunión.

### Observaciones surgidas de una revisión funcional externa

En la etapa final del proyecto se realizó una nueva revisión de la aplicación desde la perspectiva de usuarios externos, lo que permitió identificar algunos aspectos que podían mejorarse y que no habían surgido durante las pruebas habituales de desarrollo. Entre las observaciones se destacó la necesidad de contar con un instructivo de puesta en marcha y uso inicial, que explique el orden recomendado para configurar el sistema, comenzando por el registro del consorcio, la carga de las unidades y la asignación de los porcentajes de participación, que deben sumar el 100 % para poder generar las liquidaciones.

También se planteó la conveniencia de incorporar una vista más integral de cada consorcio para el administrador, que permita consultar en un mismo lugar sus unidades, propietarios, gastos, liquidaciones y pagos, con accesos directos a las secciones correspondientes. A su vez, se detectó que algunos datos se presentan mediante identificadores numéricos que no resultan suficientemente claros para el usuario. Por este motivo, se consideró necesario mejorar la identificación de las unidades, mostrando siempre el consorcio, el piso, el departamento y el nombre del propietario, así como reemplazar las referencias numéricas de las liquidaciones por su período correspondiente.

Por último, se observó que la información del saldo a favor en la sección de pagos del vecino no resulta suficientemente visible y que es necesario revisar su presentación y su cálculo, especialmente la forma en que se consideran los pagos confirmados y los créditos que se trasladan de un período a otro. Esta última observación requiere especial atención, ya que afecta directamente la información económica que recibe el usuario. Estas cuestiones se incorporaron como puntos de revisión para la etapa de cierre, priorizando la verificación de los cálculos y la consistencia de los datos antes de realizar modificaciones en las pantallas y funcionalidades existentes.

### Mejoras en la administración económica: liquidaciones y pagos

Se realizaron mejoras en el módulo de administración económica para facilitar la lectura y el seguimiento de las liquidaciones y los pagos correspondientes a los distintos consorcios.

**Organización de las liquidaciones**

Se mejoró la presentación de la tabla general de liquidaciones para diferenciar visualmente la información de cada consorcio. Anteriormente, los registros aparecían mezclados en una misma tabla, lo que dificultaba identificar a qué consorcio pertenecía cada liquidación.

Ahora las liquidaciones se presentan ordenadas por consorcio y período, incorporando separaciones visuales entre los grupos. De esta manera, se puede reconocer más fácilmente dónde termina la información de un consorcio y dónde comienza la del siguiente.

Se conservaron los datos principales de la tabla: consorcio, período, cantidad de unidades, estado y fecha de cierre. También se mantienen los indicadores generales de total liquidado y total recaudado.

**Visualización de los saldos en el detalle de las liquidaciones**

Se revisó la presentación de los saldos anteriores para distinguir correctamente las deudas de los créditos de cada unidad.

Cuando una unidad tiene una deuda pendiente del período anterior, el importe se muestra como un saldo positivo, ya que representa un monto que debe sumarse a la obligación del período actual.

En cambio, cuando existe un saldo a favor del propietario, se representa como un importe negativo. Esto permite identificar que se trata de un crédito que debe descontarse del importe a pagar.

Se mantiene el cálculo del saldo para el próximo período, contemplando tanto las deudas pendientes como los créditos que no se hayan consumido completamente.

En el detalle se conservan las columnas de unidad, propietario, cargo del período, saldo anterior, total a pagar, total abonado y saldo para el próximo período.

**Organización de la información de pagos**

Se mejoró la presentación de los pagos registrados para evitar que aparezcan como una lista extensa y difícil de recorrer.

Ahora los pagos se agrupan visualmente por consorcio y período. Cada grupo identifica claramente a qué consorcio y liquidación corresponden los registros, e informa la cantidad de pagos incluidos.

Además, se incorporaron filtros por consorcio y período, que se complementan con el filtro por estado del pago. Esto permite consultar la información de manera más específica y encontrar los registros sin tener que recorrer toda la lista.

Se mantienen los datos individuales de cada pago, incluyendo unidad, propietario, fecha de registro, usuario que registró el pago y comprobante, cuando corresponde.

**Actualización de los datos después de gestionar un pago**

Se mejoró la actualización de la información luego de confirmar o rechazar un pago desde el panel de administración.

Después de realizar la acción, los datos se vuelven a consultar para reflejar el nuevo estado del pago y los importes actualizados, evitando depender de una actualización manual de la pantalla.

Se mantienen las acciones de confirmación y rechazo para los pagos pendientes, junto con los indicadores de cantidad de pagos registrados, pendientes de revisión y confirmados.

**Verificación de los cambios**

Se probaron las modificaciones realizadas y se verificó que la información se visualice correctamente, que la organización por consorcio y período facilite la lectura y que los cálculos de los saldos mantengan el comportamiento esperado, tanto para deudas como para créditos a favor.

También se comprobó la actualización de la información al gestionar los pagos.
### Nueva vista integral de Consorcios en el panel de administración

Se incorporó una nueva vista dentro de la sección de Consorcios del panel de administración, con el objetivo de reunir en un mismo lugar la información más importante de cada consorcio.

Antes, para consultar los datos de un consorcio era necesario ingresar a diferentes secciones del sistema. Con esta mejora, el administrador puede acceder a una vista general y consultar la información relacionada con ese consorcio de manera más organizada.

La vista incluye los siguientes apartados:

**Información general**

Se muestran los datos principales del consorcio, como su nombre y dirección, permitiendo identificar rápidamente cuál se está consultando.

**Unidades y propietarios**

Se presenta el listado de las unidades que pertenecen al consorcio, incluyendo la identificación de cada departamento, el piso o número correspondiente y el propietario asociado.

Esto permite visualizar la relación entre el consorcio, sus unidades y las personas que son titulares de ellas.

**Coeficientes de participación**

Se incorporó la visualización de los coeficientes correspondientes a cada unidad. Esta información permite consultar qué porcentaje de participación tiene cada propietario en la distribución de los gastos del consorcio y verificar que la suma de los coeficientes corresponda al 100 %.

**Gastos y expensas**

Se muestra información de los gastos registrados para el consorcio, incluyendo sus conceptos e importes. De esta manera, el administrador puede consultar los movimientos que intervienen en la economía del edificio sin tener que salir de la vista general.

**Liquidaciones**

Se incorporó un apartado para consultar las liquidaciones correspondientes a cada consorcio, con sus respectivos períodos, estados e importes. También se puede acceder al detalle de la distribución por unidad, permitiendo identificar los cargos, saldos anteriores, importes abonados y saldos a favor o pendientes.

**Recaudación y pagos**

Se presenta información relacionada con los pagos de las unidades del consorcio, permitiendo consultar los importes registrados y distinguir los pagos pendientes de revisión de aquellos que ya fueron confirmados.

Esto facilita el seguimiento de la recaudación y permite relacionar los pagos con las unidades y liquidaciones correspondientes.

**Accesos directos a otros módulos**

Para evitar que esta vista sea solamente informativa, se incorporaron accesos directos a las principales secciones de administración relacionadas con el consorcio:

- Consorcios.
- Unidades.
- Economía y liquidaciones.
- Mantenimientos.
- Reuniones.
- Usuarios.

De esta manera, el administrador puede consultar la información general y acceder directamente a las funciones necesarias para continuar gestionando el consorcio.

La implementación reutiliza la información y las funcionalidades existentes en los distintos módulos, evitando duplicar operaciones y manteniendo la relación entre los datos.

**Verificación**

Se realizaron pruebas con consorcios que tienen diferentes unidades y propietarios, comprobando que la información se encuentre asociada al consorcio correspondiente. También se revisó la relación entre unidades, coeficientes, gastos, liquidaciones y pagos, para evitar mezclar información de distintos edificios.

Esta mejora permite contar con una visión más completa de cada consorcio y simplifica las tareas de consulta y administración.

### Finalización de la etapa de despliegue y publicación

Se completó la etapa de despliegue de Consorcio360, dejando la aplicación disponible en sus entornos de publicación.

El frontend se encuentra publicado en Vercel y el backend se encuentra desplegado en Render, utilizando Supabase para la base de datos.

**Servicios utilizados:**

- **Frontend:** Vercel.
- **Backend:** Render.
- **Base de datos:** Supabase.
- **Repositorio del proyecto:** GitHub.

Durante esta etapa se realizaron las configuraciones necesarias para conectar el frontend con el backend publicado y permitir que la aplicación funcione utilizando los servicios externos correspondientes.

También se verificó el funcionamiento de la aplicación publicada, revisando el acceso al sistema y las principales funcionalidades de administración y consulta.

Con esta etapa se da por finalizada la puesta en producción de la aplicación y queda disponible una versión publicada para su utilización y presentación.

**Estado de la etapa:** Finalizada.


### Cierre del desarrollo y documentación final

Con la finalización de las etapas de implementación, pruebas, correcciones y despliegue, se completó el desarrollo de Consorcio360.

Se consolidó la documentación técnica y funcional del proyecto, incluyendo los requerimientos, las reglas de negocio, el modelo de datos, la arquitectura, el diseño de la API y el manual de usuario.

También se elaboró el informe final del Trabajo Final Integrador, donde se describen los objetivos, las tecnologías utilizadas, las decisiones de diseño, las funcionalidades desarrolladas, las pruebas realizadas y las conclusiones del trabajo.

La aplicación quedó publicada y se verificó el acceso mediante los perfiles de administrador y vecino, permitiendo realizar recorridos de prueba sobre las funcionalidades principales.

**Estado final:** desarrollo, pruebas, documentación y despliegue completados.
