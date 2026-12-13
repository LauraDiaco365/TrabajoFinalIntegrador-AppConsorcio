
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  obtenerConsorcios,
  crearConsorcio,
  actualizarConsorcio,
  eliminarConsorcio,
} from '../services/api'
import './ManagementSections.css'

const formularioInicial = {
  nombre: '',
  direccion: '',
  cuit: '',
}

function validarCuit(valor) {
  const cuit = valor.trim()

  // Acepta CUIT con guiones o sin ellos.
  if (!/^\d{2}-?\d{8}-?\d$/.test(cuit)) {
    return false
  }

  const digitos = cuit.replaceAll('-', '')

  if (digitos.length !== 11) {
    return false
  }

  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]

  const suma = pesos.reduce(
    (total, peso, indice) =>
      total + Number(digitos[indice]) * peso,
    0
  )

  let verificador = 11 - (suma % 11)

  if (verificador === 11) {
    verificador = 0
  } else if (verificador === 10) {
    verificador = 9
  }

  return verificador === Number(digitos[10])
}

function validarFormulario(formulario) {
  const nombre = formulario.nombre.trim()
  const direccion = formulario.direccion.trim()
  const cuit = formulario.cuit.trim()

  if (!nombre) {
    return 'Ingresá el nombre del consorcio.'
  }

  if (!direccion) {
    return 'Ingresá la dirección del consorcio.'
  }

  if (!/\p{L}/u.test(direccion)) {
    return 'La dirección debe contener el nombre de una calle o avenida, no solamente números.'
  }

  if (direccion.length > 200) {
    return 'La dirección no puede superar los 200 caracteres.'
  }

  if (!cuit) {
    return 'Ingresá el CUIT del consorcio.'
  }

  if (!validarCuit(cuit)) {
    return 'El CUIT ingresado no es válido. Revisá los 11 dígitos y el dígito verificador.'
  }

  return ''
}

