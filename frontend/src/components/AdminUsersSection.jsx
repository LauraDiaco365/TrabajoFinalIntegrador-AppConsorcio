import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  obtenerUsuarios,
  registrarUsuario,
  actualizarUsuario,
  eliminarUsuario,
} from '../services/api'
import './AdminUsersSection.css'

function normalizarLista(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function AdminUsersSection() {
  const { accessToken, usuario: usuarioActual } = useAuth()
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(null)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const [formulario, setFormulario] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    telefono: '',
    password: '',
  })

  const cargarUsuarios = useCallback(async () => {
    setCargando(true)
    setError('')

    try {
      const respuesta = await obtenerUsuarios(accessToken)
      setUsuarios(normalizarLista(respuesta))
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los usuarios.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarUsuarios()
  }, [cargarUsuarios])

  function cambiarCampo(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }))
  }

  async function crearCuenta(event) {
    event.preventDefault()
    setError('')
    setMensaje('')
    setProcesando('nuevo')

    try {
      await registrarUsuario(accessToken, {
        ...formulario,
        telefono: formulario.telefono || null,
      })

      setFormulario({
        username: '',
        email: '',
        first_name: '',
        last_name: '',
        telefono: '',
        password: '',
      })

      setMensaje('La cuenta de vecino fue creada correctamente.')
      await cargarUsuarios()
    } catch (err) {
      setError(err.message || 'No se pudo crear la cuenta.')
    } finally {
      setProcesando(null)
    }
  }

  async function cambiarDatos(id, datos) {
    setError('')
    setMensaje('')
    setProcesando(id)

    try {
      await actualizarUsuario(accessToken, id, datos)
      setMensaje(`El usuario #${id} fue actualizado correctamente.`)
      await cargarUsuarios()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el usuario.')
    } finally {
      setProcesando(null)
    }
  }

  async function borrarUsuario(usuario) {
    if (usuario.id === usuarioActual?.id) {
      setError('No podés eliminar tu propia cuenta.')
      return
    }

    const confirmar = window.confirm(
      `¿Querés eliminar la cuenta de ${usuario.first_name} ${usuario.last_name}? Esta acción no se puede deshacer.`
    )

    if (!confirmar) return

    setError('')
    setMensaje('')
    setProcesando(usuario.id)

    try {
      await eliminarUsuario(accessToken, usuario.id)
      setMensaje('La cuenta fue eliminada correctamente.')
      await cargarUsuarios()
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el usuario.')
    } finally {
      setProcesando(null)
    }
  }

  const usuariosFiltrados = usuarios.filter((item) => {
    const texto = [
      item.username,
      item.email,
      item.first_name,
      item.last_name,
      item.rol,
    ].join(' ').toLowerCase()

    return texto.includes(busqueda.toLowerCase())
  })

  return (
    <section className="admin-users-section">
      <div className="admin-users-heading">
        <div>
          <span className="admin-eyebrow">GESTIÓN DE ACCESOS</span>
          <h1>Usuarios</h1>
          <p>Administrá las cuentas y los permisos de acceso al sistema.</p>
        </div>

        <button type="button" onClick={cargarUsuarios} disabled={cargando}>
          Actualizar
        </button>
      </div>

      {error && <div className="users-feedback error" role="alert">{error}</div>}
      {mensaje && <div className="users-feedback success" role="status">{mensaje}</div>}

      <div className="admin-users-summary">
        <div>
          <span>Usuarios registrados</span>
          <strong>{usuarios.length}</strong>
        </div>
        <div>
          <span>Administradores</span>
          <strong>{usuarios.filter((u) => u.rol === 'administrador').length}</strong>
        </div>
        <div>
          <span>Vecinos</span>
          <strong>{usuarios.filter((u) => u.rol === 'vecino').length}</strong>
        </div>
        <div>
          <span>Cuentas activas</span>
          <strong>{usuarios.filter((u) => u.is_active).length}</strong>
        </div>
      </div>

      <form className="admin-user-create" onSubmit={crearCuenta}>
        <div>
          <span className="admin-eyebrow">ALTA DE CUENTA</span>
          <h2>Registrar vecino</h2>
          <p>La cuenta se crea con rol vecino. Luego podrás administrar su estado y permisos.</p>
        </div>

        <div className="admin-user-fields">
          <label>
            Nombre de usuario
            <input
              required
              value={formulario.username}
              onChange={(e) => cambiarCampo('username', e.target.value)}
              autoComplete="off"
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
            Teléfono
            <input
              value={formulario.telefono}
              onChange={(e) => cambiarCampo('telefono', e.target.value)}
            />
          </label>

          <label>
            Contraseña inicial
            <input
              required
              type="password"
              minLength="1"
              value={formulario.password}
              onChange={(e) => cambiarCampo('password', e.target.value)}
              autoComplete="new-password"
            />
          </label>
        </div>

        <button type="submit" disabled={procesando === 'nuevo'}>
          {procesando === 'nuevo' ? 'Registrando...' : 'Crear cuenta de vecino'}
        </button>
      </form>

      <div className="admin-users-list-heading">
        <div>
          <span className="admin-eyebrow">CUENTAS DEL SISTEMA</span>
          <h2>Usuarios registrados</h2>
        </div>

        <input
          type="search"
          placeholder="Buscar por nombre, correo o usuario..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar usuarios"
        />
      </div>

      {cargando ? (
        <div className="users-empty">Cargando usuarios...</div>
      ) : usuariosFiltrados.length === 0 ? (
        <div className="users-empty">No se encontraron usuarios.</div>
      ) : (
        <div className="admin-users-list">
          {usuariosFiltrados.map((item) => (
            <article className="admin-user-card" key={item.id}>
              <div className="admin-user-card-heading">
                <div className="admin-user-avatar-small">
                  {item.first_name?.charAt(0)}{item.last_name?.charAt(0)}
                </div>

                <div className="admin-user-identity">
                  <strong>{item.first_name} {item.last_name}</strong>
                  <span>@{item.username} · {item.email}</span>
                </div>

                <span className={`admin-user-status ${item.is_active ? 'active' : 'inactive'}`}>
                  {item.is_active ? 'Activa' : 'Inactiva'}
                </span>
              </div>

              <div className="admin-user-management">
                <label>
                  Rol
                  <select
                    value={item.rol}
                    disabled={
                      procesando === item.id ||
                      item.id === usuarioActual?.id
}
                    onChange={(e) => cambiarDatos(item.id, { rol: e.target.value })}
                  >
                    <option value="vecino">Vecino</option>
                    <option value="administrador">Administrador</option>
                  </select>
                </label>

                <label>
                  Estado de la cuenta
                  <select
                    value={item.is_active ? 'activa' : 'inactiva'}
                    disabled={procesando === item.id || item.id === usuarioActual?.id}
                    onChange={(e) => cambiarDatos(item.id, {
                      is_active: e.target.value === 'activa',
                    })}
                  >
                    <option value="activa">Activa</option>
                    <option value="inactiva">Inactiva</option>
                  </select>
                </label>

                <button
                  type="button"
                  className="admin-user-delete"
                  disabled={procesando === item.id || item.id === usuarioActual?.id}
                  onClick={() => borrarUsuario(item)}
                >
                  Eliminar cuenta
                </button>
              </div>

              {item.telefono && (
                <p className="admin-user-phone">Teléfono: {item.telefono}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default AdminUsersSection
