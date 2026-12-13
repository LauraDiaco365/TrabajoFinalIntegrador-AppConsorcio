
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  obtenerConsorcios,
  crearConsorcio,
  actualizarConsorcio,
  eliminarConsorcio,
  obtenerUnidades,
  obtenerUsuarios,
  obtenerGastos,
  obtenerLiquidaciones,
  obtenerPagos,
} from '../services/api'
import './ManagementSections.css'

const formularioInicial = {
  nombre: '',
  direccion: '',
  cuit: '',
}

const accesosAdministrativos = [
  { id: 'consorcios', nombre: 'Consorcios', icono: '▦' },
  { id: 'unidades', nombre: 'Unidades', icono: '▤' },
  { id: 'economia', nombre: 'Economía', icono: '$' },
  { id: 'mantenimientos', nombre: 'Mantenimientos', icono: '🔧' },
  { id: 'reuniones', nombre: 'Reuniones', icono: '📅' },
  { id: 'usuarios', nombre: 'Usuarios', icono: '♙' },
]

function validarCuit(valor) {
  const cuit = valor.trim()

  if (!/^\d{2}-?\d{8}-?\d$/.test(cuit)) return false

  const digitos = cuit.replaceAll('-', '')
  if (digitos.length !== 11) return false

  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]

  const suma = pesos.reduce(
    (total, peso, indice) =>
      total + Number(digitos[indice]) * peso,
    0
  )

  let verificador = 11 - (suma % 11)

  if (verificador === 11) verificador = 0
  else if (verificador === 10) verificador = 9

  return verificador === Number(digitos[10])
}

function validarFormulario(formulario) {
  const nombre = formulario.nombre.trim()
  const direccion = formulario.direccion.trim()
  const cuit = formulario.cuit.trim()

  if (!nombre) return 'Ingresá el nombre del consorcio.'
  if (!direccion) return 'Ingresá la dirección del consorcio.'

  if (!/\p{L}/u.test(direccion)) {
    return 'La dirección debe contener el nombre de una calle o avenida, no solamente números.'
  }

  if (direccion.length > 200) {
    return 'La dirección no puede superar los 200 caracteres.'
  }

  if (!cuit) return 'Ingresá el CUIT del consorcio.'

  if (!validarCuit(cuit)) {
    return 'El CUIT ingresado no es válido. Revisá los 11 dígitos y el dígito verificador.'
  }

  return ''
}

function listaDe(respuesta) {
  if (Array.isArray(respuesta)) return respuesta
  if (Array.isArray(respuesta?.results)) return respuesta.results
  return []
}

function obtenerId(valor) {
  if (valor === null || valor === undefined) return null
  if (typeof valor === 'object') return valor.id ?? null
  return valor
}

function numero(valor) {
  const resultado = Number(valor)
  return Number.isFinite(resultado) ? resultado : 0
}

function dinero(valor) {
  return numero(valor).toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
  })
}

function fecha(valor) {
  if (!valor) return '—'

  const fechaObjeto = new Date(`${valor}`.includes('T') ? valor : `${valor}T00:00:00`)

  if (Number.isNaN(fechaObjeto.getTime())) return valor

  return fechaObjeto.toLocaleDateString('es-AR')
}

function nombrePropietario(usuario) {
  if (!usuario) return 'Sin propietario asignado'

  const nombre = `${usuario.first_name ?? ''} ${usuario.last_name ?? ''}`.trim()

  return nombre || usuario.username || usuario.email || 'Propietario sin nombre'
}

function nombreUnidad(unidad) {
  if (!unidad) return 'Unidad sin identificar'

  const piso = unidad.piso ?? ''
  const departamento = unidad.departamento ?? ''

  if (piso || departamento) {
    return `${piso}${departamento ? ` ${departamento}` : ''}`.trim()
  }

  return unidad.nombre || unidad.identificacion || `Unidad ${unidad.id ?? ''}`
}

function periodoLiquidacion(liquidacion) {
  if (!liquidacion) return '—'

  const meses = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
  ]

  const mes = Number(liquidacion.mes)

  if (mes >= 1 && mes <= 12) {
    return `${meses[mes - 1]} ${liquidacion.anio ?? ''}`.trim()
  }

  return liquidacion.periodo || `${liquidacion.anio ?? ''}`
}

function estadoLegible(estado) {
  if (!estado) return 'Sin estado'

  return `${estado}`
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .toLowerCase()
    .replace(/^\p{L}/u, (letra) => letra.toUpperCase())
}

