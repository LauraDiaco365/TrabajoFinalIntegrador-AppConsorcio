import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  obtenerPagos,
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

function obtenerIdentificador(valor) {
  if (valor && typeof valor === 'object') {
    return valor.id ?? valor.departamento ?? '—'
  }
  return valor ?? '—'
}

function AdminPaymentSection() {
  const { accessToken } = useAuth()
  const [pagos, setPagos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(null)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [filtro, setFiltro] = useState('todos')

  const cargarPagos = useCallback(async () => {
    if (!accessToken) {
      setError('No se encontró una sesión activa.')
      setCargando(false)
      return
    }

    setCargando(true)
    setError('')

    try {
      const respuesta = await obtenerPagos(accessToken)
      setPagos(normalizarLista(respuesta))
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los pagos.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarPagos()
  }, [cargarPagos])

  async function gestionarPago(pago, accion) {
    const id = pago.id
    setProcesando(id)
    setError('')
    setMensaje('')

    try {
      if (accion === 'confirmar') {
        await confirmarPago(accessToken, id)
        setMensaje(`El pago #${id} fue confirmado correctamente.`)
      } else {
        await rechazarPago(accessToken, id)
        setMensaje(`El pago #${id} fue rechazado.`)
      }

      await cargarPagos()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el estado del pago.')
    } finally {
      setProcesando(null)
    }
  }

  const pagosFiltrados = pagos.filter((pago) => {
    if (filtro === 'todos') return true
    const estado = String(pago.estado || '').toLowerCase()
    if (filtro === 'pendiente') {
      return estado === 'pendiente' || estado === 'pending'
    }
    if (filtro === 'confirmado') {
      return estado === 'confirmado' || estado === 'confirmed'
    }
    return estado === 'rechazado' || estado === 'rejected'
  })

  function etiquetaEstado(estado) {
    const valor = String(estado || '').toLowerCase()
    if (valor === 'confirmado' || valor === 'confirmed') return 'Confirmado'
    if (valor === 'rechazado' || valor === 'rejected') return 'Rechazado'
    return 'Pendiente'
  }

  return (
    <section className="admin-payments-section">
      <div className="admin-section-heading">
        <div>
          <span className="admin-eyebrow">GESTIÓN ECONÓMICA</span>
          <h1>Administración de pagos</h1>
          <p>Revisá los pagos registrados por los vecinos y gestioná su estado.</p>
        </div>

        <button
          type="button"
          className="admin-payments-refresh"
          onClick={cargarPagos}
          disabled={cargando}
        >
          Actualizar
        </button>
      </div>

      <div className="admin-payments-summary">
        <div>
          <span>Total de pagos</span>
          <strong>{pagos.length}</strong>
        </div>
        <div>
          <span>Pendientes</span>
          <strong>
            {pagos.filter((p) =>
              ['pendiente', 'pending'].includes(String(p.estado).toLowerCase())
            ).length}
          </strong>
        </div>
        <div>
          <span>Confirmados</span>
          <strong>
            {pagos.filter((p) =>
              ['confirmado', 'confirmed'].includes(String(p.estado).toLowerCase())
            ).length}
          </strong>
        </div>
      </div>

      <div className="admin-payments-toolbar">
        <label htmlFor="filtro-pagos">Mostrar:</label>
        <select
          id="filtro-pagos"
          value={filtro}
          onChange={(event) => setFiltro(event.target.value)}
        >
          <option value="todos">Todos los pagos</option>
          <option value="pendiente">Pendientes</option>
          <option value="confirmado">Confirmados</option>
          <option value="rechazado">Rechazados</option>
        </select>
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
          Cargando pagos...
        </div>
      ) : pagosFiltrados.length === 0 ? (
        <div className="admin-payments-empty">
          <strong>No hay pagos para mostrar</strong>
          <p>
            {filtro === 'todos'
              ? 'Cuando los vecinos registren pagos, aparecerán en esta sección.'
              : 'No hay pagos que coincidan con el filtro seleccionado.'}
          </p>
        </div>
      ) : (
        <div className="admin-payments-list">
          {pagosFiltrados.map((pago) => {
            const pendiente = ['pendiente', 'pending'].includes(
              String(pago.estado || '').toLowerCase()
            )

            return (
              <article className="admin-payment-card" key={pago.id}>
                <div className="admin-payment-card-header">
                  <div>
                    <span className="admin-payment-number">Pago #{pago.id}</span>
                    <strong>{mostrarImporte(pago.monto)}</strong>
                  </div>
                  <span
                    className={`admin-payment-status ${etiquetaEstado(pago.estado).toLowerCase()}`}
                  >
                    {etiquetaEstado(pago.estado)}
                  </span>
                </div>

                <div className="admin-payment-details">
                  <div>
                    <span>Unidad</span>
                    <strong>{obtenerIdentificador(pago.unidad)}</strong>
                  </div>
                  <div>
                    <span>Liquidación</span>
                    <strong>{obtenerIdentificador(pago.liquidacion)}</strong>
                  </div>
                  <div>
                    <span>Fecha de registro</span>
                    <strong>{mostrarFecha(pago.fecha)}</strong>
                  </div>
                  <div>
                    <span>Registrado por</span>
                    <strong>{obtenerIdentificador(pago.registrado_por)}</strong>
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
    </section>
  )
}

export default AdminPaymentSection
