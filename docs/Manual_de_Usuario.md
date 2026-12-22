# Manual de Usuario – Consorcio360

## 1. Introducción

Consorcio360 es una aplicación web destinada a facilitar la administración de consorcios y la consulta de información por parte de sus propietarios.

El sistema permite centralizar información de los consorcios, sus unidades, propietarios, gastos, liquidaciones, pagos, mantenimientos y reuniones.

La aplicación cuenta con dos perfiles de usuario:

- **Administrador:** puede gestionar los consorcios que tiene a su cargo y administrar la información relacionada con ellos.
- **Vecino / Propietario:** puede consultar la información de los consorcios y las unidades a las que se encuentra asociado.

Las opciones disponibles dependen del perfil con el que se ingrese al sistema.


## 2. Acceso a la aplicación

Consorcio360 cuenta con una versión publicada que permite utilizar el sistema directamente desde un navegador web, sin necesidad de instalar el proyecto ni ejecutar los servidores localmente.

**Enlace de acceso:**

https://trabajo-final-integrador-app-consor.vercel.app

Para ingresar:

1. Abrir el enlace de la aplicación.
2. En la pantalla de inicio de sesión, completar el correo electrónico y la contraseña.
3. Presionar el botón para iniciar sesión.
4. Una vez validado el acceso, el sistema mostrará las opciones correspondientes al perfil del usuario.

### Usuarios de demostración

Para facilitar la evaluación del proyecto, se encuentran disponibles dos cuentas de prueba:

- **Administrador:** permite acceder a las funcionalidades de gestión de Consorcio360.
- **Vecino:** permite consultar la información correspondiente a sus unidades y utilizar las funcionalidades habilitadas para este perfil.

Las credenciales de ambas cuentas se proporcionan junto con la entrega del proyecto.

Se recomienda realizar el recorrido con ambos perfiles para comprobar las diferencias de permisos y funcionalidades.

La aplicación también puede ejecutarse localmente siguiendo los pasos indicados en el README principal del repositorio.


## 3. Uso del sistema como administrador

El administrador tiene acceso a las herramientas de gestión de los consorcios que tiene asignados.

Desde el panel administrativo puede consultar y administrar la información general, económica y operativa.

### 3.1. Gestión de Consorcios

En la sección Consorcios se encuentra el listado de los consorcios administrados.

Desde allí se puede acceder a la información de cada uno y realizar las operaciones de administración disponibles.

### 3.2. Vista integral de un consorcio

Al ingresar a la información de un consorcio se puede consultar una vista general que reúne sus principales datos y permite tener una visión más completa de su situación.

La información se organiza en distintos apartados:

**Información general**

Permite consultar los datos principales del consorcio, como su identificación y dirección.

**Unidades y propietarios**

Muestra las unidades que pertenecen al consorcio y los propietarios asociados. Permite identificar cada departamento y consultar a quién pertenece.

**Coeficientes de participación**

Permite consultar los porcentajes de participación asignados a las unidades. Estos coeficientes se utilizan para distribuir los gastos comunes entre los propietarios.

**Gastos**

Muestra los gastos registrados para el consorcio, con sus conceptos e importes.

**Liquidaciones**

Permite consultar las liquidaciones realizadas y sus períodos. También se puede revisar el detalle de cada unidad, incluyendo el cargo del período, los saldos anteriores, los importes abonados y el saldo que queda para el período siguiente.

**Recaudación y pagos**

Permite consultar los pagos relacionados con el consorcio y realizar un seguimiento de los importes registrados y confirmados.

**Accesos directos**

La vista también incluye accesos a otras secciones relacionadas con el consorcio, como unidades, economía, mantenimientos, reuniones y usuarios.

Esta vista funciona como un punto central de consulta para evitar tener que ingresar a cada módulo por separado.

### 3.3. Gestión de unidades

Desde la sección Unidades se puede administrar la información de los departamentos pertenecientes a los consorcios.

Las unidades están vinculadas a un consorcio y a su propietario correspondiente.

Es importante mantener actualizados estos datos, ya que se utilizan para relacionar las expensas, los pagos y demás información del sistema.

### 3.4. Gestión de usuarios

En la sección Usuarios se puede consultar y administrar los usuarios registrados en el sistema, según los permisos disponibles para el administrador.

También se puede gestionar su estado de actividad cuando corresponda.

### 3.5. Gestión de gastos

Desde el módulo de Economía se administran los gastos correspondientes a cada consorcio.

Los gastos registrados intervienen en la elaboración de las liquidaciones.

Es importante seleccionar correctamente el consorcio al que corresponde cada gasto y completar los datos solicitados.

### 3.6. Liquidaciones de expensas

La sección de liquidaciones permite consultar y administrar las expensas de los distintos consorcios.

Cada liquidación corresponde a un consorcio y a un período determinado.

Al consultar una liquidación se puede revisar:

- El consorcio al que pertenece.
- El período liquidado.
- La cantidad de unidades incluidas.
- El estado de la liquidación.
- El detalle de los importes correspondientes a cada unidad.

