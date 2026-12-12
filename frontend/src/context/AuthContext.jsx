import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  iniciarSesion,
  obtenerPerfil,
  renovarToken,
} from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [accessToken, setAccessToken] = useState(null)
  const [cargando, setCargando] = useState(true)
  const actualizarUsuario = useCallback((datosActualizados) => {
    setUsuario(datosActualizados)
  }, [])
  function guardarSesion(tokens) {
    sessionStorage.setItem('accessToken', tokens.access)
    sessionStorage.setItem('refreshToken', tokens.refresh)
    setAccessToken(tokens.access)
  }

  function limpiarSesion() {
    sessionStorage.removeItem('accessToken')
    sessionStorage.removeItem('refreshToken')
    setUsuario(null)
    setAccessToken(null)
  }

  async function login(email, password) {
    const tokens = await iniciarSesion(email, password)

    guardarSesion(tokens)

    try {
      const perfil = await obtenerPerfil(tokens.access)
      setUsuario(perfil)
      return perfil
    } catch (error) {
      limpiarSesion()
      throw error
    }
  }

  function logout() {
    limpiarSesion()
  }

  useEffect(() => {
    let activo = true

    async function recuperarSesion() {
      const access = sessionStorage.getItem('accessToken')
      const refresh = sessionStorage.getItem('refreshToken')

      if (!access || !refresh) {
        if (activo) setCargando(false)
        return
      }

      try {
        let tokenActual = access
        let perfil

        try {
          perfil = await obtenerPerfil(tokenActual)
        } catch {
          const nuevosTokens = await renovarToken(refresh)
          tokenActual = nuevosTokens.access

          sessionStorage.setItem('accessToken', tokenActual)

          if (nuevosTokens.refresh) {
            sessionStorage.setItem('refreshToken', nuevosTokens.refresh)
          }

          perfil = await obtenerPerfil(tokenActual)
        }

        if (activo) {
          setAccessToken(tokenActual)
          setUsuario(perfil)
        }
      } catch {
        if (activo) limpiarSesion()
      } finally {
        if (activo) setCargando(false)
      }
    }

    recuperarSesion()

    return () => {
      activo = false
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        usuario,
        accessToken,
        cargando,
        login,
        logout,
        actualizarUsuario,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const contexto = useContext(AuthContext)

  if (!contexto) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.')
  }

  return contexto
}

