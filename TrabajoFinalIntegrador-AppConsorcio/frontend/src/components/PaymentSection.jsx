import { useCallback, useEffect, useMemo, useState } from 'react'
import { obtenerPagos, obtenerLiquidaciones, registrarPago } from '../services/api'
import { useAuth } from '../context/AuthContext'
import './PaymentSection.css'

function obtenerLista(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function obtenerIdUnidad(detalle) {
  return typeof detalle.unidad === 'object'
    ? detalle.unidad?.id
    : detalle.unidad
}

function PaymentSection() {
  const { accessToken } = useAuth()

  const [pagos, setPagos] = useState([])
  const [liquidaciones, setLiquidaciones] = useState([])
  const [liquidacionSeleccionada, setLiquidacionSeleccionada] = useState('')
  const [unidadSeleccionada, setUnidadSeleccionada] = useState('')
  const [monto, setMonto] = useState('')
  const [comprobante, setComprobante] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const cargarDatos = useCallback(async () => {
    if (!accessToken) return

    setCargando(true)
    setError('')

    try {
      const [pagosData, liquidacionesData] = await Promise.all([
        obtenerPagos(accessToken),
        obtenerLiquidaciones(accessToken),
      ])

      setPagos(obtenerLista(pagosData))
      setLiquidaciones(obtenerLista(liquidacionesData))
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los pagos.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  const opcionesLiquidacion = useMemo(() => {
    return liquidaciones.flatMap((liquidacion) => {
      const estado = String(liquidacion.estado || '').toLowerCase()

      if (estado !== 'cerrada' && estado !== 'cerrado') return []

      return (liquidacion.detalles || []).map((detalle) => ({
        liquidacionId: liquidacion.id,
        unidadId: obtenerIdUnidad(detalle),
        periodo: `${liquidacion.mes}/${liquidacion.anio}`,
        departamento:
          detalle.unidad?.departamento ||
          detalle.unidad?.numero ||
          `Unidad ${obtenerIdUnidad(detalle)}`,
      })).filter((opcion) => opcion.unidadId != null)
    })
  }, [liquidaciones])

  const opcionesUnidades = opcionesLiquidacion.filter(
    (opcion) => String(opcion.liquidacionId) === String(liquidacionSeleccionada),
  )

  async function manejarEnvio(event) {
    event.preventDefault()
    setError('')
    setMensaje('')

    if (!liquidacionSeleccionada || !unidadSeleccionada || !monto) {
      setError('Completá la liquidación, la unidad y el importe.')
      return
    }

    if (Number(monto) <= 0) {
      setError('El importe debe ser mayor que cero.')
      return
    }

    const datos = new FormData()
    datos.append('liquidacion', liquidacionSeleccionada)
    datos.append('unidad', unidadSeleccionada)
    datos.append('monto', monto)

    if (comprobante) {
      datos.append('comprobante', comprobante)
    }

    setEnviando(true)

    try {
      await registrarPago(accessToken, datos)
      setMensaje('El pago fue registrado y quedó pendiente de confirmación.')
      setLiquidacionSeleccionada('')
      setUnidadSeleccionada('')
      setMonto('')
      setComprobante(null)
      event.target.reset()
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo registrar el pago.')
    } finally {
      setEnviando(false)
    }
  }

  function formatoImporte(valor) {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
    }).format(Number(valor || 0))
  }

  function formatoEstado(estado) {
    const nombres = {
      pendiente: 'Pendiente',
      confirmado: 'Confirmado',
      rechazado: 'Rechazado',
    }

    return nombres[String(estado || '').toLowerCase()] || estado
  }

  if (cargando) {
    return <section className="payment-section"><p>Cargando tus pagos...</p></section>
  }

  return (
    <section className="payment-section">
      <div className="payment-heading">
        <div>
          <span className="payment-eyebrow">ECONOMÍA</span>
          <h2>Mis pagos</h2>
          <p>Consultá tus pagos y registrá nuevas transferencias.</p>
        </div>
        <button type="button" className="payment-refresh" onClick={cargarDatos}>
          Actualizar
        </button>
      </div>

      {error && <p className="payment-message payment-error" role="alert">{error}</p>}
      {mensaje && <p className="payment-message payment-success" role="status">{mensaje}</p>}

      <div className="payment-history">
        <h3>Historial de pagos</h3>

        {pagos.length === 0 ? (
          <div className="payment-empty">
            <span aria-hidden="true">▤</span>
            <strong>Todavía no registraste pagos</strong>
            <p>Cuando registres una transferencia, aparecerá en esta sección.</p>
          </div>
        ) : (
          <div className="payment-list">
            {pagos.map((pago) => (
              <article className="payment-item" key={pago.id}>
                <div className="payment-item-main">
                  <strong>{formatoImporte(pago.monto)}</strong>
                  <span>Pago #{pago.id}</span>
                </div>
                <div className="payment-item-info">
                  <span>Fecha: {pago.fecha ? new Date(pago.fecha).toLocaleDateString('es-AR') : '—'}</span>
                  <span>Liquidación: {pago.liquidacion}</span>
                </div>
                <span className={`payment-status payment-status-${String(pago.estado).toLowerCase()}`}>
                  {formatoEstado(pago.estado)}
                </span>
              </article>
            ))}
          </div>
        )}
      </div>

      <div className="payment-form-card">
        <h3>Registrar un pago</h3>
        <p>Ingresá los datos de la transferencia. El administrador deberá confirmarla.</p>

        {opcionesLiquidacion.length === 0 ? (
          <p className="payment-empty-note">
            No hay liquidaciones cerradas disponibles para registrar pagos.
          </p>
        ) : (
          <form onSubmit={manejarEnvio} className="payment-form">
            <label htmlFor="payment-liquidation">Liquidación</label>
            <select
              id="payment-liquidation"
              value={liquidacionSeleccionada}
              onChange={(event) => {
                setLiquidacionSeleccionada(event.target.value)
                setUnidadSeleccionada('')
              }}
              required
            >
              <option value="">Seleccioná una liquidación</option>
              {[...new Map(opcionesLiquidacion.map((opcion) => [
                opcion.liquidacionId,
                opcion,
              ])).values()].map((opcion) => (
                <option key={opcion.liquidacionId} value={opcion.liquidacionId}>
                  Período {opcion.periodo}
                </option>
              ))}
            </select>

            <label htmlFor="payment-unit">Unidad</label>
            <select
              id="payment-unit"
              value={unidadSeleccionada}
              onChange={(event) => setUnidadSeleccionada(event.target.value)}
              required
              disabled={!liquidacionSeleccionada}
            >
              <option value="">Seleccioná una unidad</option>
              {opcionesUnidades.map((opcion) => (
                <option key={opcion.unidadId} value={opcion.unidadId}>
                  {opcion.departamento}
                </option>
              ))}
            </select>

            <label htmlFor="payment-amount">Importe transferido</label>
            <input
              id="payment-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={monto}
              onChange={(event) => setMonto(event.target.value)}
              placeholder="Ej.: 50000"
              required
            />

            <label htmlFor="payment-receipt">Comprobante (opcional)</label>
            <input
              id="payment-receipt"
              type="file"
              accept="image/*,.pdf"
              onChange={(event) => setComprobante(event.target.files?.[0] || null)}
            />

            <button type="submit" disabled={enviando}>
              {enviando ? 'Registrando...' : 'Registrar pago'}
            </button>
          </form>
        )}
      </div>
    </section>
  )
}

export default PaymentSection
