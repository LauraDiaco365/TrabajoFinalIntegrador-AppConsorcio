import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { actualizarUsuario, obtenerPerfil } from '../services/api'
import './NeighborProfileSection.css'

function NeighborProfileSection() {
  const { usuario, accessToken, actualizarUsuario: actualizarSesion } = useAuth()

  const [formulario, setFormulario] = useState({
    first_name: '',
    last_name: '',
    email: '',
    telefono: '',
  })

  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    let activo = true

    async function cargarPerfil() {
      try {
        const perfil = await obtenerPerfil(accessToken)

        if (activo) {
          actualizarSesion(perfil)
          setFormulario({
            first_name: perfil.first_name || '',
            last_name: perfil.last_name || '',
            email: perfil.email || '',
            telefono: perfil.telefono || '',
          })
        }
      } catch (err) {
        if (activo) setError(err.message || 'No se pudo cargar el perfil.')
      } finally {
        if (activo) setCargando(false)
      }
    }

    cargarPerfil()

    return () => {
      activo = false
    }
  }, [accessToken, actualizarSesion])

  function cambiarCampo(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  async function guardar(event) {
    event.preventDefault()
    setError('')
    setMensaje('')
    setGuardando(true)

    try {
      await actualizarUsuario(accessToken, usuario.id, {
        first_name: formulario.first_name,
        last_name: formulario.last_name,
        email: formulario.email,
        telefono: formulario.telefono || null,
      })

      const perfilActualizado = await obtenerPerfil(accessToken)
      actualizarSesion(perfilActualizado)

      setFormulario({
        first_name: perfilActualizado.first_name || '',
        last_name: perfilActualizado.last_name || '',
        email: perfilActualizado.email || '',
        telefono: perfilActualizado.telefono || '',
      })

      setMensaje('Tus datos fueron actualizados correctamente.')
    } catch (err) {
      setError(err.message || 'No se pudieron guardar los cambios.')
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) {
    return <section className="neighbor-profile-section">Cargando perfil...</section>
  }

  return (
    <section className="neighbor-profile-section">
      <div className="neighbor-section-heading">
        <div>
          <span className="neighbor-eyebrow">MI CUENTA</span>
          <h1>Mi perfil</h1>
          <p>Consultá y actualizá tus datos personales.</p>
        </div>
      </div>

      {error && <div className="neighbor-profile-feedback error" role="alert">{error}</div>}
      {mensaje && <div className="neighbor-profile-feedback success" role="status">{mensaje}</div>}

      <div className="neighbor-profile-card">
        <div className="neighbor-profile-identity">
          <div className="neighbor-profile-avatar">
            {formulario.first_name.charAt(0)}{formulario.last_name.charAt(0)}
          </div>
          <div>
            <strong>{formulario.first_name} {formulario.last_name}</strong>
            <span>Vecino de Consorcio360</span>
          </div>
        </div>

        <form className="neighbor-profile-form" onSubmit={guardar}>
          <label>
            Nombre
            <input
              required
              value={formulario.first_name}
              onChange={(e) => cambiarCampo('first_name', e.target.value)}
            />
          </label>

          <label>
            Apellido
            <input
              required
              value={formulario.last_name}
              onChange={(e) => cambiarCampo('last_name', e.target.value)}
            />
          </label>

          <label>
            Correo electrónico
            <input
              required
              type="email"
              value={formulario.email}
              onChange={(e) => cambiarCampo('email', e.target.value)}
            />
          </label>

          <label>
            Teléfono
            <input
              value={formulario.telefono}
              onChange={(e) => cambiarCampo('telefono', e.target.value)}
              placeholder="Ingresá tu teléfono"
            />
          </label>

          <label>
            Nombre de usuario
            <input value={usuario?.username || ''} disabled />
            <span className="neighbor-profile-help">Este dato no se puede modificar.</span>
          </label>

          <label>
            Tipo de cuenta
            <input value="Vecino" disabled />
            <span className="neighbor-profile-help">El rol es administrado por el sistema.</span>
          </label>

          <button type="submit" disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </form>
      </div>
    </section>
  )
}

export default NeighborProfileSection
