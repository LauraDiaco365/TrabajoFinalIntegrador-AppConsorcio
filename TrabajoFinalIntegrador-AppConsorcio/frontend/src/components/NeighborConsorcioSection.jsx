import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { obtenerConsorcios, obtenerUnidades } from '../services/api'
import './ManagementSections.css'

function listaDe(respuesta) {
  return Array.isArray(respuesta) ? respuesta : respuesta?.results ?? []
}

function NeighborConsorcioSection() {
  const { accessToken } = useAuth()
  const [consorcios, setConsorcios] = useState([])
  const [unidades, setUnidades] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setError('')

    try {
      const [respuestaConsorcios, respuestaUnidades] = await Promise.all([
        obtenerConsorcios(accessToken),
        obtenerUnidades(accessToken),
      ])

      setConsorcios(listaDe(respuestaConsorcios))
      setUnidades(listaDe(respuestaUnidades))
    } catch (err) {
      setError(err.message || 'No se pudo cargar la información de tu consorcio.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  if (cargando) {
    return (
      <section className="management-section">
        <p className="management-empty">Cargando la información de tu consorcio...</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="management-section">
        <h1>Mi consorcio</h1>
        <p className="management-alert management-alert-error">{error}</p>
      </section>
    )
  }

  if (consorcios.length === 0 || unidades.length === 0) {
    return (
      <section className="management-section">
        <div className="management-heading">
          <div>
            <span className="management-eyebrow">MI EDIFICIO</span>
            <h1>Mi consorcio</h1>
            <p>Acá vas a encontrar la información de tu edificio y tu unidad.</p>
          </div>
        </div>
        <div className="management-empty-card">
          <span aria-hidden="true">▦</span>
          <h2>Todavía no hay una unidad asociada a tu cuenta</h2>
          <p>
            Cuando la administración registre tu unidad y la vincule con tu usuario,
            vas a poder consultar acá los datos de tu consorcio.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="management-section">
      <div className="management-heading">
        <div>
          <span className="management-eyebrow">MI EDIFICIO</span>
          <h1>Mi consorcio</h1>
          <p>Consultá la información del edificio y de tu unidad.</p>
        </div>
      </div>

      {consorcios.map((consorcio) => (
        <article className="management-detail-card" key={consorcio.id}>
          <div className="management-detail-top">
            <span className="management-detail-icon" aria-hidden="true">▦</span>
            <div>
              <span className="management-eyebrow">DATOS DEL CONSORCIO</span>
              <h2>{consorcio.nombre}</h2>
            </div>
          </div>
          <div className="management-detail-grid">
            <div>
              <span>Dirección</span>
              <strong>{consorcio.direccion}</strong>
            </div>
            <div>
              <span>CUIT</span>
              <strong>{consorcio.cuit}</strong>
            </div>
          </div>
        </article>
      ))}

      <div className="management-list-heading">
        <div>
          <h2>Mi unidad</h2>
          <p>Datos de la unidad vinculada a tu usuario.</p>
        </div>
      </div>

      <div className="management-card-grid">
        {unidades.map((unidad) => {
          const consorcio = consorcios.find(
            (item) => item.id === Number(unidad.consorcio)
          )

          return (
            <article className="management-card" key={unidad.id}>
              <div className="management-card-icon" aria-hidden="true">▤</div>
              <div className="management-card-content">
                <h3>
                  Piso {unidad.piso} · Departamento {unidad.departamento}
                </h3>
                <p>{consorcio?.nombre ?? 'Mi consorcio'}</p>
                <span>Porcentaje de participación: {unidad.porcentaje_fiscal}%</span>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default NeighborConsorcioSection
