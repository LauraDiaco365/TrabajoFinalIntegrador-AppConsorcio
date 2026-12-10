const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message =
      data?.error?.message ||
      data?.detail ||
      'No se pudo completar la solicitud.'

    throw new Error(message)
  }

  return data
}

// Inicia sesión utilizando email y contraseña.
export function iniciarSesion(email, password) {
  return request('/token/', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

// Obtiene los datos del usuario autenticado.
export function obtenerPerfil(accessToken) {
  return request('/usuarios/perfil/', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })
}

// Solicita un nuevo token de acceso.
export function renovarToken(refreshToken) {
  return request('/token/refresh/', {
    method: 'POST',
    body: JSON.stringify({ refresh: refreshToken }),
  })
}

// Obtiene las liquidaciones del vecino autenticado.
export function obtenerLiquidaciones(accessToken) {
  return request('/liquidaciones/', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })
}
