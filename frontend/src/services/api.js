const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

async function request(endpoint, options = {}) {
  const esFormData = options.body instanceof FormData;

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(esFormData ? {} : { "Content-Type": "application/json" }),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detalles = data?.error?.details;

    const mensajeDetalle = detalles
      ? Object.values(detalles).flat().join(" ")
      : "";

    const message =
      mensajeDetalle ||
      data?.error?.message ||
      data?.detail ||
      "No se pudo completar la solicitud.";

    throw new Error(message);
  }

  return data;
}

// Inicia sesión utilizando email y contraseña.
export function iniciarSesion(email, password) {
  return request("/token/", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

// Obtiene los datos del usuario autenticado.
export function obtenerPerfil(accessToken) {
  return request("/usuarios/perfil/", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

// Solicita un nuevo token de acceso.
export function renovarToken(refreshToken) {
  return request("/token/refresh/", {
    method: "POST",
    body: JSON.stringify({ refresh: refreshToken }),
  });
}

// Obtiene las liquidaciones del vecino autenticado.
export function obtenerLiquidaciones(accessToken) {
  return request("/liquidaciones/", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

// Obtiene los pagos del usuario autenticado.
export function obtenerPagos(accessToken) {
  return request("/pagos/", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

// Registra un pago. Admite datos JSON o FormData con comprobante.
export function registrarPago(accessToken, datosPago) {
  const esFormData = datosPago instanceof FormData;

  return request("/pagos/", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: esFormData ? datosPago : JSON.stringify(datosPago),
  });
}

export function confirmarPago(accessToken, pagoId) {
  return request(`/pagos/${pagoId}/confirmar/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export function rechazarPago(accessToken, pagoId) {
  return request(`/pagos/${pagoId}/rechazar/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export function obtenerMantenimientos(accessToken) {
  return request("/mantenimientos/", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export function crearMantenimiento(accessToken, datos) {
  return request("/mantenimientos/", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}

export function actualizarMantenimiento(accessToken, id, datos) {
  return request(`/mantenimientos/${id}/`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}

export function obtenerConsorcios(accessToken) {
  return request("/consorcios/", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export function obtenerReuniones(accessToken) {
  return request("/reuniones/", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export function crearReunion(accessToken, datos) {
  return request("/reuniones/", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}

export function actualizarReunion(accessToken, id, datos) {
  return request(`/reuniones/${id}/`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}

export function obtenerUsuarios(accessToken) {
  return request("/usuarios/", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export function registrarUsuario(accessToken, datos) {
  return request("/usuarios/registro/", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}

export function actualizarUsuario(accessToken, id, datos) {
  return request(`/usuarios/${id}/`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}

export function eliminarUsuario(accessToken, id) {
  return request(`/usuarios/${id}/`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

// Gestión de consorcios.
export function crearConsorcio(accessToken, datos) {
  return request("/consorcios/", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}

export function actualizarConsorcio(accessToken, id, datos) {
  return request(`/consorcios/${id}/`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}

export function eliminarConsorcio(accessToken, id) {
  return request(`/consorcios/${id}/`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

// Gestión de unidades.
export function obtenerUnidades(accessToken) {
  return request("/unidades/", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export function crearUnidad(accessToken, datos) {
  return request("/unidades/", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}

export function actualizarUnidad(accessToken, id, datos) {
  return request(`/unidades/${id}/`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}

export function eliminarUnidad(accessToken, id) {
  return request(`/unidades/${id}/`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

 // Gestión de liquidaciones.
export function crearLiquidacion(accessToken, datos) {
  return request('/liquidaciones/', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  })
}

export function actualizarLiquidacion(accessToken, id, datos) {
  return request(`/liquidaciones/${id}/`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  })
}

export function cerrarLiquidacion(accessToken, id) {
  return request(`/liquidaciones/${id}/cerrar/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}



// Gestión de gastos del consorcio.
export function obtenerGastos(accessToken) {
  return request("/gastos/", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export function crearGasto(accessToken, datos) {
  return request("/gastos/", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(datos),
  });
}
