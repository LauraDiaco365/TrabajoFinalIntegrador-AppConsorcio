# 📐 Decisiones de Diseño y Registro de Cambios — Consorcio360

Este documento recopila las decisiones de arquitectura, diseño de datos, ajuste de alcance y el registro de cambios (changelog) realizados a partir de las observaciones de las entregas académicas.

---

## 1. Registro de Cambios y Ajustes (Changelog)

### 📩 Ajustes respecto a la Devolución de la Entrega 1
* **Definición del Stack Tecnológico:** A partir de las observaciones de la primera entrega, se acotó y simplificó el stack de tecnologías. Se resolvió postergar tecnologías complejas que figuraban en la propuesta inicial (tales como Celery, Redis, almacenamiento en MinIO/S3 y TypeScript) para enfocarse en un MVP robusto basado en **Python 3.12, Django, Django REST Framework, React y PostgreSQL**.

### 📩 Ajustes respecto a la Devolución de la Entrega 2
* **Incorporación de las apps `mantenimientos` y `reunions` al Diseño:** Se identificó que ambas apps ya existían creadas en el repositorio de Django pero carecían de definición en el Diagrama ER y en las reglas de negocio. Se tomó la decisión explícita de **mantener ambas apps dentro del alcance del proyecto**, completando su modelado conceptual en esta instancia de diseño sin realizar codificación.
* **Consolidación del Alcance y Limpieza:** Se archivó el borrador inicial (`README_anterior.md`) dentro de `docs/historial/` para eliminar contradicciones y se estableció el `README.md` principal como único documento de alcance vigente.
* **Higiene del Repositorio y Versionado (Git):** En respuesta al punto de higiene del repositorio, se procedió a incorporar un archivo `.gitignore` técnico adecuado para proyectos Python/Django y React. Asimismo, se removieron del seguimiento de Git (tracking) la carpeta de entorno virtual `venv/`, los archivos de base de datos local `*.sqlite3`, las carpetas de caché `__pycache__/` y de entorno `.env`, garantizando que solo permanezca en el repositorio el código fuente y la documentación técnica.
* **Proceso de Diseño vs. Codificación:** Se toma nota de la observación de la tutora respecto al código de prueba previo (modelos y tests de prorrateo). Se establece el compromiso explícito de no continuar con la etapa de codificación (Frontend, Backend o lógica) hasta que el diseño y la documentación de esta segunda entrega estén completamente aprobados.

---

## 2. Decisiones de Alcance del MVP

El alcance del proyecto fue refinado deliberadamente para garantizar la entrega de un sistema 100% funcional y probado en el tiempo académico disponible.

### Funcionalidades dentro del MVP actual:
* **Autenticación y Roles:** Usuarios con rol Administrador y Vecino (modelo único de Usuario).
* **Gestión de Consorcios y Unidades:** Alta de consorcios y asignación de unidades con porcentaje fiscal.
* **Gestión Económica:** Registro de gastos, generación de liquidaciones mensuales, cálculo automático de prorrateo (campo no persistido) y registro de pagos simulados.
* **Mantenimientos (Módulo en diseño):** Seguimiento del estado operativo de los arreglos del edificio mediante semáforo de estados.
* **Reuniones (Módulo en diseño):** Convocatoria a reuniones de vecinos con orden del día/temario.

### Funcionalidades diferidas (Mejoras Futuras fuera del MVP):
* Integración con servicios de almacenamiento externo (MinIO / S3) para fotos y archivos de actas.
* Tareas automáticas y diferidas con Celery + Redis.
* Pagos reales mediante pasarelas de pago o APIs bancarias.
* Votaciones complejas en línea y firma digital.

---

## 3. Modelo de Datos: Módulos Mantenimientos y Reuniones

En respuesta al requerimiento de la 2.ª entrega, se detalla el diseño conceptual de los modelos correspondientes a las apps `mantenimientos` y `reunions`.

### A. Módulo `mantenimientos`

* **Propósito:** Permitir al administrador registrar y realizar el seguimiento de los arreglos o tareas operativas dentro del consorcio, brindando visibilidad a los vecinos.
* **Entidad `Mantenimiento`:**
  * `id`: Identificador único (PK).
  * `consorcio_id`: Referencia al consorcio (FK).
  * `titulo`: Título descriptivo de la tarea (ej. "Reparación de bomba de agua").
  * `descripcion`: Detalle del trabajo a realizar.
  * `observaciones`: Campo de texto libre para notas de seguimiento, novedades o datos del proveedor.
  * `estado`: Estado de la tarea mediante semáforo (`pendiente`, `en_proceso`, `finalizado`).
  * `fecha_inicio`: Fecha de inicio o programación.
  * `fecha_fin`: Fecha de finalización (opcional/null si está pendiente).

* **Reglas de negocio:**
  * Un consorcio gestiona múltiples mantenimientos.
  * Los mantenimientos reflejan la operatividad del edificio; en esta etapa no generan cargos económicos automáticos en la liquidación de expensas.

