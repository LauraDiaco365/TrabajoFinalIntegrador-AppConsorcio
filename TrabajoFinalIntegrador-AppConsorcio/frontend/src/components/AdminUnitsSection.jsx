import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  obtenerUnidades,
  obtenerConsorcios,
  obtenerUsuarios,
  crearUnidad,
  actualizarUnidad,
  eliminarUnidad,
} from '../services/api'
import './ManagementSections.css'

const formularioInicial = {
  consorcio: '',
  propietario: '',
  piso: '',
  departamento: '',
  porcentaje_fiscal: '',
}

function listaDe(respuesta) {
  return Array.isArray(respuesta) ? respuesta : respuesta?.results ?? []
}

function AdminUnitsSection() {
  const { accessToken } = useAuth()
  const [unidades, setUnidades] = useState([])
  const [consorcios, setConsorcios] = useState([])
  const [vecinos, setVecinos] = useState([])
  const [formulario, setFormulario] = useState(formularioInicial)
  const [editando, setEditando] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setError('')

    try {
      const [respuestaUnidades, respuestaConsorcios, respuestaUsuarios] =
        await Promise.all([
          obtenerUnidades(accessToken),
          obtenerConsorcios(accessToken),
          obtenerUsuarios(accessToken),
        ])

      setUnidades(listaDe(respuestaUnidades))
      setConsorcios(listaDe(respuestaConsorcios))
      setVecinos(
        listaDe(respuestaUsuarios).filter((usuario) => usuario.rol === 'vecino')
      )
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los datos de las unidades.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  function cambiarCampo(event) {
    const { name, value } = event.target
    setFormulario((actual) => ({ ...actual, [name]: value }))
  }

  function iniciarEdicion(unidad) {
    setEditando(unidad.id)
    setFormulario({
      consorcio: String(unidad.consorcio ?? ''),
      propietario: unidad.propietario ? String(unidad.propietario) : '',
      piso: unidad.piso ?? '',
      departamento: unidad.departamento ?? '',
      porcentaje_fiscal: unidad.porcentaje_fiscal ?? '',
    })
    setMensaje('')
    setError('')
  }

  function cancelarEdicion() {
    setEditando(null)
    setFormulario(formularioInicial)
  }

  async function guardarUnidad(event) {
    event.preventDefault()
    setGuardando(true)
    setError('')
    setMensaje('')

    const datos = {
      ...formulario,
      consorcio: Number(formulario.consorcio),
      propietario: formulario.propietario ? Number(formulario.propietario) : null,
      porcentaje_fiscal: formulario.porcentaje_fiscal,
    }

    try {
      if (editando) {
        await actualizarUnidad(accessToken, editando, datos)
        setMensaje('La unidad se actualizó correctamente.')
      } else {
        await crearUnidad(accessToken, datos)
        setMensaje('La unidad se registró correctamente.')
      }

      setFormulario(formularioInicial)
      setEditando(null)
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo guardar la unidad.')
    } finally {
      setGuardando(false)
    }
  }

  async function borrarUnidad(unidad) {
    const confirmar = window.confirm(
      `¿Querés eliminar la unidad ${unidad.piso}° ${unidad.departamento}?`
    )
    if (!confirmar) return

    setError('')
    setMensaje('')

    try {
      await eliminarUnidad(accessToken, unidad.id)
      setMensaje('La unidad se eliminó correctamente.')
      if (editando === unidad.id) cancelarEdicion()
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la unidad.')
    }
  }

  function nombreConsorcio(id) {
    return consorcios.find((item) => item.id === Number(id))?.nombre ?? `Consorcio ${id}`
  }

  function nombreVecino(id) {
    const vecino = vecinos.find((item) => item.id === Number(id))
    return vecino
      ? `${vecino.first_name} ${vecino.last_name}`
      : 'Sin propietario asignado'
  }

  const unidadesFiltradas = unidades.filter((unidad) => {
    const texto = [
      unidad.piso,
      unidad.departamento,
      nombreConsorcio(unidad.consorcio),
      nombreVecino(unidad.propietario),
    ].join(' ')
    return texto.toLowerCase().includes(busqueda.toLowerCase())
  })

  return (
    <section className="management-section">
      <div className="management-heading">
        <div>
          <span className="management-eyebrow">ORGANIZACIÓN DEL EDIFICIO</span>
          <h1>Unidades</h1>
          <p>Administrá departamentos, propietarios y porcentajes de participación.</p>
        </div>
        <div className="management-counter">
          <strong>{unidades.length}</strong>
          <span>unidades registradas</span>
        </div>
      </div>

      <div className="management-panel">
        <div className="management-panel-heading">
          <div>
            <h2>{editando ? 'Editar unidad' : 'Registrar unidad'}</h2>
            <p>Asociá cada departamento con un consorcio y, si corresponde, con un vecino.</p>
          </div>
        </div>

        <form className="management-form" onSubmit={guardarUnidad}>
          <label>
            Consorcio
            <select
              name="consorcio"
              value={formulario.consorcio}
              onChange={cambiarCampo}
              required
            >
              <option value="">Seleccioná un consorcio</option>
              {consorcios.map((consorcio) => (
                <option key={consorcio.id} value={consorcio.id}>
                  {consorcio.nombre}
                </option>
              ))}
            </select>
          </label>

          <label>
            Piso
            <input
              name="piso"
              value={formulario.piso}
              onChange={cambiarCampo}
              maxLength="10"
              required
              placeholder="Ej. 2"
            />
          </label>

          <label>
            Departamento
            <input
              name="departamento"
              value={formulario.departamento}
              onChange={cambiarCampo}
              maxLength="10"
              required
              placeholder="Ej. A"
            />
          </label>

          <label>
            Propietario
            <select
              name="propietario"
              value={formulario.propietario}
              onChange={cambiarCampo}
            >
              <option value="">Sin propietario asignado</option>
              {vecinos.map((vecino) => (
                <option key={vecino.id} value={vecino.id}>
                  {vecino.first_name} {vecino.last_name} — {vecino.email}
                </option>
              ))}
            </select>
          </label>

          <label>
            Porcentaje fiscal
            <input
              type="number"
              name="porcentaje_fiscal"
              value={formulario.porcentaje_fiscal}
              onChange={cambiarCampo}
              min="0"
              max="100"
              step="0.01"
              required
              placeholder="Ej. 5.50"
            />
          </label>

          <div className="management-form-actions">
            <button
              className="management-button"
              type="submit"
              disabled={guardando || consorcios.length === 0}
            >
              {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Registrar unidad'}
            </button>
            {editando && (
              <button
                className="management-button management-button-secondary"
                type="button"
                onClick={cancelarEdicion}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        {consorcios.length === 0 && !cargando && (
          <p className="management-alert">
            Primero necesitás registrar un consorcio para poder crear unidades.
          </p>
        )}
      </div>

      {error && <p className="management-alert management-alert-error">{error}</p>}
      {mensaje && <p className="management-alert management-alert-success">{mensaje}</p>}

      <div className="management-list-heading">
        <div>
          <h2>Unidades registradas</h2>
          <p>Consultá y actualizá la información de cada departamento.</p>
        </div>
        <input
          className="management-search"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder="Buscar unidad..."
          aria-label="Buscar unidad"
        />
      </div>

      {cargando ? (
        <p className="management-empty">Cargando unidades...</p>
      ) : unidadesFiltradas.length === 0 ? (
        <p className="management-empty">
          {unidades.length === 0
            ? 'Todavía no hay unidades registradas.'
            : 'No hay unidades que coincidan con la búsqueda.'}
        </p>
      ) : (
        <div className="management-card-grid">
          {unidadesFiltradas.map((unidad) => (
            <article className="management-card" key={unidad.id}>
              <div className="management-card-icon" aria-hidden="true">▤</div>
              <div className="management-card-content">
                <h3>Piso {unidad.piso} · Departamento {unidad.departamento}</h3>
                <p>{nombreConsorcio(unidad.consorcio)}</p>
                <span>{nombreVecino(unidad.propietario)}</span>
                <span>Participación: {unidad.porcentaje_fiscal}%</span>
              </div>
              <div className="management-card-actions">
                <button type="button" onClick={() => iniciarEdicion(unidad)}>
                  Editar
                </button>
                <button
                  type="button"
                  className="management-delete"
                  onClick={() => borrarUnidad(unidad)}
                >
                  Eliminar
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default AdminUnitsSection
