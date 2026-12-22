# 🏢 Consorcio360

**Consorcio360** es una aplicación web diseñada para la gestión integral y transparente de consorcios. La plataforma centraliza la administración económica, el seguimiento operativo de mantenimientos y la comunicación entre administradores y vecinos.

---

## 🎯 Objetivo y Circuito del Sistema

El objetivo del proyecto es desarrollar un sistema funcional que cubra el flujo completo de la vida cotidiana de un consorcio.

### 🔄 Circuito principal que posibilita la aplicación:

**1. Configuración del Consorcio:** Alta del consorcio, registro de unidades habitacionales y asignación del porcentaje fiscal correspondiente a cada unidad.

**2. Gestión Económica:** Registro de gastos ordinarios y extraordinarios, generación de liquidaciones mensuales, cálculo automático del prorrateo según el porcentaje fiscal y emisión de estados de cuenta.

**3. Registros de Pago:** Posibilidad de que los vecinos registren sus pagos y el administrador los confirme o rechace.

**4. Seguimiento de Mantenimientos:** Registro de trabajos edilicios o reparaciones con estados de seguimiento (`pendiente`, `en_proceso`, `finalizado`) y observaciones.

**5. Convocatoria a Reuniones:** Creación de convocatorias a asambleas o reuniones de consorcio con fecha, hora, lugar o enlace y temario. Al finalizar, el administrador puede publicar un resumen o acta.

---

## 📌 Decisión de Alcance y Registro de Cambios

Para garantizar la claridad del proyecto y responder punto por punto a las devoluciones de la tutora, documentamos las siguientes decisiones:

### 📩 Ajustes de la 1.ª Entrega
* **Ajuste del Stack Tecnológico:** A partir de las observaciones de la primera entrega, simplificamos la arquitectura y dejamos fuera de esta etapa inicial tecnologías complejas como Celery, Redis, almacenamiento en MinIO/S3 y TypeScript. Decidimos enfocarnos en un MVP sólido y funcional basado en Django 5.x, Django REST Framework, React y PostgreSQL.

### 📩 Ajustes de la 2.ª Entrega
* **Unificación del Alcance:** Definimos este `README.md` como el documento principal de presentación y alcance vigente. Para evitar contradicciones, el borrador inicial (`README_anterior.md`) fue movido a la carpeta `docs/historial/` únicamente como registro histórico del proyecto.
* **Inclusión de los Módulos (`mantenimientos` y `reunions`):** Se incorporaron ambas aplicaciones al diseño y posteriormente se completó su desarrollo, integrándolas al funcionamiento del sistema.
* **Higiene del Repositorio (`.gitignore`):** Agregamos un archivo `.gitignore` para proyectos Django y React, excluyendo los entornos virtuales, archivos de configuración local y carpetas de caché.
* **Respeto al Proceso de Diseño:** Se tomó en cuenta la indicación de validar el diseño antes de avanzar con la implementación. El desarrollo posterior se realizó tomando como referencia la documentación técnica y las observaciones recibidas.

### 📩 Ajustes de la 2.ª Entrega (Revisión)
Se completó una refactorización y saneamiento integral del repositorio para responder a las observaciones del equipo docente:

- **Modelo de Datos Unificado:** Se estableció `docs/diagrama_er.md` como referencia documental del modelo entidad-relación. Se revisó su correspondencia con los modelos ORM de Django y la estructura de datos implementada.
- **Documentación Arquitectónica y API:** Se incorporó en la documentación el listado de requerimientos (`RF`/`RNF`), la matriz de permisos por rol (RBAC), los diagramas de flujos y el diseño de la API REST.
- **Reglas de Negocio Consolidadas:** Se documentaron los criterios de negocio, incluyendo el control de porcentajes fiscales, el cierre de liquidaciones, la política de pagos y la visibilidad de información según el consorcio.
- **Seguridad e Infraestructura:** Se eliminó la exposición de credenciales mediante `python-decouple` y la plantilla `backend/.env.example`. Se incorporaron las dependencias necesarias para las pruebas automatizadas.
- **Estructura y Limpieza del Repositorio:** Se reorganizó la carpeta `backend/` para permitir la ejecución de `python manage.py` desde su ubicación y se excluyeron del versionado los entornos locales, archivos temporales y cachés.

