# 🗄️ Esquema de Base de Datos - Diagrama ER

Este documento contiene la representación visual y formal del Modelo Entidad-Relación (ER) para las 5 apps del sistema (`usuarios`, `consorcios`, `economia`, `mantenimientos`, `reunions`).

```mermaid
erDiagram
    USUARIO {
        bigint id PK
        string username UK
        string email UK
        string first_name
        string last_name
        string rol
        boolean is_active
    }

    CONSORCIO {
        bigint id PK
        string nombre
        string direccion
        string cuit
        bigint administrador_id FK
    }

    UNIDAD {
        bigint id PK
        bigint consorcio_id FK
        bigint propietario_id FK
        string piso
        string departamento
        decimal porcentaje_fiscal
    }

    GASTO {
        bigint id PK
        bigint consorcio_id FK
        bigint liquidacion_id FK
        string descripcion
        decimal monto
        date fecha
        string tipo
        string comprobante
    }

    LIQUIDACION {
        bigint id PK
        bigint consorcio_id FK
        int mes
        int anio
        decimal monto_total
        string estado
        datetime fecha_generacion
    }

    DETALLE_LIQUIDACION {
        bigint id PK
        bigint liquidacion_id FK
        bigint unidad_id FK
        decimal saldo_anterior
        decimal saldo_a_favor
        decimal cargo_periodo
    }

    PAGO {
        bigint id PK
        bigint unidad_id FK
        bigint liquidacion_id FK
        bigint registrado_por_id FK
        decimal monto
        date fecha
        string comprobante
        string estado "pendiente, confirmado, rechazado"
    }

    MANTENIMIENTO {
        bigint id PK
        bigint consorcio_id FK
        string titulo
        string descripcion
        decimal monto
        date fecha_solicitud
        date fecha_inicio
        date fecha_fin
        string estado
        text observaciones
    }

    REUNION {
        bigint id PK
        bigint consorcio_id FK
        string titulo
        text temario
        datetime fecha_hora
        string estado
        text resumen
        string lugar_o_enlace
    }

    USUARIO o|--o{ CONSORCIO : administra
    USUARIO o|--o{ UNIDAD : es_propietario
    USUARIO o|--o{ PAGO : registra

    CONSORCIO ||--o{ UNIDAD : contiene
    CONSORCIO ||--o{ GASTO : registra
    CONSORCIO ||--o{ LIQUIDACION : genera
    CONSORCIO ||--o{ MANTENIMIENTO : tiene
    CONSORCIO ||--o{ REUNION : organiza

    LIQUIDACION o|--o{ GASTO : incluye
    LIQUIDACION ||--o{ DETALLE_LIQUIDACION : contiene
    UNIDAD ||--o{ DETALLE_LIQUIDACION : recibe
    LIQUIDACION ||--o{ PAGO : recibe
    UNIDAD ||--o{ PAGO : corresponde
```

## Aclaración

La entidad `DETALLE_LIQUIDACION` representa el importe calculado para cada unidad dentro de una liquidación. Permite conservar el detalle de los cargos del período, los saldos anteriores y los saldos a favor.

El diagrama muestra las principales entidades y relaciones del sistema. No representa todas las validaciones ni todos los campos auxiliares de los modelos.