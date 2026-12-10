import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  obtenerMantenimientos,
  obtenerConsorcios,
  crearMantenimiento,
  actualizarMantenimiento,
} from '../services/api'
import './AdminMaintenanceSection.css'

function normalizarLista(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function fechaCorta(fecha) {
  if (!fecha) return 'Sin definir'
  const valor = new Date(fecha)
  if (Number.isNaN(valor.getTime())) return fecha
  return valor.toLocaleDateString('es-AR')
}

function nombreConsorcio(valor) {
  if (valor && typeof valor === 'object') {
    return valor.nombre || valor.nombre_consorcio || `Consorcio #${valor.id}`
  }
  return valor ? `Consorcio #${valor}` : 'Sin consorcio'
}

function mostrarImporte(valor) {
  if (valor === null || valor === undefined || valor === '') return 'No informado'
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(Number(valor) || 0)
}

function MantenimientoAdminCard({ mantenimiento, onGuardar, ocupado }) {
  const [estado, setEstado] = useState(mantenimiento.estado || 'pendiente')
  const [fechaInicio, setFechaInicio] = useState(
    mantenimiento.fecha_inicio?.slice(0, 10) || ''
  )
  const [fechaFin, setFechaFin] = useState(
    mantenimiento.fecha_fin?.slice(0, 10) || ''
  )
  const [monto, setMonto] = useState(mantenimiento.monto ?? '')
  const [observaciones, setObservaciones] = useState(
    mantenimiento.observaciones || ''
  )

  useEffect(() => {
    setEstado(mantenimiento.estado || 'pendiente')
    setFechaInicio(mantenimiento.fecha_inicio?.slice(0, 10) || '')
    setFechaFin(mantenimiento.fecha_fin?.slice(0, 10) || '')
    setMonto(mantenimiento.monto ?? '')
    setObservaciones(mantenimiento.observaciones || '')
  }, [mantenimiento])

  function guardar(event) {
    event.preventDefault()

    onGuardar(mantenimiento.id, {
      estado,
      fecha_inicio: fechaInicio || null,
      fecha_fin: fechaFin || null,
      monto: monto === '' ? null : monto,
      observaciones,
    })
  }

  return (
    <article className="admin-maintenance-card">
      <div className="admin-maintenance-card-heading">
        <div>
          <span className="admin-maintenance-id">
            Mantenimiento #{mantenimiento.id}
          </span>
          <h3>{mantenimiento.titulo}</h3>
        </div>
        <span className={`maintenance-status ${mantenimiento.estado}`}>
          {mantenimiento.estado === 'en_proceso'
            ? 'En proceso'
            : mantenimiento.estado === 'finalizado'
              ? 'Finalizado'
              : 'Pendiente'}
        </span>
      </div>

      <p className="admin-maintenance-description">
        {mantenimiento.descripcion}
      </p>

      <div className="admin-maintenance-info">
        <div>
          <span>Consorcio</span>
          <strong>{nombreConsorcio(mantenimiento.consorcio)}</strong>
        </div>
        <div>
          <span>Fecha de solicitud</span>
          <strong>{fechaCorta(mantenimiento.fecha_solicitud)}</strong>
        </div>
      </div>

      <form className="admin-maintenance-edit" onSubmit={guardar}>
        <div className="admin-maintenance-fields">
          <label>
            Estado
            <select value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="pendiente">Pendiente</option>
              <option value="en_proceso">En proceso</option>
              <option value="finalizado">Finalizado</option>
            </select>
          </label>

          <label>
            Fecha de inicio
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
            />
          </label>

          <label>
            Fecha de finalización
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
            />
          </label>

          <label>
            Monto
            <input
              type="number"
              min="0"
              step="0.01"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              placeholder="Opcional"
            />
          </label>
        </div>

        <label className="admin-maintenance-observations">
          Observaciones
          <textarea
            rows="2"
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Detalles adicionales del trabajo..."
          />
        </label>

        <button type="submit" disabled={ocupado}>
          {ocupado ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </form>
    </article>
  )
}

function AdminMaintenanceSection() {
  const { accessToken } = useAuth()
  const [mantenimientos, setMantenimientos] = useState([])
  const [consorcios, setConsorcios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(null)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [filtro, setFiltro] = useState('todos')

  const [formulario, setFormulario] = useState({
    consorcio: '',
    titulo: '',
    descripcion: '',
    monto: '',
    fecha_inicio: '',
    fecha_fin: '',
    observaciones: '',
  })

  const cargarDatos = useCallback(async () => {
    if (!accessToken) {
      setError('No se encontró una sesión activa.')
      setCargando(false)
      return
    }

    setCargando(true)
    setError('')

    try {
      const [respuestaMantenimientos, respuestaConsorcios] = await Promise.all([
        obtenerMantenimientos(accessToken),
        obtenerConsorcios(accessToken),
      ])

      setMantenimientos(normalizarLista(respuestaMantenimientos))
      setConsorcios(normalizarLista(respuestaConsorcios))
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los datos.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  function cambiarCampo(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  async function registrar(event) {
    event.preventDefault()
    setError('')
    setMensaje('')

    if (!formulario.consorcio) {
      setError('Seleccioná el consorcio al que corresponde el mantenimiento.')
      return
    }

    try {
      setProcesando('nuevo')

      await crearMantenimiento(accessToken, {
        ...formulario,
        consorcio: Number(formulario.consorcio),
        monto: formulario.monto === '' ? null : formulario.monto,
        fecha_inicio: formulario.fecha_inicio || null,
        fecha_fin: formulario.fecha_fin || null,
        estado: 'pendiente',
      })

      setFormulario({
        consorcio: '',
        titulo: '',
        descripcion: '',
        monto: '',
        fecha_inicio: '',
        fecha_fin: '',
        observaciones: '',
      })

      setMensaje('El mantenimiento fue registrado correctamente.')
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo registrar el mantenimiento.')
    } finally {
      setProcesando(null)
    }
  }

  async function guardarCambios(id, datos) {
    setError('')
    setMensaje('')
    setProcesando(id)

    try {
      await actualizarMantenimiento(accessToken, id, datos)
      setMensaje(`El mantenimiento #${id} fue actualizado.`)
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudieron guardar los cambios.')
    } finally {
      setProcesando(null)
    }
  }

  const filtrados = mantenimientos.filter((item) => {
    return filtro === 'todos' || item.estado === filtro
  })

  return (
    <section className="admin-maintenance-section">
      <div className="admin-section-heading">
        <div>
          <span className="admin-eyebrow">GESTIÓN DEL EDIFICIO</span>
          <h1>Mantenimientos</h1>
          <p>Registrá trabajos y supervisá su avance en tus consorcios.</p>
        </div>

        <button
          type="button"
          className="admin-maintenance-refresh"
          onClick={cargarDatos}
          disabled={cargando}
        >
          Actualizar
        </button>
      </div>

      {error && <div className="maintenance-feedback error" role="alert">{error}</div>}
      {mensaje && <div className="maintenance-feedback success" role="status">{mensaje}</div>}

      <div className="admin-maintenance-summary">
        <div>
          <span>Total</span>
          <strong>{mantenimientos.length}</strong>
        </div>
        <div>
          <span>Pendientes</span>
          <strong>{mantenimientos.filter((m) => m.estado === 'pendiente').length}</strong>
        </div>
        <div>
          <span>En proceso</span>
          <strong>{mantenimientos.filter((m) => m.estado === 'en_proceso').length}</strong>
        </div>
        <div>
          <span>Finalizados</span>
          <strong>{mantenimientos.filter((m) => m.estado === 'finalizado').length}</strong>
        </div>
      </div>

      <form className="admin-maintenance-create" onSubmit={registrar}>
        <div className="admin-maintenance-form-heading">
          <div>
            <span className="admin-eyebrow">NUEVO REGISTRO</span>
            <h2>Registrar mantenimiento</h2>
          </div>
        </div>

        <div className="admin-maintenance-fields">
          <label>
            Consorcio
            <select
              required
              value={formulario.consorcio}
              onChange={(e) => cambiarCampo('consorcio', e.target.value)}
            >
              <option value="">Seleccionar consorcio</option>
              {consorcios.map((consorcio) => (
                <option key={consorcio.id} value={consorcio.id}>
                  {nombreConsorcio(consorcio)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Título
            <input
              required
              maxLength="200"
              value={formulario.titulo}
              onChange={(e) => cambiarCampo('titulo', e.target.value)}
              placeholder="Ej.: Reparación del ascensor"
            />
          </label>

          <label>
            Monto estimado
            <input
              type="number"
              min="0"
              step="0.01"
              value={formulario.monto}
              onChange={(e) => cambiarCampo('monto', e.target.value)}
              placeholder="Opcional"
            />
          </label>

          <label>
            Fecha de inicio
            <input
              type="date"
              value={formulario.fecha_inicio}
              onChange={(e) => cambiarCampo('fecha_inicio', e.target.value)}
            />
          </label>

          <label>
            Fecha de finalización
            <input
              type="date"
              value={formulario.fecha_fin}
              onChange={(e) => cambiarCampo('fecha_fin', e.target.value)}
            />
          </label>
        </div>

        <label>
          Descripción
          <textarea
            required
            rows="3"
            value={formulario.descripcion}
            onChange={(e) => cambiarCampo('descripcion', e.target.value)}
            placeholder="Describí el trabajo que se debe realizar..."
          />
        </label>

        <label>
          Observaciones
          <textarea
            rows="2"
            value={formulario.observaciones}
            onChange={(e) => cambiarCampo('observaciones', e.target.value)}
            placeholder="Información adicional (opcional)"
          />
        </label>

        <button
          type="submit"
          disabled={procesando === 'nuevo' || consorcios.length === 0}
        >
          {procesando === 'nuevo' ? 'Registrando...' : 'Registrar mantenimiento'}
        </button>

        {consorcios.length === 0 && !cargando && (
          <p className="maintenance-form-note">
            No hay consorcios disponibles para registrar un mantenimiento.
          </p>
        )}
      </form>

      <div className="admin-maintenance-list-heading">
        <div>
          <span className="admin-eyebrow">SEGUIMIENTO</span>
          <h2>Mantenimientos registrados</h2>
        </div>

        <select
          aria-label="Filtrar mantenimientos por estado"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
        >
          <option value="todos">Todos los estados</option>
          <option value="pendiente">Pendientes</option>
          <option value="en_proceso">En proceso</option>
          <option value="finalizado">Finalizados</option>
        </select>
      </div>

      {cargando ? (
        <div className="maintenance-empty">Cargando mantenimientos...</div>
      ) : filtrados.length === 0 ? (
        <div className="maintenance-empty">
          <strong>No hay mantenimientos para mostrar</strong>
          <p>Los registros que correspondan aparecerán en esta sección.</p>
        </div>
      ) : (
        <div className="admin-maintenance-list">
          {filtrados.map((mantenimiento) => (
            <MantenimientoAdminCard
              key={mantenimiento.id}
              mantenimiento={mantenimiento}
              onGuardar={guardarCambios}
              ocupado={procesando === mantenimiento.id}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export default AdminMaintenanceSection
