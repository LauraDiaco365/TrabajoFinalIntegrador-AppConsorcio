
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  obtenerPagos,
  obtenerLiquidaciones,
  obtenerUnidades,
  obtenerConsorcios,
  obtenerUsuarios,
  confirmarPago,
  rechazarPago,
} from '../services/api'
import './AdminPaymentSection.css'

function normalizarLista(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function mostrarImporte(valor) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(Number(valor) || 0)
}

function mostrarFecha(fecha) {
  if (!fecha) return 'Sin fecha'
  const valor = new Date(fecha)
  if (Number.isNaN(valor.getTime())) return fecha

  return valor.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function obtenerId(valor) {
  if (valor && typeof valor === 'object') return valor.id
  return valor
}

function obtenerNombreUsuario(usuario) {
  if (!usuario) return 'Sin propietario'

  const nombreCompleto = [
    usuario.first_name,
    usuario.last_name,
  ].filter(Boolean).join(' ').trim()

  return nombreCompleto || usuario.username || usuario.email || 'Sin propietario'
}

function obtenerNombreConsorcio(consorcio, mapaConsorcios) {
  const id = obtenerId(consorcio)
  const encontrado = mapaConsorcios.get(Number(id))

  return encontrado?.nombre || encontrado?.name ||
    consorcio?.nombre || `Consorcio ${id ?? '—'}`
}

function obtenerNombreUnidad(unidad, mapaUnidades) {
  const id = obtenerId(unidad)
  const encontrada = mapaUnidades.get(Number(id))

  if (!encontrada) return `Unidad ${id ?? '—'}`

  return `Piso ${encontrada.piso} · Departamento ${encontrada.departamento}`
}

function obtenerPeriodo(liquidacion) {
  if (!liquidacion) return 'Sin liquidación'

  if (liquidacion.mes && liquidacion.anio) {
    const fecha = new Date(
      Number(liquidacion.anio),
      Number(liquidacion.mes) - 1,
      1
    )

    return fecha.toLocaleDateString('es-AR', {
      month: 'long',
      year: 'numeric',
    })
  }

  return liquidacion.periodo || '—'
}

function clavePeriodo(periodo) {
  const partes = String(periodo).split('/')
  if (partes.length === 2) {
    return Number(partes[1]) * 100 + Number(partes[0])
  }
  return 0
}

function obtenerEstadoSaldo(detalle) {
  const pendiente = Number(detalle.saldo_pendiente) || 0
  const credito = Number(detalle.credito_restante) || 0
  const pagado = Number(detalle.monto_pagado) || 0

  if (credito > 0) return { texto: 'A favor', clase: 'a-favor' }
  if (pendiente > 0 && pagado > 0) return { texto: 'Parcial', clase: 'parcial' }
  if (pendiente > 0) return { texto: 'Pendiente', clase: 'pendiente' }

  return { texto: 'Al día', clase: 'al-dia' }
}

function etiquetaEstadoPago(estado) {
  const valor = String(estado || '').toLowerCase()

  if (valor === 'confirmado' || valor === 'confirmed') return 'Confirmado'
  if (valor === 'rechazado' || valor === 'rejected') return 'Rechazado'

  return 'Pendiente'
}

function AdminPaymentSection() {
  const { accessToken } = useAuth()

  const [pagos, setPagos] = useState([])
  const [liquidaciones, setLiquidaciones] = useState([])
  const [unidades, setUnidades] = useState([])
  const [consorcios, setConsorcios] = useState([])
  const [usuarios, setUsuarios] = useState([])

  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(null)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const [filtroPago, setFiltroPago] = useState('todos')
  const [filtroConsorcio, setFiltroConsorcio] = useState('todos')
  const [filtroPeriodo, setFiltroPeriodo] = useState('todos')

  const cargarDatos = useCallback(async () => {
    if (!accessToken) {
      setError('No se encontró una sesión activa.')
      setCargando(false)
      return
    }

    setCargando(true)
    setError('')

    try {
      const [
        respuestaPagos,
        respuestaLiquidaciones,
        respuestaUnidades,
        respuestaConsorcios,
        respuestaUsuarios,
      ] = await Promise.all([
        obtenerPagos(accessToken),
        obtenerLiquidaciones(accessToken),
        obtenerUnidades(accessToken),
        obtenerConsorcios(accessToken),
        obtenerUsuarios(accessToken),
      ])

      setPagos(normalizarLista(respuestaPagos))
      setLiquidaciones(normalizarLista(respuestaLiquidaciones))
      setUnidades(normalizarLista(respuestaUnidades))
      setConsorcios(normalizarLista(respuestaConsorcios))
      setUsuarios(normalizarLista(respuestaUsuarios))
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los datos económicos.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  const mapaUnidades = useMemo(
    () => new Map(unidades.map((unidad) => [Number(unidad.id), unidad])),
    [unidades]
  )

  const mapaConsorcios = useMemo(
    () => new Map(consorcios.map((item) => [Number(item.id), item])),
    [consorcios]
  )

  const mapaLiquidaciones = useMemo(
    () => new Map(liquidaciones.map((item) => [Number(item.id), item])),
    [liquidaciones]
  )

  const mapaUsuarios = useMemo(
    () => new Map(usuarios.map((item) => [Number(item.id), item])),
    [usuarios]
  )

  const filasSaldos = useMemo(() => {
    return liquidaciones.flatMap((liquidacion) => {
      const detalles = Array.isArray(liquidacion.detalles)
        ? liquidacion.detalles
        : []

      return detalles.map((detalle) => {
        const unidadId = obtenerId(detalle.unidad)
        const unidad = mapaUnidades.get(Number(unidadId))
        const propietario = unidad
          ? mapaUsuarios.get(Number(obtenerId(unidad.propietario)))
          : null

        const estado = obtenerEstadoSaldo(detalle)

        return {
          id: `${liquidacion.id}-${unidadId}`,
          consorcioId: String(obtenerId(liquidacion.consorcio) ?? ''),
          consorcio: obtenerNombreConsorcio(
            liquidacion.consorcio,
            mapaConsorcios
          ),
          periodo: obtenerPeriodo(liquidacion),
          unidad: obtenerNombreUnidad(detalle.unidad, mapaUnidades),
          propietario: obtenerNombreUsuario(propietario),
          total: Number(detalle.total_a_pagar) || 0,
          pagado: Number(detalle.monto_pagado) || 0,
          pendiente: Number(detalle.saldo_pendiente) || 0,
          credito: Number(detalle.credito_restante) || 0,
          estado: estado.texto,
          claseEstado: estado.clase,
        }
      })
    }).sort((a, b) => {
      const comparacion = a.consorcio.localeCompare(b.consorcio)
      if (comparacion !== 0) return comparacion

      return clavePeriodo(b.periodo) - clavePeriodo(a.periodo)
    })
  }, [liquidaciones, mapaUnidades, mapaConsorcios, mapaUsuarios])

  const opcionesConsorcio = useMemo(() => {
    const unicos = new Map()

    filasSaldos.forEach((fila) => {
      if (!unicos.has(fila.consorcioId)) {
        unicos.set(fila.consorcioId, fila.consorcio)
      }
    })

    return Array.from(unicos.entries()).sort((a, b) =>
      a[1].localeCompare(b[1])
    )
  }, [filasSaldos])

  const opcionesPeriodo = useMemo(() => {
    return [...new Set(filasSaldos.map((fila) => fila.periodo))]
      .filter((periodo) => periodo !== '—')
      .sort((a, b) => b.localeCompare(a))
  }, [filasSaldos])

  const filasFiltradas = filasSaldos.filter((fila) => {
    const coincideConsorcio =
      filtroConsorcio === 'todos' || fila.consorcioId === filtroConsorcio

    const coincidePeriodo =
      filtroPeriodo === 'todos' || fila.periodo === filtroPeriodo

    return coincideConsorcio && coincidePeriodo
  })

  const totales = useMemo(() => {
    return filasFiltradas.reduce(
      (acumulado, fila) => ({
        total: acumulado.total + fila.total,
        pagado: acumulado.pagado + fila.pagado,
        pendiente: acumulado.pendiente + fila.pendiente,
        credito: acumulado.credito + fila.credito,
      }),
      { total: 0, pagado: 0, pendiente: 0, credito: 0 }
    )
  }, [filasFiltradas])

  const pagosFiltrados = pagos.filter((pago) => {
    if (filtroPago === 'todos') return true

    const estado = String(pago.estado || '').toLowerCase()

    if (filtroPago === 'pendiente') {
      return estado === 'pendiente' || estado === 'pending'
    }

    if (filtroPago === 'confirmado') {
      return estado === 'confirmado' || estado === 'confirmed'
    }

    return estado === 'rechazado' || estado === 'rejected'
  })

  async function gestionarPago(pago, accion) {
    setProcesando(pago.id)
    setError('')
    setMensaje('')

    try {
      if (accion === 'confirmar') {
        await confirmarPago(accessToken, pago.id)
        setMensaje(`El pago #${pago.id} fue confirmado correctamente.`)
      } else {
        await rechazarPago(accessToken, pago.id)
        setMensaje(`El pago #${pago.id} fue rechazado.`)
      }

      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el estado del pago.')
    } finally {
      setProcesando(null)
    }
  }

  const pendientes = pagos.filter((pago) =>
    ['pendiente', 'pending'].includes(String(pago.estado || '').toLowerCase())
  ).length

  const confirmados = pagos.filter((pago) =>
    ['confirmado', 'confirmed'].includes(String(pago.estado || '').toLowerCase())
  ).length

  return (
    <section className="admin-payments-section">
      <div className="admin-section-heading">
        <div>
          <span className="admin-eyebrow">GESTIÓN ECONÓMICA</span>
          <h1>Administración de pagos</h1>
          <p>Consultá los saldos de las unidades y gestioná los pagos registrados.</p>
        </div>

        <button
          type="button"
          className="admin-payments-refresh"
          onClick={cargarDatos}
          disabled={cargando}
        >
          Actualizar
        </button>
      </div>

      {error && (
        <div className="admin-payments-feedback error" role="alert">
          {error}
        </div>
      )}

      {mensaje && (
        <div className="admin-payments-feedback success" role="status">
          {mensaje}
        </div>
      )}

      {cargando ? (
        <div className="admin-payments-empty">
          Cargando información económica...
        </div>
      ) : (
        <>
          <h2 className="admin-payments-subtitle">
            Estado de saldos por unidad
          </h2>
          <p className="admin-payments-description">
            Los importes pagados contemplan únicamente los pagos confirmados.
          </p>

          <div className="admin-payments-filters">
            <div>
              <label htmlFor="filtro-consorcio-saldos">Consorcio</label>
              <select
                id="filtro-consorcio-saldos"
                value={filtroConsorcio}
                onChange={(event) => setFiltroConsorcio(event.target.value)}
              >
                <option value="todos">Todos los consorcios</option>
                {opcionesConsorcio.map(([id, nombre]) => (
                  <option key={id} value={id}>{nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filtro-periodo-saldos">Período</label>
              <select
                id="filtro-periodo-saldos"
                value={filtroPeriodo}
                onChange={(event) => setFiltroPeriodo(event.target.value)}
              >
                <option value="todos">Todos los períodos</option>
                {opcionesPeriodo.map((periodo) => (
                  <option key={periodo} value={periodo}>{periodo}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="admin-payments-total-summary">
            <article>
              <span>Total liquidado</span>
              <strong>{mostrarImporte(totales.total)}</strong>
            </article>
            <article>
              <span>Total recaudado</span>
              <strong className="total-recaudado">{mostrarImporte(totales.pagado)}</strong>
            </article>
            <article>
              <span>Saldo pendiente</span>
              <strong className="total-pendiente">{mostrarImporte(totales.pendiente)}</strong>
            </article>
            <article>
              <span>Crédito a trasladar</span>
              <strong className="total-favor">{mostrarImporte(totales.credito)}</strong>
            </article>
          </div>

          {filasFiltradas.length === 0 ? (
            <div className="admin-payments-empty">
              <strong>No hay saldos para mostrar</strong>
              <p>No se encontraron liquidaciones para los filtros seleccionados.</p>
            </div>
          ) : (
            <div className="admin-payments-table-wrapper">
              <table className="admin-payments-balance-table">
                <thead>
                  <tr>
                    <th>Consorcio</th>
                    <th>Período</th>
                    <th>Unidad</th>
                    <th>Propietario</th>
                    <th>Total a pagar</th>
                    <th>Pagado</th>
                    <th>Saldo pendiente</th>
                    <th>Crédito a trasladar</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filasFiltradas.map((fila) => (
                    <tr key={fila.id}>
                      <td>{fila.consorcio}</td>
                      <td>{fila.periodo}</td>
                      <td>{fila.unidad}</td>
                      <td>{fila.propietario}</td>
                      <td>{mostrarImporte(fila.total)}</td>
                      <td>{mostrarImporte(fila.pagado)}</td>
                      <td>{mostrarImporte(fila.pendiente)}</td>
                      <td>{mostrarImporte(fila.credito)}</td>
                      <td>
                        <span className={`admin-balance-status ${fila.claseEstado}`}>
                          {fila.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2 className="admin-payments-subtitle admin-payments-individual-title">
            Pagos registrados
          </h2>

          <div className="admin-payments-summary">
            <div>
              <span>Total de pagos</span>
              <strong>{pagos.length}</strong>
            </div>
            <div>
              <span>Pendientes de revisión</span>
              <strong>{pendientes}</strong>
            </div>
            <div>
              <span>Confirmados</span>
              <strong>{confirmados}</strong>
            </div>
          </div>

          <div className="admin-payments-toolbar">
            <label htmlFor="filtro-pagos">Mostrar:</label>
            <select
              id="filtro-pagos"
              value={filtroPago}
              onChange={(event) => setFiltroPago(event.target.value)}
            >
              <option value="todos">Todos los pagos</option>
              <option value="pendiente">Pendientes</option>
              <option value="confirmado">Confirmados</option>
              <option value="rechazado">Rechazados</option>
            </select>
          </div>

          {pagosFiltrados.length === 0 ? (
            <div className="admin-payments-empty">
              <strong>No hay pagos para mostrar</strong>
              <p>No hay pagos que coincidan con el filtro seleccionado.</p>
            </div>
          ) : (
            <div className="admin-payments-list">
              {pagosFiltrados.map((pago) => {
                const pendiente = ['pendiente', 'pending'].includes(
                  String(pago.estado || '').toLowerCase()
                )

                const liquidacionId = obtenerId(pago.liquidacion)
                const liquidacion = mapaLiquidaciones.get(Number(liquidacionId))
                const unidad = mapaUnidades.get(Number(obtenerId(pago.unidad)))
                const consorcio = unidad
                  ? mapaConsorcios.get(Number(obtenerId(unidad.consorcio)))
                  : null
                const usuario = mapaUsuarios.get(
                  Number(obtenerId(pago.registrado_por))
                )

                return (
                  <article className="admin-payment-card" key={pago.id}>
                    <div className="admin-payment-card-header">
                      <div>
                        <span className="admin-payment-number">Pago #{pago.id}</span>
                        <strong>{mostrarImporte(pago.monto)}</strong>
                      </div>
                      <span className={`admin-payment-status ${etiquetaEstadoPago(pago.estado).toLowerCase()}`}>
                        {etiquetaEstadoPago(pago.estado)}
                      </span>
                    </div>

                    <div className="admin-payment-details">
                      <div>
                        <span>Consorcio</span>
                        <strong>
                          {consorcio?.nombre || '—'}
                        </strong>
                      </div>
                      <div>
                        <span>Unidad</span>
                        <strong>{obtenerNombreUnidad(pago.unidad, mapaUnidades)}</strong>
                      </div>
                      <div>
                        <span>Propietario</span>
                        <strong>
                          {obtenerNombreUsuario(
                            unidad
                              ? mapaUsuarios.get(Number(obtenerId(unidad.propietario)))
                              : null
                          )}
                        </strong>
                      </div>
                      <div>
                        <span>Liquidación</span>
                        <strong>{obtenerPeriodo(liquidacion)}</strong>
                      </div>
                      <div>
                        <span>Fecha de registro</span>
                        <strong>{mostrarFecha(pago.fecha)}</strong>
                      </div>
                      <div>
                        <span>Registrado por</span>
                        <strong>{obtenerNombreUsuario(usuario)}</strong>
                      </div>
                    </div>

                    {pago.comprobante && (
                      <a
                        className="admin-payment-receipt"
                        href={pago.comprobante}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Ver comprobante
                      </a>
                    )}

                    {pendiente && (
                      <div className="admin-payment-actions">
                        <button
                          type="button"
                          className="admin-payment-confirm"
                          disabled={procesando === pago.id}
                          onClick={() => gestionarPago(pago, 'confirmar')}
                        >
                          {procesando === pago.id ? 'Procesando...' : 'Confirmar pago'}
                        </button>
                        <button
                          type="button"
                          className="admin-payment-reject"
                          disabled={procesando === pago.id}
                          onClick={() => gestionarPago(pago, 'rechazar')}
                        >
                          Rechazar
                        </button>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default AdminPaymentSection