function AdminConsorciosSection() {
  const { accessToken } = useAuth()
  const [consorcios, setConsorcios] = useState([])
  const [formulario, setFormulario] = useState(formularioInicial)
  const [editando, setEditando] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const cargarConsorcios = useCallback(async () => {
    setCargando(true)
    setError('')

    try {
      const respuesta = await obtenerConsorcios(accessToken)
      setConsorcios(
        Array.isArray(respuesta) ? respuesta : respuesta.results ?? []
      )
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los consorcios.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarConsorcios()
  }, [cargarConsorcios])

  function cambiarCampo(event) {
    const { name, value } = event.target
    setFormulario((actual) => ({ ...actual, [name]: value }))
  }

  function iniciarEdicion(consorcio) {
    setEditando(consorcio.id)
    setFormulario({
      nombre: consorcio.nombre ?? '',
      direccion: consorcio.direccion ?? '',
      cuit: consorcio.cuit ?? '',
    })
    setMensaje('')
    setError('')
  }

  function cancelarEdicion() {
    setEditando(null)
    setFormulario(formularioInicial)
    setError('')
  }

  async function guardarConsorcio(event) {
    event.preventDefault()
    setError('')
    setMensaje('')

    const errorValidacion = validarFormulario(formulario)

    if (errorValidacion) {
      setError(errorValidacion)
      return
    }

    setGuardando(true)

    const datosConsorcio = {
      nombre: formulario.nombre.trim(),
      direccion: formulario.direccion.trim(),
      cuit: formulario.cuit.trim(),
    }

    try {
      if (editando) {
        await actualizarConsorcio(accessToken, editando, datosConsorcio)
        setMensaje('Los datos del consorcio se actualizaron correctamente.')
      } else {
        await crearConsorcio(accessToken, datosConsorcio)
        setMensaje('El consorcio se registró correctamente.')
      }

      setFormulario(formularioInicial)
      setEditando(null)
      await cargarConsorcios()
    } catch (err) {
      setError(err.message || 'No se pudo guardar el consorcio.')
    } finally {
      setGuardando(false)
    }
  }

  async function borrarConsorcio(consorcio) {
    const confirmar = window.confirm(
      `¿Querés eliminar el consorcio "${consorcio.nombre}"? Esta acción también eliminará sus unidades relacionadas.`
    )

    if (!confirmar) return

    setError('')
    setMensaje('')

    try {
      await eliminarConsorcio(accessToken, consorcio.id)
      setMensaje('El consorcio se eliminó correctamente.')
      if (editando === consorcio.id) cancelarEdicion()
      await cargarConsorcios()
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el consorcio.')
    }
  }

  const consorciosFiltrados = consorcios.filter((consorcio) => {
    const texto = `${consorcio.nombre} ${consorcio.direccion} ${consorcio.cuit}`
    return texto.toLowerCase().includes(busqueda.toLowerCase())
  })

  return (
    <section className="management-section">
      <div className="management-heading">
        <div>
          <span className="management-eyebrow">ADMINISTRACIÓN DEL EDIFICIO</span>
          <h1>Consorcios</h1>
          <p>Registrá y mantené actualizada la información de tus consorcios.</p>
        </div>
        <div className="management-counter">
          <strong>{consorcios.length}</strong>
          <span>consorcios registrados</span>
        </div>
      </div>

      <div className="management-panel">
        <div className="management-panel-heading">
          <div>
            <h2>{editando ? 'Editar consorcio' : 'Registrar consorcio'}</h2>
            <p>
              {editando
                ? 'Modificá los datos generales del edificio.'
                : 'Completá los datos para incorporar un nuevo edificio.'}
            </p>
          </div>
        </div>

        <form className="management-form" onSubmit={guardarConsorcio}>
          <label>
            Nombre del consorcio
            <input
              name="nombre"
              value={formulario.nombre}
              onChange={cambiarCampo}
              maxLength="100"
              required
              placeholder="Ej. Consorcio Avenida"
            />
          </label>

          <label>
            Dirección
            <input
              name="direccion"
              value={formulario.direccion}
              onChange={cambiarCampo}
              maxLength="200"
              required
              placeholder="Calle y altura"
            />
          </label>

          <label>
            CUIT
            <input
              name="cuit"
              value={formulario.cuit}
              onChange={cambiarCampo}
              maxLength="13"
              required
              placeholder="XX-XXXXXXXX-X"
              inputMode="numeric"
            />
          </label>

          <div className="management-form-actions">
            <button className="management-button" type="submit" disabled={guardando}>
              {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Registrar consorcio'}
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
      </div>

      {error && <p className="management-alert management-alert-error">{error}</p>}
      {mensaje && <p className="management-alert management-alert-success">{mensaje}</p>}

      <div className="management-list-heading">
        <div>
          <h2>Mis consorcios</h2>
          <p>Listado de edificios bajo tu administración.</p>
        </div>
        <input
          className="management-search"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder="Buscar consorcio..."
          aria-label="Buscar consorcio"
        />
      </div>

      {cargando ? (
        <p className="management-empty">Cargando consorcios...</p>
      ) : consorciosFiltrados.length === 0 ? (
        <p className="management-empty">
          {consorcios.length === 0
            ? 'Todavía no registraste ningún consorcio.'
            : 'No hay resultados para esa búsqueda.'}
        </p>
      ) : (
        <div className="management-card-grid">
          {consorciosFiltrados.map((consorcio) => (
            <article className="management-card" key={consorcio.id}>
              <div className="management-card-icon" aria-hidden="true">▦</div>
              <div className="management-card-content">
                <h3>{consorcio.nombre}</h3>
                <p>{consorcio.direccion}</p>
                <span>CUIT: {consorcio.cuit}</span>
                <span>
                  {consorcio.unidades?.length ?? 0} unidades visibles
                </span>
              </div>
              <div className="management-card-actions">
                <button type="button" onClick={() => iniciarEdicion(consorcio)}>
                  Editar
                </button>
                <button
                  type="button"
                  className="management-delete"
                  onClick={() => borrarConsorcio(consorcio)}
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

export default AdminConsorciosSection