En el detalle por unidad se muestran los siguientes conceptos:

- **Cargo del período:** importe correspondiente a los gastos del período.
- **Saldo anterior:** deuda o crédito que viene del período anterior.
- **Total a pagar:** importe resultante de considerar el cargo actual y el saldo anterior.
- **Total abonado:** importe de los pagos confirmados.
- **Saldo para el próximo período:** deuda pendiente o crédito que se trasladará al período siguiente.

Los saldos a favor se representan como importes negativos, ya que reducen el importe a pagar. Las deudas se muestran como importes positivos.

Una liquidación cerrada no permite seguir modificando sus gastos ni generar nuevamente otra liquidación para el mismo consorcio y período.

### 3.7. Administración de pagos

En la sección de pagos se puede consultar la información económica de las unidades y revisar los pagos registrados.

La información se encuentra organizada por consorcio y período para facilitar su lectura.

Se dispone de filtros para consultar los registros por:

- Consorcio.
- Período.
- Estado del pago.

También se muestran indicadores generales de importes liquidados, recaudados, pendientes y créditos a trasladar.

Cada pago permite consultar información como la unidad, el propietario, la fecha de registro y el comprobante, cuando se encuentra disponible.

Los pagos pendientes pueden ser gestionados por el administrador mediante las acciones correspondientes:

- **Confirmar pago:** registra el pago como confirmado.
- **Rechazar pago:** registra el pago como rechazado.

Después de realizar una de estas acciones, la información se actualiza para reflejar el nuevo estado.

### 3.8. Mantenimientos

Desde la sección Mantenimientos se puede consultar y administrar la información relacionada con los trabajos y solicitudes de mantenimiento de los consorcios.

La información permite realizar un seguimiento de los mantenimientos registrados y de sus fechas y estados.

### 3.9. Reuniones

En la sección Reuniones se puede consultar y administrar la información de las reuniones de los consorcios.

Este apartado permite mantener organizada la información relacionada con las reuniones y facilitar su consulta por parte de los usuarios asociados.

## 4. Uso del sistema como vecino o propietario

El perfil de vecino está destinado a los propietarios que necesitan consultar la información relacionada con sus unidades y consorcios.

Al iniciar sesión, el sistema muestra las secciones disponibles para este perfil.

El vecino puede consultar la información asociada a sus propios registros, sin acceder a las funciones administrativas.

### 4.1. Mis expensas

En la sección Mis Expensas se puede consultar la información de las expensas correspondientes a las unidades asociadas al usuario.

Si un propietario tiene unidades en distintos consorcios, la información se muestra vinculada a cada unidad y al consorcio al que pertenece.

Esto permite identificar correctamente a qué departamento y edificio corresponde cada importe.

En esta sección se pueden consultar:

- Consorcio.
- Identificación de la unidad.
- Período de la liquidación.
- Importe correspondiente al período.
- Saldos anteriores.
- Importes abonados.
- Deudas pendientes.
- Créditos a favor.

Los créditos a favor se descuentan de las obligaciones siguientes y, si no se utilizan completamente, pueden trasladarse a períodos posteriores.

### 4.2. Consulta de pagos

El vecino puede consultar la información de los pagos asociados a sus unidades y revisar el estado de los registros disponibles.

Cuando se muestra un pago, es importante verificar que corresponda a la unidad y al consorcio correctos.

Los pagos pendientes de revisión todavía no deben considerarse confirmados. La confirmación corresponde al administrador.

### 4.3. Mantenimientos

El vecino puede consultar la información de mantenimiento relacionada con los consorcios y unidades a los que se encuentra asociado, de acuerdo con los permisos de su perfil.

### 4.4. Reuniones

Desde esta sección puede consultar la información de las reuniones correspondientes a sus consorcios.

## 5. Recomendaciones para utilizar el sistema

Para evitar errores en la información, se recomienda:

- Verificar siempre el consorcio seleccionado antes de registrar o consultar información.
- Mantener actualizados los datos de las unidades y sus propietarios.
- Revisar los coeficientes de participación antes de realizar liquidaciones.
- Comprobar los gastos cargados antes de generar una liquidación.
- Revisar los saldos anteriores y los créditos a favor de cada unidad.
- Confirmar los pagos solamente después de verificar la información correspondiente.
- Comprobar que los comprobantes estén asociados al pago correcto.

## 6. Cierre de sesión

Al finalizar el uso de la aplicación, se recomienda cerrar la sesión mediante la opción correspondiente del sistema.

Esto permite proteger la información y evitar que otras personas puedan acceder a las funciones disponibles desde una sesión abierta.

## 7. Consideraciones finales

Consorcio360 busca centralizar la información administrativa y económica de los consorcios en una única aplicación.

Cada usuario puede acceder a las funciones correspondientes a su perfil, manteniendo separada la gestión administrativa de la consulta de información por parte de los vecinos.

La correcta carga y actualización de los datos permite que la información de unidades, propietarios, gastos, liquidaciones y pagos se mantenga relacionada y disponible para su consulta.