### 📩 Ajustes posteriores y etapa final del desarrollo
Luego de completar la etapa de diseño y recibir las devoluciones correspondientes, se retomó el desarrollo integral de la aplicación. Se avanzó sobre los módulos existentes, se completó la integración entre backend y frontend y se revisaron las reglas de negocio y los permisos de acceso.

Entre los principales avances se destacan:

- **Integración de los módulos:** Se completaron las funcionalidades de usuarios, consorcios, unidades, economía, mantenimientos y reuniones.
- **Gestión de usuarios y roles:** Se revisaron los permisos de administradores y vecinos, incluyendo restricciones para evitar cambios de rol indebidos y la desactivación del último administrador.
- **Gestión económica:** Se completaron los flujos de gastos, liquidaciones y pagos. Se verificó el cálculo de importes, el cierre de liquidaciones y la conservación de los saldos históricos.
- **Liquidaciones:** Se incorporó en la interfaz la visualización del total estimado mientras la liquidación permanece abierta y del importe definitivo una vez cerrada. El cierre continúa siendo una acción manual del administrador.
- **Mantenimientos:** Se revisaron las validaciones de fechas y la separación entre el seguimiento operativo de un trabajo y su registro económico como gasto.
- **Reuniones:** Se completó la gestión de convocatorias, estados y resúmenes. Las reuniones finalizadas o canceladas no permiten continuar modificando su información desde la interfaz.
- **Validaciones y mensajes:** Se mejoró el tratamiento de errores devueltos por el backend para que el usuario pueda comprender los motivos por los que una operación no se realiza.
- **Pruebas:** Se ejecutó la suite automatizada del backend mediante `python manage.py test`. Las 69 pruebas finalizaron correctamente, sin errores ni fallos.

---

## 🛠️ Stack tecnológico

### Backend
- **Python 3.13** — lenguaje principal utilizado durante el desarrollo.
- **Django 5.x** — framework para la lógica del servidor, ORM, autenticación y panel de administración.
- **Django REST Framework** — API REST para la comunicación entre frontend y backend.
- **SimpleJWT** — autenticación mediante tokens JWT.
- **python-decouple** — lectura de variables de entorno y configuración sensible.

### Frontend
- **React 19** — interfaz de usuario de tipo SPA.
- **Vite 8** — servidor de desarrollo y herramienta de construcción del frontend.
- **Node.js y npm** — entorno de ejecución y gestor de paquetes.
- **CSS tradicional** — estilos propios, sin frameworks de estilos.

### Base de datos
- **PostgreSQL 16** — sistema de gestión de base de datos relacional utilizado en el entorno local.

### Pruebas
- **Django Test Framework** — ejecución de las pruebas automatizadas del backend mediante `python manage.py test`.

### Versionado y despliegue
- **Git + GitHub** — repositorio y control de versiones.
- **Render** — despliegue del backend.
- **Vercel** — publicación del frontend.
- **Supabase** — alojamiento de la base de datos PostgreSQL de producción.

> **Criterio de selección:** se priorizó un stack conocido, maduro y de bajo costo de configuración. Django proporciona ORM, autenticación y panel de administración, lo que permite concentrar el desarrollo en las reglas de negocio del dominio.

---

## Documentación del Proyecto

* 📄 **[Requerimientos funcionales y no funcionales](docs/requerimientos_funcionales.md)**
* 📐 **[Diagrama ER y modelo relacional](docs/diagrama_er.md)**
* 🗄️ **[Script SQL de referencia](database/schema.sql)**
* 📝 **[Registro de cambios y decisiones de diseño](docs/decisiones_de_diseno.md)**
* 📝 **[Diseño de API REST](docs/api.md)**
* 📄 **[Reglas de negocio detalladas](docs/reglas_de_negocio.md)**
* 📄 **[Registro de desarrollo](docs/registro_de_desarrollo.md)**

---

## 📁 Estructura del Repositorio

El proyecto mantiene una organización modular que separa la documentación técnica, los recursos de base de datos, el backend con Django y la interfaz de usuario con React:

