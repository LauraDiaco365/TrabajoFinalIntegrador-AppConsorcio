import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { obtenerMantenimientos } from '../services/api'
import './NeighborMaintenanceSection.css'

function normalizarLista(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function fechaCorta(fecha) {
  if (!fecha) return 'A definir'
  const valor = new Date(fecha)
  if (Number.isNaN(valor.getTime())) return fecha
  return valor.toLocaleDateString('es-AR')
}

function mostrarImporte(valor) {
  if (valor === null || valor === undefined || valor === '') return 'A confirmar'
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(Number(valor) || 0)
}

function estadoLegible(estado) {
  if (estado === 'en_proceso') return 'En proceso'
  if (estado === 'finalizado') return 'Finalizado'
  return 'Pendiente'
}

function NeighborMaintenanceSection() {
  const { accessToken } = useAuth()
  const [mantenimientos, setMantenimientos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargarMantenimientos = useCallback(async () => {
    if (!accessToken) {
      setError('No se encontró una sesión activa.')
      setCargando(false)
      return
    }

    setCargando(true)
    setError('')

    try {
      const respuesta = await obtenerMantenimientos(accessToken)
      setMantenimientos(normalizarLista(respuesta))
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los mantenimientos.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarMantenimientos()
  }, [cargarMantenimientos])

  return (
    <section className="neighbor-maintenance-section">
      <div className="neighbor-section-heading">
        <div>
          <span className="neighbor-eyebrow">ESTADO DEL EDIFICIO</span>
          <h1>Mantenimientos</h1>
          <p>Consultá los trabajos y las tareas de mantenimiento de tu consorcio.</p>
        </div>

        <button
          type="button"
          className="neighbor-maintenance-refresh"
          onClick={cargarMantenimientos}
          disabled={cargando}
        >
          Actualizar
        </button>
      </div>

      {error && (
        <div className="neighbor-maintenance-feedback" role="alert">
          {error}
        </div>
      )}

      {cargando ? (
        <div className="neighbor-maintenance-empty">Cargando mantenimientos...</div>
      ) : mantenimientos.length === 0 ? (
        <div className="neighbor-maintenance-empty">
          <strong>No hay mantenimientos registrados</strong>
          <p>
            Cuando la administración registre trabajos en tu consorcio,
            vas a poder consultarlos desde acá.
          </p>
        </div>
      ) : (
        <div className="neighbor-maintenance-list">
          {mantenimientos.map((mantenimiento) => (
            <article className="neighbor-maintenance-card" key={mantenimiento.id}>
              <div className="neighbor-maintenance-card-heading">
                <div>
                  <span className="neighbor-maintenance-id">
                    Registro #{mantenimiento.id}
                  </span>
                  <h2>{mantenimiento.titulo}</h2>
                </div>

                <span className={`neighbor-maintenance-status ${mantenimiento.estado}`}>
                  {estadoLegible(mantenimiento.estado)}
                </span>
              </div>

              <p className="neighbor-maintenance-description">
                {mantenimiento.descripcion}
              </p>

              <div className="neighbor-maintenance-details">
                <div>
                  <span>Solicitud</span>
                  <strong>{fechaCorta(mantenimiento.fecha_solicitud)}</strong>
                </div>
                <div>
                  <span>Inicio</span>
                  <strong>{fechaCorta(mantenimiento.fecha_inicio)}</strong>
                </div>
                <div>
                  <span>Finalización</span>
                  <strong>{fechaCorta(mantenimiento.fecha_fin)}</strong>
                </div>
                <div>
                  <span>Monto informado</span>
                  <strong>{mostrarImporte(mantenimiento.monto)}</strong>
                </div>
              </div>

              {mantenimiento.observaciones && (
                <div className="neighbor-maintenance-observations">
                  <strong>Observaciones de la administración</strong>
                  <p>{mantenimiento.observaciones}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default NeighborMaintenanceSection