---

### B. Módulo `reunions`

* **Propósito:** Permitir al administrador convocar a asambleas o reuniones de consorcio y publicar el temario para conocimiento de los vecinos.
* **Entidad `Reunion`:**
  * `id`: Identificador único (PK).
  * `consorcio_id`: Referencia al consorcio (FK).
  * `titulo`: Título o motivo de la reunión.
  * `fecha_hora`: Fecha y hora programada.
  * `lugar_o_enlace`: Ubicación física (ej. "SUM del edificio") o enlace simple para reunión virtual.
  * `temario`: Lista de puntos u orden del día a tratar durante la reunión.
  * `estado`: Estado de la convocatoria (`programada`, `realizada`, `cancelada`).

* **Reglas de negocio:**
  * Un consorcio convoca múltiples reuniones.
  * La entidad se limita a la convocatoria e información previa a tratar (temario), dejando la gestión de actas escaneadas o archivos adjuntos para etapas de mejoras futuras.

  ### 📩 Ajustes respecto a la Devolución de la Entrega 2 (parte2)
A partir de las observaciones realizadas por la tutora en la devolución de la segunda entrega, se llevaron a cabo ajustes integrales en el proyecto. 

En primer lugar, se trabajó en la **unificación del diseño y modelo de la base de datos**, dado que se detectaron inconsistencias y contradicciones entre el `README.md`, el esquema SQL (`database/schema.sql`), el diagrama ER (`docs/diagrama_er.md`) y el código del backend. 

Para resolver esto, se estableció **`docs/diagrama_er.md` como la única fuente de verdad oficial** para las especificaciones del modelo de datos. En consecuencia, el `README.md` fue modificado para apuntar directamente a dicha documentación en lugar de duplicar el diagrama, garantizando que el `schema.sql` y las futuras actualizaciones del código sigan estrictamente los lineamientos allí definidos.

---

### 1. Modificaciones en el Modelo de Datos

#### 1.1. Entidad UNIDAD (`consorcios_unidad`)
* **Unificación de atributos de localización:** Se consolidó el uso exclusivo de los campos `piso` y `departamento` para la identificación física de la unidad dentro de un consorcio.
* **Redefinición de la clave foránea a Propietario:** Se renombró la relación `usuario_id` a `propietario_id` (`nullable`) en `schema.sql` y en la documentación oficial, clarificando que representa la titularidad legal de la unidad.
* **Restricción de unicidad:** Se definió la restricción compuesta `UNIQUE (consorcio_id, piso, departamento)` para evitar duplicación de unidades en un mismo consorcio.
* **Soporte para múltiples propiedades:** Se explicitó que el campo `propietario_id` no posee restricción `UNIQUE`, permitiendo que un mismo usuario/propietario sea dueño de múltiples unidades dentro del mismo consorcio o en consorcios distintos.
* **Atributo `porcentaje_fiscal`:** Se definió el tipo de dato `NUMERIC(5, 2)` para permitir decimales precisos. Se estableció la regla de integridad de negocio donde la suma de los porcentajes fiscales de todas las unidades de un mismo consorcio debe totalizar exactamente el 100.00%.
#### 1.2. Entidad CONSORCIO (`consorcios_consorcio`)
* **Relación con Administrador:** Se agregó el campo `administrador_id` (FK a `usuarios_usuario`) para vincular formalmente cada consorcio con su administrador.
* **Soporte multiconsorcio:** Se estableció que `administrador_id` no posee restricción `UNIQUE`, dando soporte a la regla de negocio de que un único usuario administrador puede gestionar múltiples consorcios.
#### 1.3. Entidad GASTO (`economia_gasto`)
* **Unificación de atributos:** Se adoptó `descripcion` como campo oficial para el detalle del gasto.
* **Inclusión del tipo de gasto:** Se incorporó el campo `tipo` (`ordinario` / `extraordinario`) en `schema.sql`, `diagrama_er.md` y documentación, dando cumplimiento al alcance funcional para la distinción de expensas.
* **Ciclo de vida y asociación a Liquidación (`liquidacion_id`):** Se confirmó la clave foránea `liquidacion_id` (`nullable`). Cuando el administrador registra un gasto diario, el campo nace nulo (`NULL`). Cuando se procesa o liquida el mes, dichos gastos se asocian oficialmente a la `liquidacion_id` correspondiente, quedando vinculados de forma inmutable al momento de cerrar la liquidación.
* **Estandarización de Enums/CHECK en SQL:** Se definió que los valores de tipo Enum/CHECK en el DDL de PostgreSQL irán formalmente en mayúsculas (por ejemplo, `'ORDINARIO'`, `'EXTRAORDINARIO'`), garantizando la compatibilidad y convención estándar de bases de datos relacionales.
#### 1.4. Entidad LIQUIDACIÓN (`economia_liquidacion`) y Regla de Cierre
* **Inclusión del campo `estado`:** Se incorporó la columna `estado` (`ABIERTA` / `CERRADA`) en `schema.sql` y `diagrama_er.md`.
* **Corrección de la postura sobre `monto_total` y Prorrateo:**
  * **Aclaración sobre la observación del README:** Anteriormente, el `README.md` indicaba que el prorrateo se calculaba únicamente de forma dinámica y no se persistía en la base de datos. Sin embargo, se identificó que este enfoque provocaba un fallo de integridad: cualquier modificación o carga posterior de un gasto en una liquidación pasada alteraba retroactivamente las deudas y expensas históricas de los vecinos.
  * **Nuevo criterio adoptado:** Se decidió **persistir el `monto_total`** en la tabla `economia_liquidacion`. 
  * **Funcionamiento:** Mientras la liquidación permanece `ABIERTA`, el importe a pagar por cada unidad se calcula dinámicamente según su porcentaje fiscal sobre los gastos vigentes. Al pasar al estado `CERRADA`, el sistema congela y guarda de forma definitiva el `monto_total` y la lista de gastos asociados, garantizando la inmutabilidad de los saldos e importes históricos emitidos.
  **Validación de la regla del 100% en Porcentaje Fiscal:** Se definió la regla de negocio que exige que la suma de los campos `porcentaje_fiscal` de todas las unidades pertenecientes a un mismo consorcio debe ser exactamente igual a 100.00% ($\sum = 100.00\%$). El backend validará esta condición previa al procesamiento y cierre de la liquidación para asegurar un prorrateo matemáticamente exacto. Si la suma no alcanza o excede el 100.00%, la aplicación bloqueará la operación y notificará al administrador.
  **Soporte Relacional de Pagos Parciales:** La relación $1:N$ entre `LIQUIDACION` y `PAGO` permite registrar múltiples cobros para una misma expensa de la unidad. El saldo pendiente se calcula dinámicamente como $\text{Monto Expensa} - \sum \text{Pagos Confirmados}$, habilitando pagos en cuotas o adelantos.