```text
TrabajoFinalIntegrador-AppConsorcio/
├── assets/                            # Recursos estáticos
├── backend/                           # Proyecto Backend Django
│   ├── config/                        # Configuración global de Django
│   ├── consorcios/                    # Gestión de consorcios y unidades
│   ├── economia/                      # Gastos, liquidaciones y pagos
│   ├── mantenimientos/                # Seguimiento de trabajos y reparaciones
│   ├── reunions/                      # Reuniones y resúmenes/actas
│   ├── usuarios/                      # Autenticación, perfiles y roles
│   ├── .env.example                   # Plantilla de variables de entorno
│   └── manage.py                      # Script ejecutable de Django
├── database/
│   └── schema.sql                     # Script SQL de referencia del diseño
├── docs/                              # Documentación técnica y académica
│   ├── requerimientos_funcionales.md
│   ├── reglas_de_negocio.md
│   ├── api.md
│   ├── decisiones_de_diseno.md
│   ├── registro_de_desarrollo.md
│   ├── diagrama_er.md
│   └── historial/
├── frontend/                          # Aplicación React + Vite
│   ├── src/
│   ├── package.json
│   └── package-lock.json
├── .gitignore
├── README.md
└── requirements.txt                   # Dependencias Python del backend
```

> **Nota sobre la infraestructura:** el entorno de desarrollo se ejecuta de forma nativa con un entorno virtual de Python, PostgreSQL local y Vite. La aplicación se encuentra publicada en Vercel y Render, con PostgreSQL alojado en Supabase.

---

## 🗄️ Diseño de la base de datos

Para evitar inconsistencias y mantener una referencia documental del diseño, el modelo de datos se encuentra explicado en:

👉 **[Ver Diagrama ER y especificación de la base de datos](docs/diagrama_er.md)**

El archivo `database/schema.sql` se conserva como referencia del diseño relacional. **No es necesario ejecutarlo para crear o actualizar la base de datos del proyecto.**

La creación y actualización efectiva de las tablas se realiza mediante las migraciones de Django, que se generan a partir de los modelos y se aplican con:

```bash
python manage.py makemigrations
python manage.py migrate
```

En una instalación normal del proyecto, las migraciones existentes se aplican con `python manage.py migrate`. El comando `makemigrations` se utiliza cuando se modifican los modelos y es necesario generar nuevas migraciones.

### Resumen de Entidades Principales

* **Usuario (`usuarios_usuario`):** cuentas de usuarios del sistema con roles definidos (`administrador`, `vecino`).
* **Consorcio (`consorcios_consorcio`):** datos del consorcio o edificio, vinculado a su administrador responsable.
* **Unidad (`consorcios_unidad`):** departamentos o unidades funcionales, vinculadas a un consorcio y a su propietario, con porcentaje fiscal.
* **Gasto (`economia_gasto`):** gastos registrados por el consorcio, clasificados por tipo.
* **Liquidación (`economia_liquidacion`):** períodos de liquidación de expensas con estado abierta o cerrada. El total se calcula durante el período abierto y queda definido al cerrar la liquidación.
* **Pago (`economia_pago`):** registro de pagos efectuados por los vecinos, con su estado de aprobación.
* **Mantenimiento:** trabajos, reclamos o tareas de mantenimiento con fechas, estados y observaciones.
* **Reunión:** asambleas o reuniones de consorcio con temario, lugar o enlace, estado y resumen.

---

## 📋 Reglas de Negocio Principales

- **Consorcio y Unidades:** un administrador gestiona uno o más consorcios. Cada consorcio agrupa sus unidades funcionales, que se vinculan a sus propietarios.
  - **Invariante Fiscal (100%):** la suma de los porcentajes fiscales de todas las unidades de un consorcio debe ser exactamente 100%. El backend valida este requisito para permitir el cierre de liquidaciones.
  - **Unicidad Territorial:** no se permite duplicar la combinación de consorcio, piso y departamento.
  - **Multi-unidad:** un vecino puede tener varias unidades, incluso en diferentes consorcios.

- **Gestión Económica y Liquidaciones:**
  - **Restricción de Liquidación Única:** no se permite crear más de una liquidación para el mismo consorcio y período (mes/año).
  - **Cierre e Inmutabilidad:** una vez cerrada, la liquidación conserva su importe definitivo y los gastos asociados no pueden modificarse como si el período siguiera abierto.

