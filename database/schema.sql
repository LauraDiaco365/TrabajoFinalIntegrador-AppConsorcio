
-- ============================================================
-- Consorcio360 - Esquema de base de datos
-- PostgreSQL
-- Estructura basada en los modelos actuales de Django
-- ============================================================

-- 1. USUARIOS
CREATE TABLE usuarios_usuario (
    id BIGSERIAL PRIMARY KEY,
    password VARCHAR(128) NOT NULL,
    last_login TIMESTAMP WITH TIME ZONE,
    is_superuser BOOLEAN NOT NULL DEFAULT FALSE,
    username VARCHAR(150) NOT NULL UNIQUE,
    first_name VARCHAR(150) NOT NULL,
    last_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    is_staff BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    date_joined TIMESTAMP WITH TIME ZONE NOT NULL,
    rol VARCHAR(20) NOT NULL DEFAULT 'vecino',
    telefono VARCHAR(20),

    CONSTRAINT ck_usuario_rol_valido
        CHECK (rol IN ('administrador', 'vecino')),

    CONSTRAINT ck_usuario_nombre_obligatorio
        CHECK (first_name <> ''),

    CONSTRAINT ck_usuario_apellido_obligatorio
        CHECK (last_name <> '')
);

-- 2. CONSORCIOS
CREATE TABLE consorcios_consorcio (
    id BIGSERIAL PRIMARY KEY,
    administrador_id BIGINT
        REFERENCES usuarios_usuario(id) ON DELETE SET NULL,
    nombre VARCHAR(100) NOT NULL,
    direccion VARCHAR(200) NOT NULL,
    cuit VARCHAR(13) NOT NULL UNIQUE
);

-- 3. UNIDADES
CREATE TABLE consorcios_unidad (
    id BIGSERIAL PRIMARY KEY,
    consorcio_id BIGINT NOT NULL
        REFERENCES consorcios_consorcio(id) ON DELETE CASCADE,
    propietario_id BIGINT
        REFERENCES usuarios_usuario(id) ON DELETE SET NULL,
    piso VARCHAR(10) NOT NULL,
    departamento VARCHAR(10) NOT NULL,
    porcentaje_fiscal NUMERIC(5, 2) NOT NULL,

    CONSTRAINT uq_unidad_consorcio_piso_departamento
        UNIQUE (consorcio_id, piso, departamento),

    CONSTRAINT ck_unidad_porcentaje_fiscal
        CHECK (porcentaje_fiscal >= 0 AND porcentaje_fiscal <= 100)
);

-- 4. LIQUIDACIONES
CREATE TABLE economia_liquidacion (
    id BIGSERIAL PRIMARY KEY,
    consorcio_id BIGINT NOT NULL
        REFERENCES consorcios_consorcio(id) ON DELETE CASCADE,
    mes SMALLINT NOT NULL,
    anio INTEGER NOT NULL,
    monto_total NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    estado VARCHAR(10) NOT NULL DEFAULT 'abierta',
    fecha_generacion TIMESTAMP WITH TIME ZONE NOT NULL,

    CONSTRAINT ck_liquidacion_mes
        CHECK (mes BETWEEN 1 AND 12),

    CONSTRAINT ck_liquidacion_estado
        CHECK (estado IN ('abierta', 'cerrada')),

    CONSTRAINT uq_consorcio_periodo
        UNIQUE (consorcio_id, anio, mes)
);

-- 5. GASTOS
CREATE TABLE economia_gasto (
    id BIGSERIAL PRIMARY KEY,
    consorcio_id BIGINT NOT NULL
        REFERENCES consorcios_consorcio(id) ON DELETE CASCADE,
    liquidacion_id BIGINT
        REFERENCES economia_liquidacion(id) ON DELETE SET NULL,
    descripcion VARCHAR(200) NOT NULL,
    monto NUMERIC(12, 2) NOT NULL,
    fecha DATE NOT NULL,
    tipo VARCHAR(15) NOT NULL DEFAULT 'ordinario',
    comprobante VARCHAR(100),

    CONSTRAINT ck_gasto_tipo
        CHECK (tipo IN ('ordinario', 'extraordinario'))
);

-- 6. DETALLES DE LIQUIDACIÓN
CREATE TABLE economia_detalleliquidacion (
    id BIGSERIAL PRIMARY KEY,
    liquidacion_id BIGINT NOT NULL
        REFERENCES economia_liquidacion(id) ON DELETE CASCADE,
    unidad_id BIGINT NOT NULL
        REFERENCES consorcios_unidad(id) ON DELETE CASCADE,
    saldo_anterior NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    saldo_a_favor NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    cargo_periodo NUMERIC(12, 2) NOT NULL,

    CONSTRAINT uq_detalle_liquidacion_unidad
        UNIQUE (liquidacion_id, unidad_id),

    CONSTRAINT ck_detalle_saldos_no_negativos
        CHECK (
            saldo_anterior >= 0
            AND saldo_a_favor >= 0
            AND cargo_periodo >= 0
        )
);

-- 7. PAGOS
CREATE TABLE economia_pago (
    id BIGSERIAL PRIMARY KEY,
    liquidacion_id BIGINT NOT NULL
        REFERENCES economia_liquidacion(id) ON DELETE CASCADE,
    unidad_id BIGINT NOT NULL
        REFERENCES consorcios_unidad(id) ON DELETE CASCADE,
    registrado_por_id BIGINT
        REFERENCES usuarios_usuario(id) ON DELETE SET NULL,
    monto NUMERIC(12, 2) NOT NULL,
    fecha DATE NOT NULL,
    comprobante VARCHAR(100),
    estado VARCHAR(10) NOT NULL DEFAULT 'pendiente',

    CONSTRAINT ck_pago_estado
        CHECK (estado IN ('pendiente', 'confirmado', 'rechazado'))
);

-- 8. MANTENIMIENTOS
CREATE TABLE mantenimientos_mantenimiento (
    id BIGSERIAL PRIMARY KEY,
    consorcio_id BIGINT NOT NULL
        REFERENCES consorcios_consorcio(id) ON DELETE CASCADE,
    titulo VARCHAR(200) NOT NULL,
    descripcion TEXT NOT NULL,
    monto NUMERIC(12, 2),
    fecha_solicitud DATE NOT NULL,
    fecha_inicio DATE,
    fecha_fin DATE,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    observaciones TEXT,

    CONSTRAINT ck_mantenimiento_estado
        CHECK (estado IN ('pendiente', 'en_proceso', 'finalizado'))
);

-- 9. REUNIONES
CREATE TABLE reunions_reunion (
    id BIGSERIAL PRIMARY KEY,
    consorcio_id BIGINT NOT NULL
        REFERENCES consorcios_consorcio(id) ON DELETE CASCADE,
    titulo VARCHAR(200) NOT NULL,
    temario TEXT NOT NULL,
    fecha_hora TIMESTAMP WITH TIME ZONE NOT NULL,
    lugar_o_enlace VARCHAR(255),
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    resumen TEXT NOT NULL,

    CONSTRAINT ck_reunion_estado
        CHECK (estado IN ('pendiente', 'finalizada', 'cancelada'))
);