* **Restricción de periodo único:** Se agregó la restricción `UNIQUE (consorcio_id, mes, anio)` para evitar liquidaciones duplicadas en un mismo mes/año para un consorcio.
#### 1.5. Entidad PAGO (`economia_pago`)
* **Inclusión de `estado` y flujo de verificación:** Se incorporó el campo `estado` (`pendiente` / `confirmado`) con valor por defecto `'pendiente'` en `schema.sql`, `diagrama_er.md` y `README.md`. Esto respalda la regla de negocio donde el pago registrado por el vecino requiere la posterior verificación y confirmación del administrador.
* **Unificación de atributos de auditoría y respaldo:** Se consolidaron los campos `comprobante` (referencia al archivo o comprobante adjunto, `nullable`) y `registrado_por` (FK a `usuarios_usuario`, `nullable`) para unificar la trazabilidad entre DDL, diagramas y documentación.
#### 1.6. Entidad MANTENIMIENTO (`mantenimiento_mantenimiento`)
* **Inclusión de `estado` y semáforo de seguimiento:** Se incorporó el campo `estado` (`pendiente` / `en_proceso` / `finalizado`) con valor por defecto `'pendiente'` en `schema.sql`, `diagrama_er.md` y `README.md`.
* **Incorporación de `monto` y deslinde contable:** Se agregó la columna `monto` (`NUMERIC(12, 2)`, `nullable`) para registrar el costo presupuestado/estimado de la obra o reparación edilicia. Se aclaró la regla de negocio: este campo es meramente informativo dentro del módulo de mantenimiento para dar visibilidad al vecino, evitando la duplicación contable ya que la erogación real se liquida formalmente a través de la entidad `GASTO` (`economia_gasto`).
* **Seguimiento temporal con `fecha_solicitud`, `fecha_inicio` y `fecha_fin`:** Se incorporó `fecha_solicitud` (`DATE`, por defecto la fecha actual), junto con `fecha_inicio` y `fecha_fin` (`DATE`, `nullable`) para controlar con precisión las distintas etapas del ciclo de vida de la reparación.
* **Incorporación de `observaciones`:** Se agregó el campo `observaciones` (`TEXT`, `nullable`) para permitir anotaciones operativas y notas de avance por parte del administrador.
#### 1.7. Entidad REUNIÓN (`reuniones_reunion`)
* **Inclusión de `estado` y ciclo de vida:** Se incorporó la columna `estado` (`pendiente` / `finalizada` / `cancelada`) con valor por defecto `'pendiente'` en `schema.sql`, `diagrama_er.md` y `README.md` para reflejar el estado operativo de la asamblea o reunión de consorcio.
* **Consolidación de campos de convocatoria:** Se estandarizaron las columnas `temario` (`TEXT`) y `lugar_o_enlace` (`VARCHAR(255)`, `nullable`), permitiendo gestionar tanto asambleas presenciales como encuentros virtuales asi como tambien listar los temas a tratar en la misma
* **Estandarización temporal:** Se definió la fecha y hora mediante `TIMESTAMP WITH TIME ZONE` para garantizar la correcta precisión horaria del encuentro.
#### 1.8. Entidad USUARIO (`usuarios_usuario`)
* **Incorporación de restricción `CHECK` en `rol`:** Se agregó la restricción `CHECK (rol IN ('administrador', 'vecino'))` con valor por defecto `'vecino'` en `schema.sql` y `diagrama_er.md` para garantizar la integridad de los perfiles de acceso.
* **Integridad de Identidad (`NOT NULL`):** Se definió la obligatoriedad estricta (`NOT NULL`) en los campos `first_name` y `last_name`, garantizando que todo usuario (vecino o administrador) esté plenamente identificado para la emisión de liquidaciones, recibos y convocatorias.
* **Compatibilidad con `AbstractUser` de Django:** Se alineó la DDL manteniendo las columnas del modelo de autenticación personalizado (`username`, `email`, `password`, `is_superuser`, `is_staff`, `is_active`, `date_joined`, `last_login`, `telefono`) asegurando restricciones de unicidad (`UNIQUE`) en `username` y `email`.