- **Pagos y Saldos:**
  - **Flujo de Aprobación:** los pagos registrados quedan pendientes y requieren la revisión del administrador para ser confirmados o rechazados.
  - **Pagos Parciales:** se admiten pagos en cuotas y el saldo se calcula considerando los pagos confirmados.

- **Mantenimiento y Reuniones:**
  - **Seguimiento de Mantenimientos:** el vecino puede consultar el avance de los trabajos; la gestión corresponde al administrador.
  - **Convocatoria y Resumen de Reuniones:** el administrador gestiona las reuniones y publica el resumen o acta al finalizarlas. Las reuniones canceladas o finalizadas no continúan en edición desde la interfaz.

---

## 🧩 Módulos del Sistema

| Módulo (app Django) | Responsabilidad | Estado actual |
|---|---|---|
| `usuarios` | Login, registro, perfiles y gestión de roles | Implementado y probado |
| `consorcios` | Alta de consorcios, unidades y porcentajes fiscales | Implementado y probado |
| `economia` | Gastos, liquidaciones, prorrateo y pagos | Implementado y probado |
| `mantenimientos` | Registro y seguimiento de trabajos edilicios | Implementado y probado |
| `reunions` | Convocatorias, estados y resúmenes de reuniones | Implementado y probado |

---

## 🗺️ Roadmap del Proyecto

| Etapa | Contenido | Estado |
|---|---|---|
| **1. Diseño y documentación** | Stack, modelo ER, arquitectura, requerimientos y reglas de negocio | ✅ Completada |
| **2. Backend API** | Endpoints REST, JWT, modelos, servicios y permisos | ✅ Completada |
| **3. Lógica económica** | Gastos, liquidaciones, prorrateo y pagos | ✅ Completada |
| **4. Mantenimientos y reuniones** | Gestión de estados, observaciones y resúmenes | ✅ Completada |
| **5. Frontend React** | Interfaz para administradores y vecinos e integración con la API | ✅ Completada |
| **6. Integración y pruebas** | Verificación funcional y pruebas automatizadas | ✅ Completada: 69 tests aprobados |
| **7. Despliegue y presentación final** | Publicación en Render, verificación online y preparación de entrega | ✅ Completada |

---

### 🚀 Mejoras Futuras (Fuera del MVP)

Las siguientes funcionalidades quedan identificadas como evolución de la plataforma para versiones posteriores:

* **Mantenimientos avanzados:** adjuntos de fotos y módulo de comentarios de seguimiento por obra.
* **Asambleas y Actas:** integración de reuniones virtuales, generación y firma de actas digitalizadas y sistema de votaciones en línea.
* **Gestión Financiera Avanzada:** elaboración de presupuestos, categorización por rubros de gastos, cálculo de prorrateo diferenciado e intereses moratorios automáticos.
* **Notificaciones y Automatización:** envío de avisos automáticos por correo o WhatsApp mediante Celery + Redis.
* **Infraestructura y Servicios:** almacenamiento externo de archivos y comprobantes e integración con pasarelas de pagos reales.

---

## 🧪 Verificación y Pruebas

Se realizaron verificaciones manuales de los distintos módulos desde la interfaz y mediante las herramientas de desarrollo, además de pruebas automatizadas del backend.

### Resultado de la última ejecución de la suite automatizada

```text
Found 69 test(s).
Creating test database for alias 'default'...
System check identified no issues (0 silenced).
.....................................................................
----------------------------------------------------------------------
Ran 69 tests in 45.979s

OK
Destroying test database for alias 'default'...
```

**Resultado:** las 69 pruebas finalizaron correctamente. No se registraron fallos y Django no detectó problemas en la verificación del sistema.

Las pruebas cubren distintos comportamientos del sistema, entre ellos permisos por rol, acceso a consorcios y unidades, validaciones de usuarios, reglas económicas, liquidaciones, pagos, mantenimientos y reuniones.

### Cómo ejecutar las pruebas

Desde la carpeta `backend`, con el entorno virtual activado y las dependencias instaladas:

```bash
python manage.py test
```

