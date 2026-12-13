import { useCallback, useEffect, useMemo, useState } from "react";
import {
  obtenerPagos,
  obtenerLiquidaciones,
  obtenerUnidades,
  obtenerConsorcios,
  registrarPago,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./PaymentSection.css";

function obtenerLista(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function obtenerId(valor) {
  return typeof valor === "object" ? valor?.id : valor;
}

function formatoImporte(valor) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
  }).format(Number(valor || 0));
}

function formatoEstado(estado) {
  const nombres = {
    pendiente: "Pendiente",
    confirmado: "Confirmado",
    rechazado: "Rechazado",
  };

  return nombres[String(estado || "").toLowerCase()] || estado;
}

function PaymentSection() {
  const { accessToken } = useAuth();

  const [pagos, setPagos] = useState([]);
  const [liquidaciones, setLiquidaciones] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [consorcios, setConsorcios] = useState([]);
  const [liquidacionSeleccionada, setLiquidacionSeleccionada] = useState("");
  const [unidadSeleccionada, setUnidadSeleccionada] = useState("");
  const [monto, setMonto] = useState("");
  const [comprobante, setComprobante] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const cargarDatos = useCallback(async () => {
    if (!accessToken) return;

    setCargando(true);
    setError("");

    try {
      const [pagosData, liquidacionesData, unidadesData, consorciosData] =
        await Promise.all([
          obtenerPagos(accessToken),
          obtenerLiquidaciones(accessToken),
          obtenerUnidades(accessToken),
          obtenerConsorcios(accessToken),
        ]);

      setPagos(obtenerLista(pagosData));
      setLiquidaciones(obtenerLista(liquidacionesData));
      setUnidades(obtenerLista(unidadesData));
      setConsorcios(obtenerLista(consorciosData));
    } catch (err) {
      setError(err.message || "No se pudo cargar la información de pagos.");
    } finally {
      setCargando(false);
    }
  }, [accessToken]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const unidadesPorId = useMemo(
    () => new Map(unidades.map((unidad) => [String(unidad.id), unidad])),
    [unidades],
  );

  const consorciosPorId = useMemo(
    () =>
      new Map(consorcios.map((consorcio) => [String(consorcio.id), consorcio])),
    [consorcios],
  );

  const opcionesLiquidacion = useMemo(() => {
    return liquidaciones.flatMap((liquidacion) => {
      const estado = String(liquidacion.estado || "").toLowerCase();

      if (estado !== "cerrada" && estado !== "cerrado") return [];

      return (liquidacion.detalles || [])
        .map((detalle) => {
          const unidadId = obtenerId(detalle.unidad);
          const unidad = unidadesPorId.get(String(unidadId));

          return {
            liquidacionId: liquidacion.id,
            unidadId,
            periodo: `${liquidacion.mes}/${liquidacion.anio}`,
            departamento: unidad
              ? `Piso ${unidad.piso} · Departamento ${unidad.departamento}`
              : `Unidad ${unidadId}`,
          };
        })
        .filter((opcion) => opcion.unidadId != null);
    });
  }, [liquidaciones, unidadesPorId]);

  const opcionesUnidades = opcionesLiquidacion.filter(
    (opcion) =>
      String(opcion.liquidacionId) === String(liquidacionSeleccionada),
  );

  const filasLiquidaciones = useMemo(() => {
    return liquidaciones
      .flatMap((liquidacion) => {
        const estado = String(liquidacion.estado || "").toLowerCase();

        if (estado !== "cerrada" && estado !== "cerrado") return [];

        const consorcioId = obtenerId(liquidacion.consorcio);
        const consorcio = consorciosPorId.get(String(consorcioId));

        return (liquidacion.detalles || []).map((detalle) => {
          const unidadId = obtenerId(detalle.unidad);
          const unidad = unidadesPorId.get(String(unidadId));

          return {
            id: `${liquidacion.id}-${unidadId}`,
            periodo: `${String(liquidacion.mes).padStart(2, "0")}/${liquidacion.anio}`,
            consorcio: consorcio?.nombre || `Consorcio ${consorcioId}`,
            unidad: unidad
              ? `Piso ${unidad.piso} · Departamento ${unidad.departamento}`
              : `Unidad ${unidadId}`,
            total: detalle.total_a_pagar,
            pagado: detalle.monto_pagado,
            pendiente: detalle.saldo_pendiente,
            credito: detalle.credito_restante,
          };
        });
      })
      .sort((a, b) => {
        const [mesA, anioA] = a.periodo.split("/").map(Number);
        const [mesB, anioB] = b.periodo.split("/").map(Number);
        return anioB - anioA || mesB - mesA;
      });
  }, [liquidaciones, unidadesPorId, consorciosPorId]);

  async function manejarEnvio(event) {
    event.preventDefault();
    setError("");
    setMensaje("");

    if (!liquidacionSeleccionada || !unidadSeleccionada || !monto) {
      setError("Completá la liquidación, la unidad y el importe.");
      return;
    }

    if (Number(monto) <= 0) {
      setError("El importe debe ser mayor que cero.");
      return;
    }

    const datos = new FormData();
    datos.append("liquidacion", liquidacionSeleccionada);
    datos.append("unidad", unidadSeleccionada);
    datos.append("monto", monto);

    if (comprobante) {
      datos.append("comprobante", comprobante);
    }

    setEnviando(true);

    try {
      await registrarPago(accessToken, datos);
      setMensaje("El pago fue registrado y quedó pendiente de confirmación.");
      setLiquidacionSeleccionada("");
      setUnidadSeleccionada("");
      setMonto("");
      setComprobante(null);
      event.target.reset();
      await cargarDatos();
    } catch (err) {
      setError(err.message || "No se pudo registrar el pago.");
    } finally {
      setEnviando(false);
    }
  }

  if (cargando) {
    return (
      <section className="payment-section">
        <p>Cargando tus pagos...</p>
      </section>
    );
  }

  return (
    <section className="payment-section">
      <div className="payment-heading">
        <div>
          <span className="payment-eyebrow">ECONOMÍA</span>
          <h2>Mis pagos</h2>
          <p>Consultá tus saldos y registrá nuevas transferencias.</p>
        </div>
        <button type="button" className="payment-refresh" onClick={cargarDatos}>
          Actualizar
        </button>
      </div>

      {error && (
        <p className="payment-message payment-error" role="alert">
          {error}
        </p>
      )}
      {mensaje && (
        <p className="payment-message payment-success" role="status">
          {mensaje}
        </p>
      )}

      <div className="payment-history">
        <h3>Estado de mis liquidaciones</h3>
        <p className="payment-section-description">
          Consultá cuánto corresponde pagar, los pagos confirmados y los saldos
          de cada período.
        </p>

        {filasLiquidaciones.length === 0 ? (
          <div className="payment-empty">
            <strong>No hay liquidaciones cerradas para mostrar</strong>
            <p>
              Cuando se cierre una liquidación, vas a poder consultar acá tu
              estado.
            </p>
          </div>
        ) : (
          <div className="payment-table-wrapper">
            <table className="payment-balance-table">
              <thead>
                <tr>
                  <th>Consorcio</th>
                  <th>Período</th>
                  <th>Unidad</th>
                  <th>Total a pagar</th>
                  <th>Pagado</th>
                  <th>Saldo pendiente</th>
                  <th>Saldo a favor</th>
                </tr>
              </thead>
              <tbody>
                {filasLiquidaciones.map((fila) => (
                  <tr key={fila.id}>
                    <td>{fila.consorcio}</td>
                    <td>{fila.periodo}</td>
                    <td>{fila.unidad}</td>
                    <td>{formatoImporte(fila.total)}</td>
                    <td>{formatoImporte(fila.pagado)}</td>
                    <td>
                      <span
                        className={
                          Number(fila.pendiente) > 0
                            ? "payment-balance-debt"
                            : ""
                        }
                      >
                        {formatoImporte(fila.pendiente)}
                      </span>
                    </td>
                    <td>
                      <span
                        className={
                          Number(fila.credito) > 0
                            ? "payment-balance-credit"
                            : ""
                        }
                      >
                        {formatoImporte(fila.credito)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="payment-section-note">
          Los importes pagados incluyen únicamente pagos confirmados por la
          administración.
        </p>
      </div>

      <div className="payment-history">
        <h3>Historial de pagos</h3>

        {pagos.length === 0 ? (
          <div className="payment-empty">
            <span aria-hidden="true">▤</span>
            <strong>Todavía no registraste pagos</strong>
            <p>
              Cuando registres una transferencia, aparecerá en esta sección.
            </p>
          </div>
        ) : (
          <div className="payment-list">
            {pagos.map((pago) => {
              const liquidacionId =
                typeof pago.liquidacion === "object"
                  ? pago.liquidacion?.id
                  : pago.liquidacion;

              const unidadId =
                typeof pago.unidad === "object" ? pago.unidad?.id : pago.unidad;

              const liquidacion = liquidaciones.find(
                (item) => Number(item.id) === Number(liquidacionId),
              );

              const unidad = unidadesPorId.get(String(unidadId));

              const consorcioId = unidad
                ? obtenerId(unidad.consorcio)
                : obtenerId(liquidacion?.consorcio);

              const consorcio = consorciosPorId.get(String(consorcioId));

              const periodo = liquidacion
                ? `${String(liquidacion.mes).padStart(2, "0")}/${liquidacion.anio}`
                : "Período no identificado";

              const identificacionUnidad = unidad
                ? `Piso ${unidad.piso} · Departamento ${unidad.departamento}`
                : `Unidad ${unidadId ?? "—"}`;

              return (
                <article className="payment-item" key={pago.id}>
                  <div className="payment-item-main">
                    <strong>{formatoImporte(pago.monto)}</strong>
                    <span>Pago #{pago.id}</span>
                  </div>

                  <div className="payment-item-info">
                    <span>
                      Fecha:{" "}
                      {pago.fecha
                        ? new Date(pago.fecha).toLocaleDateString("es-AR")
                        : "—"}
                    </span>
                    <span>
                      Consorcio: {consorcio?.nombre || "No identificado"}
                    </span>
                    <span>Unidad: {identificacionUnidad}</span>
                    <span>Liquidación: período {periodo}</span>
                  </div>

                  <span
                    className={`payment-status payment-status-${String(pago.estado).toLowerCase()}`}
                  >
                    {formatoEstado(pago.estado)}
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="payment-form-card">
        <h3>Registrar un pago</h3>
        <p>
          Ingresá los datos de la transferencia. El administrador deberá
          confirmarla.
        </p>

        {opcionesLiquidacion.length === 0 ? (
          <p className="payment-empty-note">
            No hay liquidaciones cerradas disponibles para registrar pagos.
          </p>
        ) : (
          <form onSubmit={manejarEnvio} className="payment-form">
            <label htmlFor="payment-liquidation">Liquidación</label>
            <select
              id="payment-liquidation"
              value={liquidacionSeleccionada}
              onChange={(event) => {
                setLiquidacionSeleccionada(event.target.value);
                setUnidadSeleccionada("");
              }}
              required
            >
              <option value="">Seleccioná una liquidación</option>
              {[
                ...new Map(
                  opcionesLiquidacion.map((opcion) => [
                    opcion.liquidacionId,
                    opcion,
                  ]),
                ).values(),
              ].map((opcion) => (
                <option key={opcion.liquidacionId} value={opcion.liquidacionId}>
                  Período {opcion.periodo}
                </option>
              ))}
            </select>

            <label htmlFor="payment-unit">Unidad</label>
            <select
              id="payment-unit"
              value={unidadSeleccionada}
              onChange={(event) => setUnidadSeleccionada(event.target.value)}
              required
              disabled={!liquidacionSeleccionada}
            >
              <option value="">Seleccioná una unidad</option>
              {opcionesUnidades.map((opcion) => (
                <option key={opcion.unidadId} value={opcion.unidadId}>
                  {opcion.departamento}
                </option>
              ))}
            </select>

            <label htmlFor="payment-amount">Importe transferido</label>
            <input
              id="payment-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={monto}
              onChange={(event) => setMonto(event.target.value)}
              placeholder="Ej.: 50000"
              required
            />

            <label htmlFor="payment-receipt">Comprobante (opcional)</label>
            <input
              id="payment-receipt"
              type="file"
              accept="image/*,.pdf"
              onChange={(event) =>
                setComprobante(event.target.files?.[0] || null)
              }
            />

            <button type="submit" disabled={enviando}>
              {enviando ? "Registrando..." : "Registrar pago"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

export default PaymentSection;