## 📝 Registro de Decisiones de Arquitectura y stack tecnologico
### 1. Reorganización de la Estructura del Backend y `manage.py`
- **Observación:** Existían inconsistencias en la ubicación de `manage.py` dentro de la carpeta `config/` y la falta de coincidencia entre la documentación del README y el árbol real.
- **Resolución:** 
  - Se reubicó `manage.py` en la raíz del directorio `backend/` (a la par de las aplicaciones y la carpeta `config/`), alineándolo al estándar oficial de Django.
  - Se vinculó explícitamente `manage.py` con `config.settings`.
  - Se actualizó el mapa del repositorio en el `README.md` reflejando de forma fidedigna la estructura física final.

### 2. Simplificación de Infraestructura y Eliminación de Servicios Heredados
- **Observación:** El repositorio conservaba servicios inactivos (Redis, MinIO) y la configuración de `docker-compose.yml` en conflicto con las decisiones de diseño expuestas.
- **Resolución:** 
  - Se eliminó el archivo `docker-compose.yml` para evitar sobre-ingeniería (*scope creep*).
  - El entorno local pasó a operar mediante entornos virtuales nativos (`venv`) y PostgreSQL local.
  - El almacenamiento de archivos e imágenes se gestiona directamente mediante `Pillow` y el sistema de archivos de Django (`MEDIA_ROOT`), descartando dependencias de MinIO/Redis.

### 3. Exclusión Estricta de Entornos Locales en Versionado
- **Observación:** Riesgo de subir binarios o bases de datos locales de prueba al repositorio de Git.
- **Resolución:** Inclusión explícita en `.gitignore` de la carpeta del entorno virtual (`venv/`) y la base de datos de pruebas locales (`db.sqlite3`), garantizando que la instalación limpia se ejecute desde `requirements.txt` y la base de datos relacional PostgreSQL.

### 4. Depuración de Dependencias y Sincronización de Testing (`requirements.txt` y Pytest)
- **Observación:** Faltaba `pytest` en `requirements.txt` a pesar de estar mencionado en la documentación, y existía duplicación en el driver de PostgreSQL (`psycopg` vs `psycopg-binary`).
- **Resolución:** 
  - Se unificó el conector a PostgreSQL conservando únicamente `psycopg-binary`.
  - Se incorporaron `pytest` y `pytest-django` al `requirements.txt`.
  - Se agregó el archivo `pytest.ini` en la raíz de `backend/` para conectar el runner de pruebas con `config.settings`, manteniendo compatibilidad total con la suite basada en `django.test.TestCase`.
  ### 5. Actualización y Estandarización de la Guía de Instalación Local (`README.md`)
- **Observación de la Cátedra:** La versión anterior del instructivo de instalación incluía pasos obsoletos vinculados a `docker compose up -d`, referencias a bases de datos opcionales en SQLite y comandos ejecutados sin especificar el directorio activo, lo que generaba ambigüedad en la ejecución de `manage.py` y en la gestión de dependencias.
- **Justificación del Cambio:**
  - **Alineación con la arquitectura nativa:** Se reestructuró la guía paso a paso reflejando la eliminación de Docker y formalizando el uso de **Python 3.12 (`venv`)** y **PostgreSQL 16** nativo en el puerto `5432`.
  - **Claridad operativa y navegación de directorios:** Se explicitó la navegación previa al directorio `backend/` para ejecutar los comandos de Django (`manage.py migrate`, `createsuperuser`, `runserver`) desde su ubicación física correcta, así como el uso de `requirements.txt`.
  - **Inclusión del entorno Frontend:** Se incorporó de forma transparente el flujo para React 18 + Vite (`cd frontend`, `npm install`, `npm run dev`) indicando expresamente el uso de una segunda terminal en paralelo para mantener ambos servicios activos (`localhost:8000` y `localhost:5173`).
  - **Verificación de Calidad:** Se integró la ejecución opcional del comando `pytest` dentro del flujo de setup del backend, permitiendo a la cátedra validar de forma inmediata la suite de pruebas unitarias al clonar el proyecto.
  ### 6. Desacoplamiento de Credenciales Sensibles mediante Variables de Entorno
