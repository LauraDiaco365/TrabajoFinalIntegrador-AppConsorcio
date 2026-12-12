import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  obtenerReuniones,
  obtenerConsorcios,
  crearReunion,
  actualizarReunion,
} from '../services/api'
import './AdminMeetingsSection.css'

function normalizarLista(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function obtenerIdConsorcio(valor) {
  if (valor && typeof valor === 'object') {
    return valor.id ?? valor.pk ?? valor.consorcio_id ?? ''
  }
  return valor ?? ''
}

function idConsorcioReunion(reunion) {
  return obtenerIdConsorcio(
    reunion.consorcio_id ?? reunion.consorcio
  )
}

function fechaLocal(valor) {
  if (!valor) return ''
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return ''
  const ajustar = (n) => String(n).padStart(2, '0')

  return `${fecha.getFullYear()}-${ajustar(fecha.getMonth() + 1)}-${ajustar(fecha.getDate())}T${ajustar(fecha.getHours())}:${ajustar(fecha.getMinutes())}`
}

function mostrarFecha(valor) {
  if (!valor) return 'Sin fecha'

  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return valor

  return fecha.toLocaleString('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}

function nombreConsorcio(valor) {
  if (valor && typeof valor === 'object') {
    return (
      valor.nombre ||
      valor.nombre_consorcio ||
      `Consorcio #${valor.id}`
    )
  }

  return valor ? `Consorcio #${valor}` : 'Sin consorcio'
}

function estadoTexto(estado) {
  if (estado === 'finalizada') return 'Finalizada'
  if (estado === 'cancelada') return 'Cancelada'
  return 'Pendiente'
}

function ReunionCard({ reunion, onGuardar, ocupado }) {
  const [estado, setEstado] = useState(reunion.estado || 'pendiente')
  const [resumen, setResumen] = useState(reunion.resumen || '')
  const [error, setError] = useState('')

  const estaFinalizada = reunion.estado === 'finalizada'
  const estaCancelada = reunion.estado === 'cancelada'
  const permiteEdicion = !estaFinalizada && !estaCancelada

  useEffect(() => {
    setEstado(reunion.estado || 'pendiente')
    setResumen(reunion.resumen || '')
    setError('')
  }, [reunion])

  function guardar(event) {
    event.preventDefault()
    setError('')

    if (estado === 'finalizada' && !resumen.trim()) {
      setError(
        'Para finalizar la reunión es obligatorio ingresar un resumen.'
      )
      return
    }

    onGuardar(reunion.id, { estado, resumen })
  }

  return (
    <article className="admin-meeting-card">
      <div className="admin-meeting-card-heading">
        <div>
          <span className="admin-meeting-id">
            Reunión #{reunion.id}
          </span>
          <h3>{reunion.titulo}</h3>
        </div>

        <span className={`meeting-status ${reunion.estado}`}>
          {estadoTexto(reunion.estado)}
        </span>
      </div>

      <div className="admin-meeting-information">
        <div>
          <span>Consorcio</span>
          <strong>{nombreConsorcio(reunion.consorcio)}</strong>
        </div>

        <div>
          <span>Fecha y hora</span>
          <strong>{mostrarFecha(reunion.fecha_hora)}</strong>
        </div>

        <div>
          <span>Lugar o enlace</span>
          <strong>{reunion.lugar_o_enlace || 'A definir'}</strong>
        </div>
      </div>

      <div className="admin-meeting-topic">
        <strong>Temario</strong>
        <p>{reunion.temario}</p>
      </div>

      {estaFinalizada && (
        <div className="admin-meeting-acta">
          <strong>Acta / Resumen de la reunión</strong>
          <p>{reunion.resumen || 'No se registró un resumen.'}</p>
        </div>
      )}

      {estaCancelada && (
        <div className="admin-meeting-cancelled">
          Esta reunión fue cancelada. Ya no se pueden modificar sus datos.
        </div>
      )}

      {permiteEdicion && (
        <form className="admin-meeting-edit" onSubmit={guardar}>
          <label>
            Estado de la reunión
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
            >
              <option value="pendiente">Pendiente</option>
              <option value="finalizada">Finalizada</option>
              <option value="cancelada">Cancelada</option>
            </select>
          </label>

          <label>
            Resumen de la reunión
            <textarea
              rows="3"
              value={resumen}
              onChange={(e) => setResumen(e.target.value)}
              placeholder="Al finalizar, ingresá un resumen de lo tratado..."
            />
          </label>

          {error && (
            <p className="meeting-inline-error">{error}</p>
          )}

          <button type="submit" disabled={ocupado}>
            {ocupado ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </form>
      )}
    </article>
  )
}

function AdminMeetingsSection() {
  const { accessToken } = useAuth()

  const [reuniones, setReuniones] = useState([])
  const [consorcios, setConsorcios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(null)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const [filtroConsorcio, setFiltroConsorcio] = useState('todos')
  const [filtroEstado, setFiltroEstado] = useState('todos')

  const [formulario, setFormulario] = useState({
    consorcio: '',
    titulo: '',
    temario: '',
    fecha_hora: '',
    lugar_o_enlace: '',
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
      const [datosReuniones, datosConsorcios] = await Promise.all([
        obtenerReuniones(accessToken),
        obtenerConsorcios(accessToken),
      ])

      setReuniones(normalizarLista(datosReuniones))
      setConsorcios(normalizarLista(datosConsorcios))
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las reuniones.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  function cambiarCampo(campo, valor) {
    setFormulario((actual) => ({
      ...actual,
      [campo]: valor,
    }))
  }

  async function registrar(event) {
    event.preventDefault()
    setError('')
    setMensaje('')

    if (!formulario.consorcio) {
      setError('Seleccioná un consorcio.')
      return
    }

    try {
      setProcesando('nueva')

      await crearReunion(accessToken, {
        ...formulario,
        consorcio: Number(formulario.consorcio),
        fecha_hora: new Date(formulario.fecha_hora).toISOString(),
        estado: 'pendiente',
        resumen: '',
      })

      setFormulario({
        consorcio: '',
        titulo: '',
        temario: '',
        fecha_hora: '',
        lugar_o_enlace: '',
      })

      setMensaje('La reunión fue registrada correctamente.')
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo registrar la reunión.')
    } finally {
      setProcesando(null)
    }
  }

  async function guardarCambios(id, datos) {
    setError('')
    setMensaje('')
    setProcesando(id)

    try {
      await actualizarReunion(accessToken, id, datos)
      setMensaje(`La reunión #${id} fue actualizada correctamente.`)
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudieron guardar los cambios.')
    } finally {
      setProcesando(null)
    }
  }

  const reunionesFiltradas = useMemo(() => {
    const resultado = reuniones.filter((reunion) => {
      const idConsorcio = String(idConsorcioReunion(reunion))
      const coincideConsorcio =
        filtroConsorcio === 'todos' ||
        idConsorcio === String(filtroConsorcio)

      const coincideEstado =
        filtroEstado === 'todos' ||
        reunion.estado === filtroEstado

      return coincideConsorcio && coincideEstado
    })

    resultado.sort((a, b) => {
      const ordenEstado = {
        pendiente: 0,
        finalizada: 1,
        cancelada: 2,
      }

      const ordenA = ordenEstado[a.estado] ?? 3
      const ordenB = ordenEstado[b.estado] ?? 3

      if (ordenA !== ordenB) return ordenA - ordenB

      const fechaA = new Date(a.fecha_hora).getTime() || 0
      const fechaB = new Date(b.fecha_hora).getTime() || 0

      if (a.estado === 'pendiente') {
        return fechaA - fechaB
      }

      return fechaB - fechaA
    })

    return resultado
  }, [reuniones, filtroConsorcio, filtroEstado])

  return (
    <section className="admin-meetings-section">
      <div className="admin-section-heading">
        <div>
          <span className="admin-eyebrow">
            ORGANIZACIÓN DEL CONSORCIO
          </span>
          <h1>Reuniones</h1>
          <p>
            Organizá reuniones y mantené informados a los vecinos.
          </p>
        </div>

        <button
          type="button"
          className="admin-meeting-refresh"
          onClick={cargarDatos}
          disabled={cargando}
        >
          Actualizar
        </button>
      </div>

      {error && (
        <div className="meeting-feedback error" role="alert">
          {error}
        </div>
      )}

      {mensaje && (
        <div className="meeting-feedback success" role="status">
          {mensaje}
        </div>
      )}

      <div className="admin-meeting-summary">
        <div>
          <span>Total</span>
          <strong>{reuniones.length}</strong>
        </div>

        <div>
          <span>Pendientes</span>
          <strong>
            {reuniones.filter((r) => r.estado === 'pendiente').length}
          </strong>
        </div>

        <div>
          <span>Finalizadas</span>
          <strong>
            {reuniones.filter((r) => r.estado === 'finalizada').length}
          </strong>
        </div>

        <div>
          <span>Canceladas</span>
          <strong>
            {reuniones.filter((r) => r.estado === 'cancelada').length}
          </strong>
        </div>
      </div>

      <form className="admin-meeting-create" onSubmit={registrar}>
        <div>
          <span className="admin-eyebrow">NUEVA CONVOCATORIA</span>
          <h2>Programar reunión</h2>
        </div>

        <div className="admin-meeting-fields">
          <label>
            Consorcio
            <select
              required
              value={formulario.consorcio}
              onChange={(e) =>
                cambiarCampo('consorcio', e.target.value)
              }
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
              onChange={(e) =>
                cambiarCampo('titulo', e.target.value)
              }
              placeholder="Ej.: Asamblea ordinaria"
            />
          </label>

          <label>
            Fecha y hora
            <input
              required
              type="datetime-local"
              value={formulario.fecha_hora}
              onChange={(e) =>
                cambiarCampo('fecha_hora', e.target.value)
              }
            />
          </label>

          <label>
            Lugar o enlace
            <input
              maxLength="255"
              value={formulario.lugar_o_enlace}
              onChange={(e) =>
                cambiarCampo('lugar_o_enlace', e.target.value)
              }
              placeholder="Ej.: Salón de usos múltiples"
            />
          </label>
        </div>

        <label>
          Temario
          <textarea
            required
            rows="4"
            value={formulario.temario}
            onChange={(e) =>
              cambiarCampo('temario', e.target.value)
            }
            placeholder="Indicá los temas que se tratarán..."
          />
        </label>

        <button
          type="submit"
          disabled={
            procesando === 'nueva' || consorcios.length === 0
          }
        >
          {procesando === 'nueva'
            ? 'Registrando...'
            : 'Crear reunión'}
        </button>

        {consorcios.length === 0 && !cargando && (
          <p className="meeting-form-note">
            No hay consorcios disponibles para programar reuniones.
          </p>
        )}
      </form>

      <div className="admin-meeting-list-heading">
        <div>
          <span className="admin-eyebrow">SEGUIMIENTO</span>
          <h2>Reuniones registradas</h2>
        </div>
      </div>

      <div className="admin-meeting-filter-panel">
        <div className="admin-meeting-filter-title">
          <strong>Filtrar reuniones</strong>
          <span>
            Podés combinar los dos filtros o utilizar uno solo.
          </span>
        </div>

        <div className="admin-meeting-filters">
          <div className="admin-meeting-filter-group">
            <label htmlFor="filtro-consorcio">Consorcio</label>
            <select
              id="filtro-consorcio"
              value={filtroConsorcio}
              onChange={(e) => setFiltroConsorcio(e.target.value)}
            >
              <option value="todos">Todos los consorcios</option>
              {consorcios.map((consorcio) => (
                <option
                  key={consorcio.id}
                  value={String(consorcio.id)}
                >
                  {nombreConsorcio(consorcio)}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-meeting-filter-group">
            <label htmlFor="filtro-estado">
              Estado de la reunión
            </label>
            <select
              id="filtro-estado"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              <option value="todos">Todos los estados</option>
              <option value="pendiente">Pendientes</option>
              <option value="finalizada">Finalizadas</option>
              <option value="cancelada">Canceladas</option>
            </select>
          </div>
        </div>
      </div>

      {cargando ? (
        <div className="meeting-empty">
          Cargando reuniones...
        </div>
      ) : reunionesFiltradas.length === 0 ? (
        <div className="meeting-empty">
          <strong>No hay reuniones para mostrar</strong>
          <p>
            No se encontraron reuniones con los filtros seleccionados.
          </p>
        </div>
      ) : (
        <div className="admin-meeting-list">
          {reunionesFiltradas.map((reunion) => (
            <ReunionCard
              key={reunion.id}
              reunion={reunion}
              onGuardar={guardarCambios}
              ocupado={procesando === reunion.id}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export default AdminMeetingsSection