Para ejecutar las pruebas de una aplicación específica, por ejemplo:

```bash
python manage.py test economia
```

---

## 🚀 Guía de Instalación y Ejecución Local

### Prerrequisitos

- **Python 3.13** o una versión compatible con las dependencias del proyecto.
- **Node.js** y **npm**.
- **PostgreSQL 16** instalado y funcionando localmente.
- Una base de datos PostgreSQL creada para el proyecto.

### 1. Clonar el repositorio

```bash
git clone https://github.com/LauraDiaco365/TrabajoFinalIntegrador-AppConsorcio.git
cd TrabajoFinalIntegrador-AppConsorcio
```

### 2. Configurar e iniciar el Backend

Desde la carpeta raíz del proyecto:

```bash
cd backend
```

Crear y activar el entorno virtual:

```powershell
python -m venv venv
venv\Scripts\Activate.ps1
```

En Linux o Mac:

```bash
python3 -m venv venv
source venv/bin/activate
```

Instalar las dependencias. El archivo `requirements.txt` se encuentra en la raíz del repositorio:

```bash
pip install -r ..\requirements.txt
```

En Linux o Mac:

```bash
pip install -r ../requirements.txt
```

Crear el archivo `.env` a partir de la plantilla:

```powershell
Copy-Item .env.example .env
```

Completar las variables del archivo `.env` con los datos de la base de datos PostgreSQL local. La plantilla incluye las variables necesarias para la configuración, como `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` y `CORS_ALLOWED_ORIGINS`.

Aplicar las migraciones:

```bash
python manage.py migrate
```

Crear el usuario administrador inicial:

```bash
python manage.py createsuperuser
```

**Importante:** el usuario superusuario de Django y el rol funcional del sistema son conceptos distintos. Si se crea un superusuario desde el comando anterior, se debe verificar que su campo `rol` tenga el valor `administrador` para que pueda acceder a las funciones administrativas de la aplicación.

Para iniciar el servidor:

```bash
python manage.py runserver
```

La API quedará disponible en:

`http://127.0.0.1:8000/`

El panel de administración de Django estará en:

`http://127.0.0.1:8000/admin/`

### 3. Configurar e iniciar el Frontend

Abrir otra terminal y acceder a la carpeta del frontend:

```bash
cd frontend
```

Instalar las dependencias:

```bash
npm install
```

Iniciar el servidor de desarrollo:

```bash
npm run dev
```

La aplicación quedará disponible en:

`http://localhost:5173/`

El frontend utiliza la variable `VITE_API_URL` para determinar la dirección de la API. Si no se define, utiliza la dirección local configurada como alternativa en el código.
---

## Demo en el panel de administración

Después de levantar el servidor (`python manage.py runserver`), ingresar a:

`http://127.0.0.1:8000/admin/`

### Pasos de la demo

1. Iniciar sesión con un superusuario cuyo rol funcional sea administrador.
2. Crear un usuario vecino de prueba.
3. Cargar un consorcio.
4. Agregar dos unidades dentro del consorcio, con porcentajes fiscales que sumen 100%, por ejemplo, 50% y 50%.
5. Registrar un gasto ordinario.
6. Crear la liquidación del período correspondiente.
7. Verificar el importe estimado y luego realizar el cierre manual de la liquidación.
8. Ingresar con el usuario vecino para comprobar la información y las operaciones disponibles según su rol.

### Resultado esperado

- Mientras la liquidación está abierta, se muestra el total estimado de los gastos correspondientes al período.
- Al cerrar la liquidación, se guarda el importe definitivo y se conserva el estado histórico.
- El vecino puede consultar la información que corresponde a sus unidades y registrar sus pagos.
- El administrador puede gestionar los módulos y validar las operaciones que requieren autorización.

---

## 📌 Estado actual

- ✅ **Stack tecnológico:** definido e implementado.
- ✅ **Modelo de datos:** documentado y reflejado en los modelos de Django.
- ✅ **Backend:** API REST, autenticación JWT, permisos y reglas de negocio implementados.
- ✅ **Frontend:** interfaz React integrada con el backend.
- ✅ **Usuarios y roles:** registro, perfiles y restricciones de acceso verificadas.
- ✅ **Economía:** gastos, liquidaciones, prorrateo y pagos implementados.
- ✅ **Mantenimientos y reuniones:** funcionalidades implementadas y verificadas.
- ✅ **Pruebas automatizadas:** 69 pruebas aprobadas.
- ✅  **Despliegue en Render:**  configuración y verificación online.
- ✅  **Presentación final:**  video de demostración preparado y documentación final en proceso de revisión.


