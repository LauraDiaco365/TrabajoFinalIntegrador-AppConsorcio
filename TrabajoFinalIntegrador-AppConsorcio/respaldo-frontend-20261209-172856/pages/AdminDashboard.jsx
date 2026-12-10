import { useState } from 'react'
import './AdminDashboard.css'
import '../styles/dashboard-refinements.css'
import BrandLogo from '../components/BrandLogo'

const secciones = [
  { id: 'inicio', nombre: 'Inicio', simbolo: '⌂' },
  { id: 'consorcios', nombre: 'Consorcios', simbolo: '▦' },
  { id: 'unidades', nombre: 'Unidades', simbolo: '▤' },
  { id: 'economia', nombre: 'Economía', simbolo: '$' },
  { id: 'mantenimientos', nombre: 'Mantenimientos', simbolo: '⚒' },
  { id: 'reuniones', nombre: 'Reuniones', simbolo: '▣' },
  { id: 'usuarios', nombre: 'Usuarios', simbolo: '♙' },
]

function AdminDashboard({ usuario, onLogout }) {
  const [seccionActiva, setSeccionActiva] = useState('inicio')

  const seccionActual = secciones.find(
    (seccion) => seccion.id === seccionActiva
  )

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <BrandLogo subtitle="Panel de administración" />
        </div>

        <div className="admin-menu-label">MENÚ PRINCIPAL</div>

        <nav className="admin-navigation" aria-label="Navegación principal">
          {secciones.map((seccion) => (
            <button
              key={seccion.id}
              type="button"
              className={`admin-nav-item ${
                seccionActiva === seccion.id ? 'active' : ''
              }`}
              onClick={() => setSeccionActiva(seccion.id)}
              aria-current={seccionActiva === seccion.id ? 'page' : undefined}
            >
              <span className="admin-nav-icon" aria-hidden="true">
                {seccion.simbolo}
              </span>
              <span>{seccion.nombre}</span>
              {seccionActiva === seccion.id && (
                <span className="admin-nav-indicator" />
              )}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-help-card">
            <span className="admin-help-icon">i</span>
            <div>
              <strong>Consorcio360</strong>
              <p>Gestión simple, comunidad conectada.</p>
            </div>
          </div>

          <button className="admin-logout" type="button" onClick={onLogout}>
            <span aria-hidden="true">↪</span>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <span>Administración</span>
            <span className="admin-breadcrumb-separator">/</span>
            <strong>{seccionActual.nombre}</strong>
          </div>

          <div className="admin-user">
            <div className="admin-user-avatar">
              {usuario.first_name?.charAt(0)}
              {usuario.last_name?.charAt(0)}
            </div>
            <div className="admin-user-info">
              <strong>
                {usuario.first_name} {usuario.last_name}
              </strong>
              <span>Administrador</span>
            </div>
          </div>
        </header>

        <div className="admin-content">
          {seccionActiva === 'inicio' ? (
            <>
              <div className="admin-welcome">
                <div className="admin-welcome-content">
                  <span className="admin-eyebrow">ESPACIO DE ADMINISTRACIÓN</span>
                  <h1>¡Hola, {usuario.first_name}!</h1>
                  <p>
                    Desde acá podés organizar y supervisar la gestión de tu
                    consorcio.
                  </p>
                </div>
                <div className="admin-welcome-decoration" aria-hidden="true">
                  360
                </div>
              </div>

              <div className="admin-section-heading">
                <div>
                  <span className="admin-eyebrow">ACCESO RÁPIDO</span>
                  <h2>¿Qué necesitás gestionar?</h2>
                </div>
                <p>Seleccioná un módulo para comenzar.</p>
              </div>

              <div className="admin-module-grid">
                {secciones
                  .filter((seccion) => seccion.id !== 'inicio')
                  .map((seccion) => (
                    <button
                      className="admin-module-card"
                      type="button"
                      key={seccion.id}
                      onClick={() => setSeccionActiva(seccion.id)}
                    >
                      <span className="admin-module-icon" aria-hidden="true">
                        {seccion.simbolo}
                      </span>
                      <span className="admin-module-text">
                        <strong>{seccion.nombre}</strong>
                        <span>Ingresar al módulo</span>
                      </span>
                      <span className="admin-module-arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  ))}
              </div>

              <div className="admin-note">
                <span className="admin-note-symbol" aria-hidden="true">✦</span>
                <div>
                  <strong>Tu espacio de gestión</strong>
                  <p>
                    Los módulos se irán habilitando a medida que conectemos
                    cada funcionalidad con el sistema.
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="admin-placeholder">
              <span className="admin-placeholder-icon" aria-hidden="true">
                {seccionActual.simbolo}
              </span>
              <span className="admin-eyebrow">MÓDULO DE ADMINISTRACIÓN</span>
              <h1>{seccionActual.nombre}</h1>
              <p>
                Esta sección está preparada para incorporar sus
                funcionalidades y conectarse con el backend.
              </p>
              <button
                className="admin-back-button"
                type="button"
                onClick={() => setSeccionActiva('inicio')}
              >
                Volver al inicio
              </button>
            </div>
          )}
        </div>

        <footer className="admin-footer">
          <strong>Consorcio360</strong>
          <span>La app de tu edificio</span>
        </footer>
      </section>
    </main>
  )
}

export default AdminDashboard


