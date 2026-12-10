import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { obtenerReuniones } from '../services/api'
import './NeighborMeetingsSection.css'

function normalizarLista(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function mostrarFecha(valor) {
  if (!valor) return 'Sin fecha'
  const fecha = new Date(valor)
  if (Number.isNaN(fecha.getTime())) return valor
  return fecha.toLocaleString('es-AR', {
    dateStyle: 'full',
    timeStyle: 'short',
  })
}

function estadoTexto(estado) {
  if (estado === 'finalizada') return 'Finalizada'
  if (estado === 'cancelada') return 'Cancelada'
  return 'Pendiente'
}

function NeighborMeetingsSection() {
  const { accessToken } = useAuth()
  const [reuniones, setReuniones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargarReuniones = useCallback(async () => {
    if (!accessToken) {
      setError('No se encontró una sesión activa.')
      setCargando(false)
      return
    }

    setCargando(true)
    setError('')

    try {
      const respuesta = await obtenerReuniones(accessToken)
      setReuniones(normalizarLista(respuesta))
    } catch (err) {
      setError(err.message || 'No se pudieron cargar las reuniones.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarReuniones()
  }, [cargarReuniones])

  const ordenadas = [...reuniones].sort(
    (a, b) => new Date(a.fecha_hora) - new Date(b.fecha_hora)
  )

  return (
    <section className="neighbor-meetings-section">
      <div className="neighbor-section-heading">
        <div>
          <span className="neighbor-eyebrow">VIDA EN COMUNIDAD</span>
          <h1>Reuniones</h1>
          <p>Consultá las convocatorias y novedades de tu consorcio.</p>
        </div>

        <button
          type="button"
          className="neighbor-meeting-refresh"
          onClick={cargarReuniones}
          disabled={cargando}
        >
          Actualizar
        </button>
      </div>

      {error && (
        <div className="neighbor-meeting-feedback" role="alert">
          {error}
        </div>
      )}

      {cargando ? (
        <div className="neighbor-meeting-empty">Cargando reuniones...</div>
      ) : ordenadas.length === 0 ? (
        <div className="neighbor-meeting-empty">
          <strong>No hay reuniones registradas</strong>
          <p>
            Cuando la administración programe una reunión,
            vas a encontrar acá la convocatoria y sus detalles.
          </p>
        </div>
      ) : (
        <div className="neighbor-meeting-list">
          {ordenadas.map((reunion) => (
            <article className="neighbor-meeting-card" key={reunion.id}>
              <div className="neighbor-meeting-card-heading">
                <div>
                  <span className="neighbor-meeting-id">
                    Reunión #{reunion.id}
                  </span>
                  <h2>{reunion.titulo}</h2>
                </div>

                <span className={`neighbor-meeting-status ${reunion.estado}`}>
                  {estadoTexto(reunion.estado)}
                </span>
              </div>

              <div className="neighbor-meeting-date">
                <span>Fecha y hora</span>
                <strong>{mostrarFecha(reunion.fecha_hora)}</strong>
              </div>

              {reunion.lugar_o_enlace && (
                <div className="neighbor-meeting-place">
                  <span>Lugar o enlace</span>
                  {/^https?:\/\//i.test(reunion.lugar_o_enlace) ? (
                    <a
                      href={reunion.lugar_o_enlace}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Abrir enlace de la reunión
                    </a>
                  ) : (
                    <strong>{reunion.lugar_o_enlace}</strong>
                  )}
                </div>
              )}

              <div className="neighbor-meeting-topic">
                <strong>Temario</strong>
                <p>{reunion.temario}</p>
              </div>

              {reunion.resumen && (
                <div className="neighbor-meeting-summary">
                  <strong>Resumen de la reunión</strong>
                  <p>{reunion.resumen}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default NeighborMeetingsSection
