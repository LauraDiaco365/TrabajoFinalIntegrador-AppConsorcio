
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  obtenerConsorcios,
  obtenerUnidades,
  obtenerUsuarios,
  obtenerGastos,
  crearGasto,
  obtenerLiquidaciones,
  crearLiquidacion,
  actualizarLiquidacion,
  cerrarLiquidacion,
  obtenerPagos,
} from '../services/api'
import AdminPaymentSection from './AdminPaymentSection'
import './AdminEconomySection.css'

function listaDe(data) {
  return Array.isArray(data) ? data : (data?.results ?? [])
}

function obtenerId(valor) {
  return valor && typeof valor === 'object' ? valor.id : valor
}

function importe(valor) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(Number(valor) || 0)
}

function fechaCierre(mes, anio) {
  return new Date(Number(anio), Number(mes), 0)
}

function formatoFecha(fecha) {
  return fecha.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function formatoPeriodo(mes, anio) {
  return new Date(Number(anio), Number(mes) - 1, 1).toLocaleDateString(
    'es-AR',
    { month: 'long', year: 'numeric' },
  )
}

function nombreCompleto(usuario) {
  if (!usuario) return 'Propietario sin asignar'

  const nombre = [usuario.first_name, usuario.last_name]
    .filter(Boolean)
    .join(' ')
    .trim()

  return nombre || usuario.username || usuario.email || `Usuario ${usuario.id}`
}

function AdminEconomySection() {
  const { accessToken } = useAuth()

  const [pestana, setPestana] = useState('gastos')
  const [consorcios, setConsorcios] = useState([])
  const [unidades, setUnidades] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [gastos, setGastos] = useState([])
  const [liquidaciones, setLiquidaciones] = useState([])
  const [pagos, setPagos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todas')
  const [liquidacionEditando, setLiquidacionEditando] = useState(null)

  const [gasto, setGasto] = useState({
    consorcio: '',
    descripcion: '',
    monto: '',
    fecha: new Date().toISOString().slice(0, 10),
    tipo: 'ordinario',
  })

  const [liquidacion, setLiquidacion] = useState({
    consorcio: '',
    mes: String(new Date().getMonth() + 1),
    anio: String(new Date().getFullYear()),
  })

  const [datosEdicion, setDatosEdicion] = useState({
    mes: '',
    anio: '',
  })

  const cargarDatos = useCallback(async () => {
    if (!accessToken) {
      setCargando(false)
      return
    }

    setCargando(true)
    setError('')

    try {
      const [
        consorciosData,
        unidadesData,
        usuariosData,
        gastosData,
        liquidacionesData,
        pagosData,
      ] = await Promise.all([
        obtenerConsorcios(accessToken),
        obtenerUnidades(accessToken),
        obtenerUsuarios(accessToken),
        obtenerGastos(accessToken),
        obtenerLiquidaciones(accessToken),
        obtenerPagos(accessToken),
      ])

      setConsorcios(listaDe(consorciosData))
      setUnidades(listaDe(unidadesData))
      setUsuarios(listaDe(usuariosData))
      setGastos(listaDe(gastosData))
      setLiquidaciones(listaDe(liquidacionesData))
      setPagos(listaDe(pagosData))
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los datos económicos.')
    } finally {
      setCargando(false)
    }
  }, [accessToken])

  useEffect(() => {
    cargarDatos()
  }, [cargarDatos])

  function nombreConsorcio(id) {
    return (
      consorcios.find((item) => Number(item.id) === Number(obtenerId(id)))
        ?.nombre ?? `Consorcio ${obtenerId(id)}`
    )
  }

  function buscarUnidad(id) {
    return unidades.find(
      (item) => Number(item.id) === Number(obtenerId(id)),
    )
  }

  function nombreUnidad(id) {
    const unidad = buscarUnidad(id)

    if (!unidad) return `Unidad ${obtenerId(id)}`

    return `Piso ${unidad.piso} · Departamento ${unidad.departamento}`
  }

  function nombrePropietario(id) {
    const unidad = buscarUnidad(id)
    if (!unidad) return 'Propietario sin asignar'

    const propietarioId = obtenerId(unidad.propietario)
    const propietario = usuarios.find(
      (item) => Number(item.id) === Number(propietarioId),
    )

    return nombreCompleto(propietario)
  }

  function unidadesDelConsorcioPorId(consorcioId) {
    return unidades.filter(
      (unidad) =>
        Number(obtenerId(unidad.consorcio)) === Number(obtenerId(consorcioId)),
    )
  }

  function totalEstimado(item) {
    const periodo = `${item.anio}-${String(item.mes).padStart(2, '0')}`

    return gastos
      .filter((gastoItem) => {
        const correspondeAlPeriodo =
          Number(obtenerId(gastoItem.consorcio)) ===
            Number(obtenerId(item.consorcio)) &&
          gastoItem.fecha?.startsWith(periodo)

        const disponibleParaLiquidacion =
          gastoItem.liquidacion == null ||
          Number(obtenerId(gastoItem.liquidacion)) === Number(item.id)

        return correspondeAlPeriodo && disponibleParaLiquidacion
      })
      .reduce((total, gastoItem) => total + Number(gastoItem.monto || 0), 0)
  }

  function pagosConfirmados(item) {
    return pagos.filter(
      (pago) =>
        Number(obtenerId(pago.liquidacion)) === Number(item.id) &&
        String(pago.estado).toLowerCase() === 'confirmado',
    )
  }

  function totalRecaudado(item) {
    return pagosConfirmados(item).reduce(
      (total, pago) => total + Number(pago.monto || 0),
      0,
    )
  }

  function totalCreditoATrasladar(item) {
    if (item.estado !== 'cerrada' || !Array.isArray(item.detalles)) return 0

    return item.detalles.reduce(
      (total, detalle) => total + Number(detalle.credito_restante || 0),
      0,
    )
  }

  function totalSaldoPendiente(item) {
    if (item.estado === 'cerrada' && Array.isArray(item.detalles)) {
      return item.detalles.reduce(
        (total, detalle) => total + Number(detalle.saldo_pendiente || 0),
        0,
      )
    }

    const unidadesDelItem = unidadesDelConsorcioPorId(item.consorcio)
    const total = totalEstimado(item)

    return unidadesDelItem.reduce((acumulado, unidad) => {
      const cargo =
        total * (Number(unidad.porcentaje_fiscal || 0) / 100)

      const pagosUnidad = pagosConfirmados(item)
        .filter(
          (pago) => Number(obtenerId(pago.unidad)) === Number(unidad.id),
        )
        .reduce((suma, pago) => suma + Number(pago.monto || 0), 0)

      return acumulado + Math.max(cargo - pagosUnidad, 0)
    }, 0)
  }

  function propietariosDelConsorcio(item) {
    const unidadesDelItem = unidadesDelConsorcioPorId(item.consorcio)

    if (unidadesDelItem.length === 0) return 'Sin unidades registradas'

    return unidadesDelItem
      .map((unidad) => {
        const unidadTexto = `Piso ${unidad.piso} · Depto. ${unidad.departamento}`
        const propietario = nombrePropietario(unidad.id)
        return `${unidadTexto}: ${propietario}`
      })
      .join(' | ')
  }

  const unidadesDelConsorcio = useMemo(
    () =>
      unidades.filter(
        (unidad) =>
          Number(obtenerId(unidad.consorcio)) ===
          Number(liquidacion.consorcio),
      ),
    [unidades, liquidacion.consorcio],
  )

  const porcentajeTotal = unidadesDelConsorcio.reduce(
    (total, unidad) => total + Number(unidad.porcentaje_fiscal || 0),
    0,
  )

  const liquidacionYaExiste = liquidaciones.some(
    (item) =>
      Number(obtenerId(item.consorcio)) === Number(liquidacion.consorcio) &&
      Number(item.mes) === Number(liquidacion.mes) &&
      Number(item.anio) === Number(liquidacion.anio),
  )

  const liquidacionesFiltradas = liquidaciones.filter((item) => {
    if (filtroEstado === 'abiertas') return item.estado === 'abierta'
    if (filtroEstado === 'cerradas') return item.estado === 'cerrada'
    return true
  })

  async function guardarGasto(event) {
    event.preventDefault()
    setError('')
    setMensaje('')
    setGuardando(true)

    try {
      await crearGasto(accessToken, {
        ...gasto,
        consorcio: Number(gasto.consorcio),
        monto: gasto.monto,
      })

      setMensaje('El gasto se registró correctamente.')
      setGasto((actual) => ({
        ...actual,
        descripcion: '',
        monto: '',
      }))
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo registrar el gasto.')
    } finally {
      setGuardando(false)
    }
  }

  async function guardarLiquidacion(event) {
    event.preventDefault()
    setError('')
    setMensaje('')

    if (liquidacionYaExiste) {
      setError(
        'Ya existe una liquidación para ese consorcio y período. No se puede generar otra.',
      )
      return
    }

    if (Math.abs(porcentajeTotal - 100) > 0.001) {
      setError(
        `Los porcentajes fiscales suman ${porcentajeTotal.toFixed(2)}%. Deben sumar 100% para generar la liquidación.`,
      )
      return
    }

    setGuardando(true)

    try {
      await crearLiquidacion(accessToken, {
        consorcio: Number(liquidacion.consorcio),
        mes: Number(liquidacion.mes),
        anio: Number(liquidacion.anio),
      })

      setMensaje(
        'La liquidación se creó correctamente. Ahora podés revisarla y cerrarla.',
      )
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo crear la liquidación.')
    } finally {
      setGuardando(false)
    }
  }

  function iniciarEdicion(item) {
    if (item.estado !== 'abierta') return

    setLiquidacionEditando(item)
    setDatosEdicion({
      mes: String(item.mes),
      anio: String(item.anio),
    })
    setError('')
    setMensaje('')
  }

  function cancelarEdicion() {
    setLiquidacionEditando(null)
    setDatosEdicion({ mes: '', anio: '' })
  }

  async function guardarEdicion(event) {
    event.preventDefault()
    if (!liquidacionEditando) return

    const existeOtra = liquidaciones.some(
      (item) =>
        Number(item.id) !== Number(liquidacionEditando.id) &&
        Number(obtenerId(item.consorcio)) ===
          Number(obtenerId(liquidacionEditando.consorcio)) &&
        Number(item.mes) === Number(datosEdicion.mes) &&
        Number(item.anio) === Number(datosEdicion.anio),
    )

    if (existeOtra) {
      setError('Ya existe otra liquidación para ese consorcio y período.')
      return
    }

    setError('')
    setMensaje('')
    setGuardando(true)

    try {
      await actualizarLiquidacion(accessToken, liquidacionEditando.id, {
        mes: Number(datosEdicion.mes),
        anio: Number(datosEdicion.anio),
      })

      setMensaje('La liquidación abierta se modificó correctamente.')
      cancelarEdicion()
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo modificar la liquidación.')
    } finally {
      setGuardando(false)
    }
  }

  async function gestionarCierre(item) {
    const confirmar = window.confirm(
      `¿Querés cerrar la liquidación ${formatoPeriodo(item.mes, item.anio)}? Una vez cerrada no se podrá modificar.`,
    )

    if (!confirmar) return

    setError('')
    setMensaje('')
    setGuardando(true)

    try {
      await cerrarLiquidacion(accessToken, item.id)
      setMensaje(
        `La liquidación de ${formatoPeriodo(item.mes, item.anio)} se cerró correctamente.`,
      )
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se pudo cerrar la liquidación.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <section className="management-section economy-section">
      <div className="management-heading">
        <div>
          <span className="management-eyebrow">
            ADMINISTRACIÓN DEL EDIFICIO
          </span>
          <h1>Economía</h1>
          <p>Registrá gastos, generá liquidaciones y administrá los pagos.</p>
        </div>
      </div>

      <nav className="economy-tabs" aria-label="Secciones de economía">
        <button
          type="button"
          className={pestana === 'gastos' ? 'active' : ''}
          onClick={() => setPestana('gastos')}
        >
          Gastos
        </button>

        <button
          type="button"
          className={pestana === 'liquidaciones' ? 'active' : ''}
          onClick={() => setPestana('liquidaciones')}
        >
          Liquidaciones
        </button>

        <button
          type="button"
          className={pestana === 'pagos' ? 'active' : ''}
          onClick={() => setPestana('pagos')}
        >
          Pagos
        </button>
      </nav>

      {error && (
        <p className="management-alert management-alert-error" role="alert">
          {error}
        </p>
      )}

      {mensaje && (
        <p className="management-alert management-alert-success" role="status">
          {mensaje}
        </p>
      )}

      {pestana === 'pagos' ? (
        <AdminPaymentSection />
      ) : cargando ? (
        <p className="management-empty">Cargando información económica...</p>
      ) : pestana === 'gastos' ? (
        <>
          <div className="management-panel">
            <div className="management-panel-heading">
              <div>
                <h2>Registrar un gasto</h2>
                <p>
                  Ingresá los gastos del consorcio que se incluirán en la
                  liquidación del período.
                </p>
              </div>
            </div>

            {consorcios.length === 0 ? (
              <p className="management-empty">
                Primero necesitás registrar un consorcio.
              </p>
            ) : (
              <form className="management-form" onSubmit={guardarGasto}>
                <label>
                  Consorcio
                  <select
                    value={gasto.consorcio}
                    onChange={(event) =>
                      setGasto({ ...gasto, consorcio: event.target.value })
                    }
                    required
                  >
                    <option value="">Seleccioná un consorcio</option>
                    {consorcios.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nombre}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Descripción
                  <input
                    value={gasto.descripcion}
                    onChange={(event) =>
                      setGasto({ ...gasto, descripcion: event.target.value })
                    }
                    maxLength="200"
                    placeholder="Ej. Limpieza de espacios comunes"
                    required
                  />
                </label>

                <label>
                  Importe
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={gasto.monto}
                    onChange={(event) =>
                      setGasto({ ...gasto, monto: event.target.value })
                    }
                    placeholder="Ej. 150000"
                    required
                  />
                </label>

                <label>
                  Fecha
                  <input
                    type="date"
                    value={gasto.fecha}
                    onChange={(event) =>
                      setGasto({ ...gasto, fecha: event.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Tipo de gasto
                  <select
                    value={gasto.tipo}
                    onChange={(event) =>
                      setGasto({ ...gasto, tipo: event.target.value })
                    }
                  >
                    <option value="ordinario">Ordinario</option>
                    <option value="extraordinario">Extraordinario</option>
                  </select>
                </label>

                <div className="management-form-actions">
                  <button
                    className="management-button"
                    type="submit"
                    disabled={guardando}
                  >
                    {guardando ? 'Guardando...' : 'Registrar gasto'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="management-list-heading">
            <div>
              <h2>Gastos registrados</h2>
              <p>
                Los gastos del período se tomarán al generar su liquidación.
              </p>
            </div>

            <button
              type="button"
              className="economy-refresh"
              onClick={cargarDatos}
            >
              Actualizar
            </button>
          </div>

          {gastos.length === 0 ? (
            <p className="management-empty">
              Todavía no hay gastos registrados.
            </p>
          ) : (
            <div className="economy-table-wrap">
              <table className="economy-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Consorcio</th>
                    <th>Descripción</th>
                    <th>Tipo</th>
                    <th>Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {gastos.map((item) => (
                    <tr key={item.id}>
                      <td>{item.fecha}</td>
                      <td>{nombreConsorcio(item.consorcio)}</td>
                      <td>{item.descripcion}</td>
                      <td>
                        {item.tipo === 'extraordinario'
                          ? 'Extraordinario'
                          : 'Ordinario'}
                      </td>
                      <td>{importe(item.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="management-panel">
            <div className="management-panel-heading">
              <div>
                <h2>Generar liquidación</h2>
                <p>Elegí el consorcio y el período que querés liquidar.</p>
              </div>
            </div>

            {consorcios.length === 0 ? (
              <p className="management-empty">
                Primero necesitás registrar un consorcio.
              </p>
            ) : (
              <form className="management-form" onSubmit={guardarLiquidacion}>
                <label>
                  Consorcio
                  <select
                    value={liquidacion.consorcio}
                    onChange={(event) =>
                      setLiquidacion({
                        ...liquidacion,
                        consorcio: event.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Seleccioná un consorcio</option>
                    {consorcios.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nombre}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Mes
                  <select
                    value={liquidacion.mes}
                    onChange={(event) =>
                      setLiquidacion({
                        ...liquidacion,
                        mes: event.target.value,
                      })
                    }
                    required
                  >
                    {Array.from({ length: 12 }, (_, index) => (
                      <option key={index + 1} value={index + 1}>
                        {new Date(2000, index, 1).toLocaleDateString('es-AR', {
                          month: 'long',
                        })}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Año
                  <input
                    type="number"
                    min="2000"
                    max="2100"
                    value={liquidacion.anio}
                    onChange={(event) =>
                      setLiquidacion({
                        ...liquidacion,
                        anio: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                {liquidacion.consorcio && (
                  <div className="economy-percentage-info">
                    <strong>Porcentajes fiscales del consorcio</strong>
                    <span>
                      {unidadesDelConsorcio.length} unidades · Total:{' '}
                      {porcentajeTotal.toFixed(2)}%
                    </span>
                    <span>
                      {Math.abs(porcentajeTotal - 100) < 0.001
                        ? 'Los porcentajes están completos.'
                        : 'Los porcentajes deben sumar 100% para generar la liquidación.'}
                    </span>
                  </div>
                )}

                {liquidacionYaExiste && (
                  <div
                    className="management-alert management-alert-error"
                    role="alert"
                  >
                    Ya existe una liquidación para el consorcio y período
                    seleccionados.
                  </div>
                )}

                <div className="management-form-actions">
                  <button
                    className="management-button"
                    type="submit"
                    disabled={
                      guardando ||
                      !liquidacion.consorcio ||
                      liquidacionYaExiste
                    }
                  >
                    {guardando ? 'Procesando...' : 'Generar liquidación'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {liquidacionEditando && (
            <div className="management-panel">
              <div className="management-panel-heading">
                <div>
                  <h2>Modificar liquidación abierta</h2>
                  <p>
                    {nombreConsorcio(liquidacionEditando.consorcio)}. Solo se
                    puede corregir el período mientras siga abierta.
                  </p>
                </div>
              </div>

              <form className="management-form" onSubmit={guardarEdicion}>
                <label>
                  Mes
                  <select
                    value={datosEdicion.mes}
                    onChange={(event) =>
                      setDatosEdicion({
                        ...datosEdicion,
                        mes: event.target.value,
                      })
                    }
                    required
                  >
                    {Array.from({ length: 12 }, (_, index) => (
                      <option key={index + 1} value={index + 1}>
                        {new Date(2000, index, 1).toLocaleDateString('es-AR', {
                          month: 'long',
                        })}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Año
                  <input
                    type="number"
                    min="2000"
                    max="2100"
                    value={datosEdicion.anio}
                    onChange={(event) =>
                      setDatosEdicion({
                        ...datosEdicion,
                        anio: event.target.value,
                      })
                    }
                    required
                  />
                </label>

                <div className="management-form-actions">
                  <button
                    className="management-button"
                    type="submit"
                    disabled={guardando}
                  >
                    {guardando ? 'Guardando...' : 'Guardar cambios'}
                  </button>
                  <button
                    className="management-button management-button-secondary"
                    type="button"
                    onClick={cancelarEdicion}
                    disabled={guardando}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="management-list-heading">
            <div>
              <h2>Liquidaciones registradas</h2>
              <p>
                Revisá los períodos y cerrá las liquidaciones cuando estén
                listas.
              </p>
              <p className="management-empty">
                Las liquidaciones deben revisarse y cerrarse manualmente. Una
                vez cerradas, sus importes y detalles quedan protegidos.
              </p>
            </div>

            <button
              type="button"
              className="economy-refresh"
              onClick={cargarDatos}
            >
              Actualizar
            </button>
          </div>

          <div className="economy-filter">
            <label>
              Estado de las liquidaciones
              <select
                value={filtroEstado}
                onChange={(event) => setFiltroEstado(event.target.value)}
              >
                <option value="todas">Todas</option>
                <option value="abiertas">Abiertas</option>
                <option value="cerradas">Cerradas</option>
              </select>
            </label>
          </div>

          {liquidacionesFiltradas.length === 0 ? (
            <p className="management-empty">
              No hay liquidaciones para el filtro seleccionado.
            </p>
          ) : (
            <div className="economy-table-wrap">
              <table className="economy-table economy-liquidations-table">
                <thead>
                  <tr>
                    <th>Consorcio</th>
                    <th>Período</th>
                    <th>Unidades y propietarios</th>
                    <th>Total liquidado</th>
                    <th>Saldo pendiente</th>
                    <th>Crédito a trasladar</th>
                    <th>Total recaudado</th>
                    <th>Estado</th>
                    <th>Fecha de cierre</th>
                    <th>Acción</th>
                  </tr>
                </thead>

                <tbody>
                  {liquidacionesFiltradas.map((item) => {
                    const fecha = fechaCierre(item.mes, item.anio)
                    const hoy = new Date()
                    hoy.setHours(0, 0, 0, 0)
                    const vencida = hoy >= fecha
                    const total =
                      item.estado === 'cerrada'
                        ? Number(item.monto_total || 0)
                        : totalEstimado(item)

                    const saldoPendiente = totalSaldoPendiente(item)
                    const credito = totalCreditoATrasladar(item)
                    const recaudado = totalRecaudado(item)

                    return (
                      <tr key={item.id}>
                        <td>{nombreConsorcio(item.consorcio)}</td>
                        <td>{formatoPeriodo(item.mes, item.anio)}</td>
                        <td className="economy-owners-cell">
                          {propietariosDelConsorcio(item)}
                        </td>
                        <td>{importe(total)}</td>
                        <td>{importe(saldoPendiente)}</td>
                        <td>{importe(credito)}</td>
                        <td>{importe(recaudado)}</td>
                        <td>
                          <span
                            className={`economy-status ${
                              item.estado === 'cerrada'
                                ? 'economy-status-closed'
                                : 'economy-status-open'
                            }`}
                          >
                            {item.estado === 'cerrada'
                              ? 'Cerrada'
                              : vencida
                                ? 'Pendiente de cierre'
                                : 'Abierta'}
                          </span>
                        </td>
                        <td>
                          {item.estado === 'cerrada'
                            ? formatoFecha(fecha)
                            : vencida
                              ? 'Vencida'
                              : 'Aún no corresponde'}
                        </td>
                        <td>
                          {item.estado === 'abierta' ? (
                            <div className="economy-row-actions">
                              <button
                                type="button"
                                className="management-button"
                                onClick={() => iniciarEdicion(item)}
                                disabled={guardando}
                              >
                                Modificar
                              </button>
                              <button
                                type="button"
                                className="management-button"
                                onClick={() => gestionarCierre(item)}
                                disabled={guardando}
                              >
                                Cerrar
                              </button>
                            </div>
                          ) : (
                            <span>Finalizada</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {liquidacionesFiltradas
            .filter(
              (item) =>
                item.estado === 'cerrada' &&
                Array.isArray(item.detalles) &&
                item.detalles.length > 0,
            )
            .map((item) => (
              <div className="management-panel" key={`detalle-${item.id}`}>
                <div className="management-panel-heading">
                  <div>
                    <h2>
                      Detalle de {nombreConsorcio(item.consorcio)} ·{' '}
                      {formatoPeriodo(item.mes, item.anio)}
                    </h2>
                    <p>
                      Distribución por unidad, propietario, deuda y crédito
                      disponible.
                    </p>
                  </div>
                </div>

                <div className="economy-table-wrap">
                  <table className="economy-table">
                    <thead>
                      <tr>
                        <th>Unidad</th>
                        <th>Propietario</th>
                        <th>Cargo del período</th>
                        <th>Saldo anterior</th>
                        <th>Saldo a favor aplicado</th>
                        <th>Total a pagar</th>
                        <th>Saldo pendiente</th>
                        <th>Crédito a trasladar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {item.detalles.map((detalle) => (
                        <tr key={detalle.id}>
                          <td>{nombreUnidad(detalle.unidad)}</td>
                          <td>{nombrePropietario(detalle.unidad)}</td>
                          <td>{importe(detalle.cargo_periodo)}</td>
                          <td>{importe(detalle.saldo_anterior)}</td>
                          <td>{importe(detalle.saldo_a_favor)}</td>
                          <td>{importe(detalle.total_a_pagar)}</td>
                          <td>{importe(detalle.saldo_pendiente)}</td>
                          <td>{importe(detalle.credito_restante)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
        </>
      )}
    </section>
  )
}

export default AdminEconomySection

