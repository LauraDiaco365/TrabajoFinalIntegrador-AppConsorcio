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
