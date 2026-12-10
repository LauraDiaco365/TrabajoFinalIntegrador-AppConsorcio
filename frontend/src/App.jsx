import { useState } from 'react'
import logo from './assets/logo-consorcio360.jpg'
import { useAuth } from './context/AuthContext'
import AdminDashboard from './pages/AdminDashboard'
import NeighborDashboard from './pages/NeighborDashboard'
import './App.css'

function App() {
  const { usuario, cargando, login, logout } = useAuth()

  const [mostrarPassword, setMostrarPassword] = useState(false)
  const [mensajeError, setMensajeError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    const formulario = new FormData(event.currentTarget)
    const email = formulario.get('email')
    const password = formulario.get('password')

    setMensajeError('')
    setEnviando(true)

    try {
      await login(email, password)
    } catch (error) {
      setMensajeError(error.message)
    } finally {
      setEnviando(false)
    }
  }

  if (cargando) {
    return (
      <main className="login-page">
        <section className="access-panel">
          <div className="access-content">
            <p>Verificando la sesión...</p>
          </div>
        </section>
      </main>
    )
  }

  if (usuario?.rol === 'administrador') {
    return <AdminDashboard usuario={usuario} onLogout={logout} />
  }

  if (usuario?.rol === 'vecino') {
    return <NeighborDashboard usuario={usuario} onLogout={logout} />
  }

  return (
    <main className="login-page">
      <section className="brand-panel" aria-label="Presentación de Consorcio360">
        <div className="brand-decoration decoration-one" />
        <div className="brand-decoration decoration-two" />
        <div className="brand-decoration decoration-three" />

        <div className="brand-content">
          <div className="brand-logo-container">
            <img
              className="brand-logo"
              src={logo}
              alt="Consorcio360, la app de tu edificio"
            />
          </div>

          <div className="brand-message">
            <span className="brand-eyebrow">TU EDIFICIO, CONECTADO</span>
            <h1>Todo lo que pasa en tu edificio, en un solo lugar.</h1>
            <p>
              Una forma más simple de gestionar, comunicar y organizar la vida
              en comunidad.
            </p>
          </div>

          <div className="brand-bottom">
            <span className="brand-line" />
            <span>Gestión · Comunicación · Comunidad</span>
          </div>
        </div>
      </section>

      <section className="access-panel">
        <div className="access-content">
          <div className="access-heading">
            <span className="access-kicker">BIENVENIDO/A</span>
            <h2>Ingresá a tu cuenta</h2>
            <p>Accedé a la información y los servicios de tu consorcio.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="email">Correo electrónico</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="nombre@ejemplo.com"
                autoComplete="username"
                required
              />
            </div>

            <div className="form-field">
              <div className="password-label-row">
                <label htmlFor="password">Contraseña</label>
              </div>

              <div className="password-input-wrapper">
                <input
                  id="password"
                  name="password"
                  type={mostrarPassword ? 'text' : 'password'}
                  placeholder="Ingresá tu contraseña"
                  autoComplete="current-password"
                  required
                />

                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setMostrarPassword(!mostrarPassword)}
                  aria-label={
                    mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                >
                  {mostrarPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>

            <button className="login-button" type="submit" disabled={enviando}>
              {enviando ? 'Ingresando...' : 'Ingresar'}
              <span aria-hidden="true">→</span>
            </button>

            {mensajeError && (
              <p className="form-feedback" role="alert">
                {mensajeError}
              </p>
            )}
          </form>

          <div className="access-footer">
            <span className="security-mark" aria-hidden="true">◆</span>
            <span>Acceso personal para usuarios del consorcio</span>
          </div>
        </div>

        <footer className="page-footer">
          <span>Consorcio360</span>
          <span>La app de tu edificio</span>
        </footer>
      </section>
    </main>
  )
}

export default App