- **Observación de la Cátedra:** Existían credenciales de base de datos escritas directamente en texto plano (*hardcoded*) dentro de `settings.py`, sin hacer uso efectivo de la librería `python-decouple` declarada en las dependencias.
- **Resolución y Refactorización:**
  - **Refactor de `settings.py`:** Se parametrizaron `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, el bloque de `DATABASES` (PostgreSQL) y la lista de orígenes permitidos en `CORS_ALLOWED_ORIGINS` utilizando la librería `decouple.config`.
  - **Creación de `.env.example`:** Se incorporó una plantilla pública de configuración en la raíz del backend (`backend/.env.example`) que documenta las claves necesarias para la inicialización del entorno.
  - **Protección de Secretos:** Se reforzó la regla en `.gitignore` para garantizar que el archivo `.env` local (con credenciales reales) nunca sea subido al repositorio de versionado.

  ## 📩 Ajustes respecto a la devolución de la 3.ª entrega y etapa final del proyecto

A partir de la devolución de la tercera entrega, de las revisiones realizadas sobre el diseño y de la posterior implementación del sistema, se continuó trabajando en la adecuación entre la documentación, el modelo de datos, las reglas de negocio y el funcionamiento real de la aplicación.

En esta etapa se retomaron las definiciones realizadas en las entregas anteriores y se avanzó con la implementación completa de los módulos que inicialmente se encontraban en etapa de diseño. También se realizaron ajustes a partir de errores detectados durante las pruebas, se revisaron validaciones existentes y se incorporaron mejoras en la interfaz para facilitar las tareas de administración y consulta.

Las decisiones se documentan a continuación, diferenciando las modificaciones relacionadas con las observaciones docentes de aquellas que surgieron durante el desarrollo y las pruebas funcionales.

### 1. Adecuación del modelo de datos a las correcciones y al diseño definitivo

Durante la revisión de la implementación se detectaron diferencias entre algunos modelos del backend y las definiciones establecidas en el diagrama entidad-relación. Se decidió corregir estas diferencias para mantener la correspondencia entre el modelo documentado y el implementado.

En la entidad **Unidad**, se reemplazó el campo `numero` por los campos `piso` y `departamento`, ambos de tipo cadena de caracteres. Esta decisión permite representar ubicaciones que pueden incluir valores alfanuméricos, como planta baja o departamentos identificados con letras. También se estableció la unicidad de la combinación de consorcio, piso y departamento, evitando duplicaciones dentro de un mismo edificio.

En la entidad **Usuario**, se mantuvo `AbstractUser` como modelo base de Django para aprovechar los mecanismos de autenticación existentes, evitando duplicar información y funcionalidades del framework. Se estableció la unicidad del correo electrónico y se incorporó el teléfono como dato opcional. También se mantuvieron los roles de administrador y vecino, con el rol vecino como valor predeterminado para los nuevos registros.

Estas modificaciones respondieron a la necesidad de mantener la implementación alineada con el diseño y asegurar que los datos representen correctamente las situaciones previstas para el sistema.

### 2. Implementación de la arquitectura y separación de responsabilidades

Una vez consolidado el diseño, se avanzó con la implementación del backend utilizando Django y Django REST Framework, organizando las funcionalidades en aplicaciones independientes: usuarios, consorcios, economía, mantenimientos y reunions.

Se decidió mantener las validaciones y reglas de negocio principalmente en el backend, evitando depender exclusivamente de los controles de la interfaz. De esta manera, las restricciones se aplican también cuando las operaciones se realizan directamente mediante la API.

Se incorporaron serializadores específicos para validar y transformar los datos recibidos, ViewSets para organizar las operaciones sobre los recursos y permisos para controlar el acceso según el rol y la relación del usuario con cada consorcio.

También se implementó un formato centralizado para las respuestas de error de la API. La decisión se tomó para evitar que cada módulo devolviera respuestas con estructuras diferentes y facilitar que el frontend pudiera informar al usuario qué dato debía corregir o qué operación no estaba permitida.

### 3. Seguridad, autenticación y protección de los roles

Se implementó la autenticación mediante JWT utilizando SimpleJWT, con inicio de sesión mediante correo electrónico y contraseña. Se mantuvo el registro público de vecinos, asignando el rol automáticamente desde el backend para impedir que una persona pueda registrarse seleccionando un perfil de administrador.

Durante las pruebas se revisaron los permisos de los dos perfiles principales. Se decidió que los administradores puedan gestionar los usuarios y los datos de sus consorcios, mientras que los vecinos solamente puedan consultar y modificar su propia información y acceder a los datos correspondientes a sus unidades.

También se reforzó la protección de las cuentas administrativas. Se incorporaron controles para impedir que un administrador cambie su propio rol, elimine su propia cuenta o realice una operación que deje al sistema sin administradores activos. Se mantiene la posibilidad de promover a un vecino a administrador y de modificar el rol de otros usuarios, siempre que se respete la protección del último administrador activo.

La decisión de reforzar estas restricciones surgió de la revisión del funcionamiento del panel administrativo y de la necesidad de evitar que una operación realizada desde la interfaz pudiera dejar al sistema sin una cuenta con permisos de administración.

### 4. Revisión de las reglas económicas y del cálculo de liquidaciones

Durante el desarrollo del módulo de Economía se retomaron las reglas de prorrateo, distribución de gastos y cálculo de saldos que se habían definido en las etapas anteriores.

Se decidió mantener el porcentaje fiscal como criterio de distribución de los gastos entre las unidades. Para evitar diferencias ocasionadas por el redondeo de importes monetarios, se implementó un procedimiento basado en el método de los mayores restos. Primero se calcula la participación de cada unidad y luego se distribuyen los centavos restantes entre aquellas que presentan las mayores fracciones decimales. De esta manera, la suma de los importes asignados coincide exactamente con el total de gastos de la liquidación.

También se completó el tratamiento de las deudas pendientes y los saldos a favor. Se decidió conservar estos valores asociados a cada unidad mediante los detalles de liquidación, permitiendo trasladar las deudas a períodos posteriores y aplicar los créditos generados por pagos superiores al importe adeudado. Solamente los pagos confirmados intervienen en estos cálculos, ya que los pagos pendientes o rechazados no deben modificar la situación económica de la unidad.

Estas decisiones permiten conservar el historial de las obligaciones y los pagos, evitando que la situación de un período anterior se pierda al generar una nueva liquidación.

### 5. Criterio de cierre de las liquidaciones

Durante las pruebas se observó que una liquidación abierta podía mostrar un importe total igual a cero, aun cuando ya existieran gastos registrados para ese período. Al revisar el modelo y el procedimiento de cierre se comprobó que el importe definitivo se calcula y persiste cuando la liquidación pasa al estado CERRADA.

Por lo tanto, se determinó que no se trataba de un error en el cálculo, sino de una diferencia entre la información disponible durante la preparación de la liquidación y la información consolidada al cerrarla.

A partir de esta observación se decidió incorporar una vista estimada del total de gastos mientras la liquidación permanece abierta. Este importe se obtiene considerando los gastos del mismo consorcio y período que todavía no están asociados a otra liquidación. Una vez cerrada, se muestra el importe definitivo persistido por el backend.

También se incorporó una referencia a la fecha sugerida de cierre, correspondiente al último día del mes. Si la liquidación continúa abierta luego de esa fecha, la interfaz muestra un aviso para que el administrador pueda revisarla.

Se decidió mantener el cierre manual y no implementar un cierre automático. La justificación es que el administrador debe poder revisar los gastos y verificar la información antes de consolidar los importes definitivos.

Se conservó además la restricción de una única liquidación por consorcio, mes y año. Durante las pruebas se comprobó que el sistema impide generar una segunda liquidación para el mismo período y que tampoco permite incorporar nuevos gastos a una liquidación cerrada.

Finalmente, se decidió mantener la protección de las liquidaciones cerradas sin incorporar una opción de reapertura desde la interfaz. Esta decisión evita modificar accidentalmente información económica que ya fue consolidada y utilizada para calcular los saldos de las unidades.

### 6. Mejoras en la consulta y administración de pagos

Durante la revisión del módulo de pagos se observó que era necesario facilitar la consulta de la situación económica de cada unidad, tanto para el administrador como para los vecinos.

Se decidió aprovechar los valores calculados por el backend para mostrar el total a pagar, los importes abonados, el saldo pendiente y el saldo a favor, evitando duplicar en el frontend los cálculos de las reglas económicas.

En el perfil del vecino se incorporó una tabla con el estado de sus liquidaciones. En el panel de administración se reorganizó la información para permitir consultar los saldos por consorcio, período y unidad, incorporando filtros y un resumen de los importes liquidados, recaudados, pendientes y a favor.

Se mantuvo también la gestión individual de los pagos registrados por los vecinos, permitiendo al administrador confirmar o rechazar los pagos pendientes. Los estados y las validaciones se conservan bajo el control del backend.

La decisión de utilizar tablas, filtros y resúmenes respondió a la necesidad de mejorar la lectura de la información cuando existen varios consorcios, períodos y unidades, sin modificar las reglas contables ni el modelo de datos.

### 7. Correcciones derivadas de errores detectados durante las pruebas

Durante las pruebas funcionales se detectaron situaciones en las que algunas validaciones existentes en los modelos no se traducían correctamente en respuestas de la API.

En el registro de usuarios se observó que, cuando se ingresaba una contraseña demasiado corta, el backend devolvía un error de validación, pero el frontend no mostraba correctamente el motivo. Se decidió ajustar el procesamiento de las respuestas para recuperar los detalles de los errores y presentarlos en el formulario. De esta manera, el usuario recibe un mensaje concreto y puede corregir los datos sin tener que interpretar un error genérico.

En el módulo de Mantenimiento se detectó que registrar una fecha de inicio anterior a la fecha de solicitud provocaba una respuesta HTTP 500. Al revisar el código se comprobó que el modelo ya contenía la validación correspondiente, pero el serializer no convertía correctamente la excepción de Django en una excepción de validación de Django REST Framework.

Se decidió conservar la regla de negocio y corregir el tratamiento de la excepción en `backend/mantenimientos/serializers.py`. Así, la API devuelve un error de validación controlado y el frontend puede informar el motivo sin presentar un error interno del servidor.

En ambos casos se optó por corregir la comunicación entre el backend y el frontend, en lugar de eliminar las validaciones existentes. La justificación fue preservar la integridad de los datos y mejorar la experiencia de uso.

### 8. Finalización del módulo de Mantenimiento

Una vez completada su implementación, se revisaron las operaciones de registro, actualización y consulta de los mantenimientos.

Se mantuvo la separación entre el seguimiento operativo de una reparación y su tratamiento contable. El monto informado en el mantenimiento tiene carácter descriptivo o estimativo y no genera automáticamente un gasto ni un cargo en la liquidación. La erogación efectiva debe registrarse mediante el módulo de Economía, evitando duplicar importes.

También se mantuvieron las restricciones de acceso: el administrador gestiona los mantenimientos de sus consorcios y los vecinos pueden consultar los correspondientes a los consorcios en los que poseen unidades.

La corrección del tratamiento de errores de validación permitió completar las pruebas de registro y mantener las reglas de fechas definidas para el módulo.

### 9. Finalización y mejoras del módulo de Reuniones

Durante la revisión del módulo de Reuniones se comprobó la necesidad de permitir el registro de encuentros que ya se realizaron, para conservar sus antecedentes dentro del sistema. Por este motivo, se decidió mantener la posibilidad de registrar reuniones con fechas pasadas.

También se mantuvo como requisito que una reunión no pueda pasar al estado FINALIZADA si no tiene completo el campo `resumen`. Este campo se incorporó al modelo para almacenar el contenido del acta o una síntesis de lo tratado. La validación se realiza tanto en el modelo como en el serializer, evitando que la restricción dependa únicamente de la interfaz.

Durante las pruebas de la pantalla administrativa se detectó que, una vez finalizada una reunión, el formulario de edición seguía visible y no resultaba suficientemente claro dónde consultar el resumen. También se observó que la cantidad de reuniones podía dificultar la consulta cuando un administrador gestionaba varios consorcios.

A partir de estas observaciones se decidió conservar la presentación mediante tarjetas e incorporar filtros combinados por consorcio y estado, junto con un ordenamiento que prioriza las reuniones pendientes y las fechas próximas.

Además, las reuniones finalizadas muestran el resumen como acta y dejan de presentar el formulario de edición. Se aplicó el mismo criterio de consulta sin edición a las reuniones canceladas. De esta forma se facilita la consulta histórica y se evita que una reunión cuyo ciclo ya terminó parezca todavía pendiente de modificaciones.

Estas mejoras se realizaron en la interfaz sin modificar las relaciones ni agregar nuevas entidades al modelo de datos. Se conservaron las reglas de negocio ya implementadas en el backend.

### 10. Criterios de integración entre frontend y backend

Durante la etapa final se completó la integración de los componentes de React con los endpoints de la API. Se decidió mantener las operaciones de consulta y modificación centralizadas en el servicio de comunicación con el backend, evitando que cada componente implemente de manera independiente las solicitudes HTTP y el tratamiento de errores.

Se revisaron los estados de carga, los mensajes de error y la actualización de la información luego de realizar operaciones administrativas. También se ajustaron las pantallas para que las acciones disponibles dependan del rol y del estado de los registros.

En los módulos económicos se priorizó utilizar la información calculada por el backend, mientras que las mejoras de presentación —tablas, filtros, agrupaciones y avisos— se resolvieron en el frontend cuando no requerían modificar las reglas de negocio ni la estructura de los datos.

Este criterio permitió mejorar la usabilidad sin trasladar al cliente responsabilidades que corresponden al servidor.

### 11. Actualización de la documentación y coherencia final del proyecto

Como parte del cierre se decidió revisar nuevamente la documentación para que describa el sistema efectivamente implementado y no conserve referencias a funcionalidades que todavía figuraban como pendientes en etapas anteriores.

Se estableció que cada documento debe mantener su finalidad específica:

- `registro_de_desarrollo.md` conserva el recorrido cronológico de las modificaciones, las pruebas, los errores encontrados y las soluciones aplicadas.
- `decisiones_de_diseno.md` reúne las decisiones adoptadas y sus justificaciones, incluyendo las surgidas de las devoluciones docentes y de la implementación.
- `reglas_de_negocio.md` describe las restricciones y comportamientos que debe respetar el sistema.
- `requerimientos_funcionales.md` refleja las funcionalidades disponibles para cada perfil.
- `diagrama_er.md` representa las entidades, atributos y relaciones vigentes, incorporando únicamente los cambios que afectan el modelo de datos.
- `modulos_y_arquitectura.md` describe la organización y el estado real de los módulos y de la arquitectura.
- `api.md` documenta los endpoints efectivamente implementados y sus rutas reales.

Se decidió conservar el registro de desarrollo completo, sin reemplazarlo por un resumen, y trasladar a los documentos correspondientes las decisiones y modificaciones que tienen impacto en el diseño, las reglas y los requerimientos.

Esta separación evita duplicar todo el historial en cada documento y permite consultar tanto el proceso de desarrollo como las definiciones vigentes del sistema.

### 12. Verificaciones de la etapa final

Las modificaciones se verificaron mediante pruebas manuales desde los perfiles de administrador y vecino, consultas a la API, comprobaciones de validaciones y compilaciones del frontend.

Entre las verificaciones realizadas se incluyen:

- Registro, autenticación y consulta del perfil de usuarios.
- Restricciones de acceso y protección de roles administrativos.
- Alta y administración de consorcios y unidades.
- Validación de porcentajes fiscales y prevención de unidades duplicadas.
- Registro de gastos y generación de liquidaciones.
- Consulta del importe estimado de liquidaciones abiertas y del importe definitivo al cerrarlas.
- Restricciones sobre liquidaciones cerradas y períodos duplicados.
- Consulta de saldos y gestión de pagos pendientes.
- Registro y validación de mantenimientos.
- Registro de reuniones pasadas, obligatoriedad del resumen para finalizar y consulta de actas.
- Funcionamiento conjunto de los filtros de reuniones por consorcio y estado.
- Compilación de producción del frontend y comprobaciones generales del backend.

Las pruebas permitieron corregir errores de integración y presentación que no habían aparecido durante el diseño inicial. También permitieron confirmar que algunas situaciones que parecían errores —como el importe definitivo de una liquidación abierta— respondían a decisiones ya establecidas en el modelo y requerían mejorar la presentación, no modificar la regla de negocio.

Con estas modificaciones se completó la implementación de los módulos previstos para el alcance del proyecto y se avanzó en la adecuación de la documentación al funcionamiento final de Consorcio360.

### 13. ### Nueva vista integral de Consorcios en el panel de administración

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

### 14. ### Vista integral de Consorcios para la administración

Se decidió incorporar una vista integral dentro de la sección de Consorcios del panel administrativo para centralizar la información de cada edificio.

La decisión surgió de la necesidad de facilitar el trabajo del administrador, ya que la información de un mismo consorcio se encontraba distribuida en diferentes módulos. Esto obligaba a navegar entre varias secciones para obtener una visión completa de su situación.

Se estableció que cada consorcio debía contar con una vista propia que reuniera sus datos generales, unidades, propietarios, coeficientes de participación, gastos, liquidaciones y pagos.

También se decidió incluir el detalle de las liquidaciones y su distribución por unidad, porque no alcanza con conocer únicamente los importes generales: es importante poder identificar cómo se compone el cargo de cada departamento y qué saldos tiene pendientes o a favor.

En cuanto a los pagos, se consideró necesario mostrar su situación para facilitar el seguimiento de la recaudación y distinguir los pagos registrados de los que todavía necesitan confirmación.

Además, se incorporaron accesos directos a los módulos de Unidades, Economía, Mantenimientos, Reuniones, Usuarios y Consorcios. El objetivo fue que la vista funcionara como un punto central de consulta y navegación, sin tener que duplicar las funcionalidades que ya existen en otras secciones.

Se priorizó reutilizar los datos existentes y mantener las relaciones entre las entidades, de manera que cada información se muestre vinculada al consorcio al que realmente pertenece.

La decisión busca mejorar la organización del panel administrativo, reducir la navegación innecesaria y ofrecer una visión general más clara de la situación de cada consorcio.
### 15. ### Decisión de despliegue y publicación de la aplicación

Para publicar Consorcio360 se decidió utilizar servicios externos especializados en alojamiento de aplicaciones web.

Se seleccionó Vercel para el frontend, Render para el backend y Supabase para alojar la base de datos. El código fuente se mantiene versionado en GitHub.

Esta distribución permite mantener separadas las partes de la aplicación y utilizar servicios específicos para cada una de ellas.

Se consideró importante completar la publicación y verificar la comunicación entre los servicios para que el sistema pudiera utilizarse fuera del entorno local de desarrollo.

La etapa de despliegue se considera finalizada, por lo que el proyecto cuenta con una versión publicada para su demostración y presentación.

### Cierre de las etapas de desarrollo

Una vez completadas la implementación, las correcciones funcionales, las pruebas y la publicación de la aplicación, se estableció como siguiente actividad la elaboración del informe final.

El objetivo es documentar el proceso completo de desarrollo, justificar las decisiones tomadas y presentar de manera ordenada los resultados obtenidos.