function esPagoConfirmado(pago) {
  const estado = `${pago?.estado ?? ''}`.toLowerCase()
  return ['confirmado', 'aprobado', 'acreditado', 'pagado'].includes(estado)
}

function importeGasto(gasto) {
  return numero(gasto.monto ?? gasto.importe ?? gasto.total)
}

function importePago(pago) {
  return numero(pago.monto ?? pago.importe ?? pago.total)
}

function importeLiquidacion(liquidacion) {
  return numero(
    liquidacion.monto_total ??
    liquidacion.total ??
    liquidacion.total_a_pagar ??
    liquidacion.importe
  )
}

function AdminConsorciosSection({ onNavigate }) {
  const { accessToken } = useAuth()

  const [consorcios, setConsorcios] = useState([])
  const [unidades, setUnidades] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [gastos, setGastos] = useState([])
  const [liquidaciones, setLiquidaciones] = useState([])
  const [pagos, setPagos] = useState([])

  const [formulario, setFormulario] = useState(formularioInicial)
  const [editando, setEditando] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const cargarDatos = useCallback(async () => {
    setCargando(true)
    setError('')

    try {
      const [
        respuestaConsorcios,
        respuestaUnidades,
        respuestaUsuarios,
        respuestaGastos,
        respuestaLiquidaciones,
        respuestaPagos,
      ] = await Promise.all([
        obtenerConsorcios(accessToken),
        obtenerUnidades(accessToken),
        obtenerUsuarios(accessToken),
        obtenerGastos(accessToken),
        obtenerLiquidaciones(accessToken),
        obtenerPagos(accessToken),
      ])

      setConsorcios(listaDe(respuestaConsorcios))
      setUnidades(listaDe(respuestaUnidades))
      setUsuarios(listaDe(respuestaUsuarios))
      setGastos(listaDe(respuestaGastos))
      setLiquidaciones(listaDe(respuestaLiquidaciones))
      setPagos(listaDe(respuestaPagos))
    } catch (err) {
      setError(err.message || 'No se pudo cargar toda la información de los consorcios.')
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

  function iniciarEdicion(consorcio) {
    setEditando(consorcio.id)
    setFormulario({
      nombre: consorcio.nombre ?? '',
      direccion: consorcio.direccion ?? '',
      cuit: consorcio.cuit ?? '',
    })
    setMensaje('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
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
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo guardar el consorcio.')
    } finally {
      setGuardando(false)
    }
  }

  async function borrarConsorcio(consorcio) {
    const confirmar = window.confirm(
      `¿Querés eliminar el consorcio "${consorcio.nombre}"? Esta acción también puede afectar sus unidades relacionadas.`
    )

    if (!confirmar) return

    setError('')
    setMensaje('')

    try {
      await eliminarConsorcio(accessToken, consorcio.id)
      setMensaje('El consorcio se eliminó correctamente.')

      if (editando === consorcio.id) cancelarEdicion()

      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el consorcio.')
    }
  }

  const consorciosFiltrados = useMemo(() => {
    const textoBusqueda = busqueda.toLowerCase().trim()

    return consorcios.filter((consorcio) => {
      const texto = `${consorcio.nombre ?? ''} ${consorcio.direccion ?? ''} ${consorcio.cuit ?? ''}`
      return texto.toLowerCase().includes(textoBusqueda)
    })
  }, [consorcios, busqueda])

  function obtenerDatosConsorcio(consorcio) {
    const idConsorcio = obtenerId(consorcio.id)

    const unidadesConsorcio = unidades.filter(
      (unidad) => obtenerId(unidad.consorcio) === idConsorcio
    )

    const gastosConsorcio = gastos.filter(
      (gasto) => obtenerId(gasto.consorcio) === idConsorcio
    )

    const liquidacionesConsorcio = liquidaciones.filter(
      (liquidacion) => obtenerId(liquidacion.consorcio) === idConsorcio
    )

    const idsLiquidaciones = liquidacionesConsorcio.map(
      (liquidacion) => obtenerId(liquidacion.id)
    )

    const pagosConsorcio = pagos.filter(
      (pago) => idsLiquidaciones.includes(obtenerId(pago.liquidacion))
    )

    const totalCoeficientes = unidadesConsorcio.reduce(
      (total, unidad) => total + numero(unidad.porcentaje_fiscal ?? unidad.coeficiente),
      0
    )

    const totalGastos = gastosConsorcio.reduce(
      (total, gasto) => total + importeGasto(gasto),
      0
    )

    const totalRecaudado = pagosConsorcio
      .filter(esPagoConfirmado)
      .reduce((total, pago) => total + importePago(pago), 0)

    const totalPendiente = pagosConsorcio
      .filter((pago) => !esPagoConfirmado(pago))
      .reduce((total, pago) => total + importePago(pago), 0)

    return {
      unidades: unidadesConsorcio,
      gastos: gastosConsorcio,
      liquidaciones: liquidacionesConsorcio,
      pagos: pagosConsorcio,
      totalCoeficientes,
      totalGastos,
      totalRecaudado,
      totalPendiente,
    }
  }

  function buscarPropietario(unidad) {
    const idPropietario = obtenerId(unidad.propietario)

    return usuarios.find((usuario) => usuario.id === idPropietario)
  }

  function buscarUnidad(idUnidad) {
    return unidades.find((unidad) => unidad.id === obtenerId(idUnidad))
  }

  function buscarLiquidacion(idLiquidacion, liquidacionesDelConsorcio) {
    return liquidacionesDelConsorcio.find(
      (liquidacion) => liquidacion.id === obtenerId(idLiquidacion)
    )
  }

  function nombreUnidadDePago(pago, unidadesDelConsorcio) {
    const idUnidad = obtenerId(pago.unidad)
    const unidad = unidadesDelConsorcio.find((item) => item.id === idUnidad)

    return unidad ? nombreUnidad(unidad) : 'Unidad no identificada'
  }

  function nombrePropietarioDePago(pago, unidadesDelConsorcio) {
    const idUnidad = obtenerId(pago.unidad)
    const unidad = unidadesDelConsorcio.find((item) => item.id === idUnidad)

    return unidad ? nombrePropietario(buscarPropietario(unidad)) : '—'
  }

  function detalleDistribucion(liquidacion, unidadesDelConsorcio) {
    const detalles = Array.isArray(liquidacion.detalles)
      ? liquidacion.detalles
      : []

    return detalles.map((detalle) => {
      const unidad = unidadesDelConsorcio.find(
        (item) => item.id === obtenerId(detalle.unidad)
      )

      return {
        ...detalle,
        unidadTexto: unidad ? nombreUnidad(unidad) : 'Unidad no identificada',
        propietarioTexto: unidad
          ? nombrePropietario(buscarPropietario(unidad))
          : '—',
      }
    })
  }

  return (
    <section className="management-section consorcios-integral">
      <div className="management-heading">
        <div>
          <span className="management-eyebrow">ADMINISTRACIÓN GENERAL</span>
          <h1>Consorcios</h1>
          <p>
            Consultá la información, los movimientos y la actividad de cada
            consorcio desde una sola pantalla.
          </p>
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
            <button
              className="management-button"
              type="submit"
              disabled={guardando}
            >
              {guardando
                ? 'Guardando...'
                : editando
                  ? 'Guardar cambios'
                  : 'Registrar consorcio'}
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

      {error && (
        <p className="management-alert management-alert-error">{error}</p>
      )}

      {mensaje && (
        <p className="management-alert management-alert-success">{mensaje}</p>
      )}

      <div className="management-list-heading">
        <div>
          <h2>Información de los consorcios</h2>
          <p>
            Cada edificio muestra sus unidades, gastos, liquidaciones y pagos.
          </p>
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
        <p className="management-empty">Cargando información de los consorcios...</p>
      ) : consorciosFiltrados.length === 0 ? (
        <p className="management-empty">
          {consorcios.length === 0
            ? 'Todavía no registraste ningún consorcio.'
            : 'No hay resultados para esa búsqueda.'}
        </p>
      ) : (
        <div className="consorcios-integral-list">
          {consorciosFiltrados.map((consorcio) => {
            const datos = obtenerDatosConsorcio(consorcio)

            return (
              <article className="consorcio-integral-card" key={consorcio.id}>
                <header className="consorcio-integral-header">
                  <div>
                    <span className="management-eyebrow">CONSORCIO</span>
                    <h2>{consorcio.nombre}</h2>
                    <p>{consorcio.direccion}</p>
                    <span>CUIT: {consorcio.cuit}</span>
                  </div>

                  <div className="consorcio-integral-actions">
                    <button
                      type="button"
                      className="management-button management-button-secondary"
                      onClick={() => iniciarEdicion(consorcio)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="management-button management-button-secondary management-delete"
                      onClick={() => borrarConsorcio(consorcio)}
                    >
                      Eliminar
                    </button>
                  </div>
                </header>

                <div className="consorcio-resumen-grid">
                  <article>
                    <span>Unidades</span>
                    <strong>{datos.unidades.length}</strong>
                  </article>
                  <article>
                    <span>Coeficientes distribuidos</span>
                    <strong>{datos.totalCoeficientes.toFixed(2)}%</strong>
                    <small className={
                      Math.abs(datos.totalCoeficientes - 100) < 0.01
                        ? 'consorcio-valor-ok'
                        : 'consorcio-valor-alerta'
                    }>
                      {Math.abs(datos.totalCoeficientes - 100) < 0.01
                        ? 'Distribución completa'
                        : 'Revisar distribución'}
                    </small>
                  </article>
                  <article>
                    <span>Gastos registrados</span>
                    <strong>{dinero(datos.totalGastos)}</strong>
                  </article>
                  <article>
                    <span>Recaudación confirmada</span>
                    <strong>{dinero(datos.totalRecaudado)}</strong>
                  </article>
                </div>

                <section className="consorcio-integral-section">
                  <div className="consorcio-integral-section-heading">
                    <div>
                      <h3>Unidades y propietarios</h3>
                      <p>Porcentaje de participación de cada unidad.</p>
                    </div>
                    <span>{datos.unidades.length} unidades</span>
                  </div>

                  {datos.unidades.length === 0 ? (
                    <p className="management-empty">
                      Este consorcio todavía no tiene unidades registradas.
                    </p>
                  ) : (
                    <div className="consorcio-tabla-scroll">
                      <table className="consorcio-tabla">
                        <thead>
                          <tr>
                            <th>Unidad</th>
                            <th>Propietario</th>
                            <th>Porcentaje</th>
                          </tr>
                        </thead>
                        <tbody>
                          {datos.unidades.map((unidad) => (
                            <tr key={unidad.id}>
                              <td>{nombreUnidad(unidad)}</td>
                              <td>{nombrePropietario(buscarPropietario(unidad))}</td>
                              <td>
                                {numero(
                                  unidad.porcentaje_fiscal ?? unidad.coeficiente
                                ).toFixed(2)}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr>
                            <td colSpan="2">Total de coeficientes</td>
                            <td>{datos.totalCoeficientes.toFixed(2)}%</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </section>

                <section className="consorcio-integral-section">
                  <div className="consorcio-integral-section-heading">
                    <div>
                      <h3>Gastos del consorcio</h3>
                      <p>Detalle de los gastos registrados para este edificio.</p>
                    </div>
                    <strong>{dinero(datos.totalGastos)}</strong>
                  </div>

                  {datos.gastos.length === 0 ? (
                    <p className="management-empty">
                      No hay gastos registrados para este consorcio.
                    </p>
                  ) : (
                    <div className="consorcio-tabla-scroll">
                      <table className="consorcio-tabla">
                        <thead>
                          <tr>
                            <th>Fecha</th>
                            <th>Concepto</th>
                            <th>Categoría</th>
                            <th>Importe</th>
                          </tr>
                        </thead>
                        <tbody>
                          {datos.gastos.map((gasto) => (
                            <tr key={gasto.id}>
                              <td>{fecha(gasto.fecha)}</td>
                              <td>{gasto.descripcion || gasto.concepto || 'Gasto registrado'}</td>
                              <td>
                                {gasto.categoria_nombre ||
                                  gasto.categoria?.nombre ||
                                  gasto.categoria ||
                                  '—'}
                              </td>
                              <td>{dinero(importeGasto(gasto))}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr>
                            <td colSpan="3">Total de gastos</td>
                            <td>{dinero(datos.totalGastos)}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </section>

                <section className="consorcio-integral-section">
                  <div className="consorcio-integral-section-heading">
                    <div>
                      <h3>Liquidaciones y distribución</h3>
                      <p>
                        Períodos liquidados y detalle de los importes asignados
                        a cada unidad.
                      </p>
                    </div>
                    <span>{datos.liquidaciones.length} liquidaciones</span>
                  </div>

                  {datos.liquidaciones.length === 0 ? (
                    <p className="management-empty">
                      Todavía no hay liquidaciones para este consorcio.
                    </p>
                  ) : (
                    datos.liquidaciones.map((liquidacion) => {
                      const detalles = detalleDistribucion(
                        liquidacion,
                        datos.unidades
                      )

                      return (
                        <div
                          className="consorcio-liquidacion"
                          key={liquidacion.id}
                        >
                          <div className="consorcio-liquidacion-heading">
                            <div>
                              <strong>{periodoLiquidacion(liquidacion)}</strong>
                              <span>
                                Estado: {estadoLegible(liquidacion.estado)}
                              </span>
                            </div>
                            <strong>{dinero(importeLiquidacion(liquidacion))}</strong>
                          </div>

                          {detalles.length > 0 ? (
                            <div className="consorcio-tabla-scroll">
                              <table className="consorcio-tabla">
                                <thead>
                                  <tr>
                                    <th>Unidad</th>
                                    <th>Propietario</th>
                                    <th>Gastos del período</th>
                                    <th>Saldo anterior</th>
                                    <th>Saldo a pagar</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {detalles.map((detalle, indice) => (
                                    <tr key={detalle.id ?? `${liquidacion.id}-${indice}`}>
                                      <td>{detalle.unidadTexto}</td>
                                      <td>{detalle.propietarioTexto}</td>
                                      <td>{dinero(
                                        detalle.cargo_periodo ??
                                        detalle.total_a_pagar ??
                                        0
                                      )}</td>
                                      <td>{dinero(
                                        detalle.saldo_anterior ??
                                        detalle.saldo_a_favor ??
                                        0
                                      )}</td>
                                      <td>{dinero(
                                        detalle.total_a_pagar ??
                                        detalle.total_adeudado ??
                                        0
                                      )}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <p className="management-empty">
                              Esta liquidación todavía no tiene un detalle de
                              distribución disponible.
                            </p>
                          )}
                        </div>
                      )
                    })
                  )}
                </section>

                <section className="consorcio-integral-section">
                  <div className="consorcio-integral-section-heading">
                    <div>
                      <h3>Recaudación y pagos</h3>
                      <p>Movimientos asociados a las liquidaciones de este consorcio.</p>
                    </div>
                  </div>

                  <div className="consorcio-pagos-resumen">
                    <article>
                      <span>Pagos confirmados</span>
                      <strong>{dinero(datos.totalRecaudado)}</strong>
                    </article>
                    <article>
                      <span>Pagos pendientes o sin confirmar</span>
                      <strong>{dinero(datos.totalPendiente)}</strong>
                    </article>
                  </div>

                  {datos.pagos.length === 0 ? (
                    <p className="management-empty">
                      Todavía no hay pagos asociados a las liquidaciones de este consorcio.
                    </p>
                  ) : (
                    <div className="consorcio-tabla-scroll">
                      <table className="consorcio-tabla">
                        <thead>
                          <tr>
                            <th>Fecha</th>
                            <th>Unidad</th>
                            <th>Propietario</th>
                            <th>Período</th>
                            <th>Medio de pago</th>
                            <th>Importe</th>
                            <th>Estado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {datos.pagos.map((pago) => {
                            const liquidacion = buscarLiquidacion(
                              pago.liquidacion,
                              datos.liquidaciones
                            )

                            return (
                              <tr key={pago.id}>
                                <td>{fecha(pago.fecha)}</td>
                                <td>{nombreUnidadDePago(pago, datos.unidades)}</td>
                                <td>{nombrePropietarioDePago(pago, datos.unidades)}</td>
                                <td>{periodoLiquidacion(liquidacion)}</td>
                                <td>{estadoLegible(pago.medio_pago || pago.metodo_pago)}</td>
                                <td>{dinero(importePago(pago))}</td>
                                <td>
                                  <span className={
                                    esPagoConfirmado(pago)
                                      ? 'consorcio-estado-confirmado'
                                      : 'consorcio-estado-pendiente'
                                  }>
                                    {estadoLegible(pago.estado)}
                                  </span>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="consorcio-integral-section consorcio-accesos-section">
                  <div className="consorcio-integral-section-heading">
                    <div>
                      <h3>Accesos administrativos</h3>
                      <p>Ingresá directamente a los módulos de gestión.</p>
                    </div>
                  </div>

                  <div className="consorcio-accesos-grid">
                    {accesosAdministrativos.map((acceso) => (
                      <button
                        type="button"
                        key={acceso.id}
                        className="consorcio-acceso"
                        onClick={() => onNavigate?.(acceso.id)}
                        disabled={!onNavigate}
                      >
                        <span aria-hidden="true">{acceso.icono}</span>
                        {acceso.nombre}
                      </button>
                    ))}
                  </div>
                </section>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default AdminConsorciosSection