## Aplicación publicada – Consorcio360

Consorcio360 cuenta con una versión desplegada en servicios externos, por lo que puede utilizarse sin necesidad de ejecutar el proyecto localmente.

### Enlaces de acceso

- **Aplicación web (Frontend – Vercel):** https://trabajo-final-integrador-app-consor.vercel.app
- **Backend (Render):** https://consorcio360-backend.onrender.com
- **Repositorio del proyecto (GitHub):** https://github.com/LauraDiaco365/TrabajoFinalIntegrador-AppConsorcio
- ** Video de presentacion: **  https://www.youtube.com/watch?v=w_tnj7THGzU

### Servicios utilizados

El despliegue de la aplicación utiliza los siguientes servicios:

| Servicio | Función |
|---|---|
| GitHub | Almacenamiento y control de versiones del código fuente. |
| Vercel | Alojamiento del frontend desarrollado con React. |
| Render | Despliegue y ejecución del backend desarrollado con Django y Django REST Framework. |
| Supabase | Alojamiento de la base de datos PostgreSQL. |

### ¿Cómo utilizar la aplicación publicada?

1. Ingresar al enlace del frontend publicado en Vercel.
2. Esperar a que cargue la página de inicio.
3. Iniciar sesión con las credenciales de un usuario registrado.
4. Según el perfil de acceso, el sistema mostrará las opciones correspondientes:
   - **Administrador:** acceso al panel de administración y a las herramientas de gestión de consorcios, unidades, usuarios, economía, mantenimientos y reuniones.
   - **Vecino / Propietario:** acceso a las consultas y funcionalidades habilitadas para sus unidades y consorcios.

No es necesario iniciar manualmente el backend ni la base de datos para utilizar la versión publicada.


### Usuarios de demostración

Para facilitar la evaluación del sistema, se encuentran disponibles dos cuentas de prueba con distintos perfiles de acceso:

- **Administrador:** permite acceder a las funcionalidades de gestión de Consorcio360.
- **Vecino:** permite consultar la información correspondiente a sus unidades y utilizar las funcionalidades habilitadas para este perfil.

Ambas cuentas se encuentran creadas y verificadas en el entorno de producción. Las credenciales de acceso se proporcionan junto con la entrega del proyecto para facilitar las pruebas de la aplicación.

Se recomienda ingresar con ambos perfiles para comprobar las diferencias de permisos y funcionalidades según el rol.


### Funcionamiento del despliegue

El frontend publicado en Vercel se comunica con el backend desplegado en Render mediante solicitudes a la API.

El backend procesa las operaciones y consulta o actualiza la información almacenada en la base de datos PostgreSQL alojada en Supabase.

La estructura de funcionamiento es la siguiente:

```text
Usuario
   |
   v
Frontend React
   |
   | Vercel
   v
Backend Django REST Framework
   |
   | Render
   v
Base de datos PostgreSQL
   |
   | Supabase
   v
Datos de Consorcio360
```

### Consideraciones sobre los servicios

- Render puede demorar unos instantes en responder si el servicio se encuentra inactivo por un período de tiempo. En ese caso, es necesario esperar a que el backend vuelva a estar disponible y refrescar la pagina
- La disponibilidad de la aplicación depende del funcionamiento de los servicios externos utilizados.
- Las modificaciones realizadas en el código fuente deben subirse al repositorio de GitHub para que puedan incorporarse a los despliegues correspondientes, según la configuración de integración de cada servicio.
- Las variables de entorno y credenciales de conexión se configuran desde los paneles de administración de los servicios. No deben publicarse contraseñas, claves secretas ni datos sensibles dentro del repositorio.

### Estado del despliegue

La etapa de publicación de Consorcio360 se encuentra finalizada. El frontend, el backend y la base de datos están configurados para trabajar de manera integrada en los entornos publicados.


