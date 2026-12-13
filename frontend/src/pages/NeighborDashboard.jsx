import { useEffect, useState } from "react";
import "./NeighborDashboard.css";
import "../styles/dashboard-shared.css";
import BrandLogo from "../components/BrandLogo";
import ModuleCard from "../components/ModuleCard";
import PaymentSection from "../components/PaymentSection";
import NeighborMaintenanceSection from "../components/NeighborMaintenanceSection";
import NeighborMeetingsSection from "../components/NeighborMeetingsSection";
import NeighborProfileSection from "../components/NeighborProfileSection";
import NeighborConsorcioSection from "../components/NeighborConsorcioSection";
import { useAuth } from "../context/AuthContext";
import {
  obtenerLiquidaciones,
  obtenerUnidades,
  obtenerConsorcios,
} from "../services/api";

const secciones = [
  { id: "inicio", nombre: "Inicio", simbolo: "⌂" },
  { id: "expensas", nombre: "Mis expensas", simbolo: "$" },
  { id: "pagos", nombre: "Mis pagos", simbolo: "▤" },
  { id: "mantenimientos", nombre: "Mantenimientos", simbolo: "⚒" },
  { id: "reuniones", nombre: "Reuniones", simbolo: "▣" },
  { id: "perfil", nombre: "Mi perfil", simbolo: "♙" },
  { id: "consorcio", nombre: "Mi consorcio", simbolo: "▦" },
];

const meses = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const formatoMoneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
});

function mostrarImporte(valor) {
  const numero = Number(valor ?? 0);
  return formatoMoneda.format(Number.isFinite(numero) ? numero : 0);
}

function mostrarPeriodo(liquidacion) {
  const mes = Number(liquidacion.mes);
  const nombreMes = meses[mes - 1];

  if (!nombreMes || !liquidacion.anio) {
    return "Período sin identificar";
  }

  return `${nombreMes.charAt(0).toUpperCase()}${nombreMes.slice(1)} ${liquidacion.anio}`;
}

function NeighborDashboard({ usuario, onLogout }) {
  const [seccionActiva, setSeccionActiva] = useState("inicio");
  const [liquidaciones, setLiquidaciones] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [consorcios, setConsorcios] = useState([]);
  const [cargandoExpensas, setCargandoExpensas] = useState(false);
  const [errorExpensas, setErrorExpensas] = useState("");
  const { accessToken } = useAuth();

  const seccionActual = secciones.find(
    (seccion) => seccion.id === seccionActiva,
  );

  useEffect(() => {
    if (seccionActiva !== "expensas") return;

    let activo = true;

    async function cargarLiquidaciones() {
      if (!accessToken) {
        setErrorExpensas(
          "No se encontró una sesión activa. Volvé a iniciar sesión.",
        );
        return;
      }

      setCargandoExpensas(true);
      setErrorExpensas("");

      try {
        const [respuestaLiquidaciones, respuestaUnidades, respuestaConsorcios] =
          await Promise.all([
            obtenerLiquidaciones(accessToken),
            obtenerUnidades(accessToken),
            obtenerConsorcios(accessToken),
          ]);

        const resultadosLiquidaciones = Array.isArray(respuestaLiquidaciones)
          ? respuestaLiquidaciones
          : (respuestaLiquidaciones?.results ?? []);

        const resultadosUnidades = Array.isArray(respuestaUnidades)
          ? respuestaUnidades
          : (respuestaUnidades?.results ?? []);

        const resultadosConsorcios = Array.isArray(respuestaConsorcios)
          ? respuestaConsorcios
          : (respuestaConsorcios?.results ?? []);

        if (activo) {
          setLiquidaciones(resultadosLiquidaciones);
          setUnidades(resultadosUnidades);
          setConsorcios(resultadosConsorcios);
        }
      } catch (error) {
        if (activo) {
          setErrorExpensas(
            error.message || "No se pudieron cargar las liquidaciones.",
          );
        }
      } finally {
        if (activo) {
          setCargandoExpensas(false);
        }
      }
    }

    cargarLiquidaciones();

    return () => {
      activo = false;
    };
  }, [accessToken, seccionActiva]);

  function renderizarExpensas() {
    if (cargandoExpensas) {
      return (
        <div className="neighbor-expensas-message">
          <span className="neighbor-loading-spinner" aria-hidden="true" />
          <p>Estamos cargando tus liquidaciones...</p>
        </div>
      );
    }

    if (errorExpensas) {
      return (
        <div className="neighbor-expensas-message neighbor-expensas-error">
          <strong>No pudimos cargar tus expensas</strong>
          <p>{errorExpensas}</p>
        </div>
      );
    }

    if (liquidaciones.length === 0) {
      return (
        <div className="neighbor-expensas-message">
          <span className="neighbor-expensas-empty-icon" aria-hidden="true">
            $
          </span>
          <strong>Todavía no hay liquidaciones disponibles</strong>
          <p>
            Cuando se generen las liquidaciones de tu consorcio, vas a poder
            consultarlas desde esta sección.
          </p>
        </div>
      );
    }

    return (
      <div className="neighbor-liquidaciones-list">
        {liquidaciones.map((liquidacion) => {
          const estado = String(liquidacion.estado ?? "").toLowerCase();
          const estadoTexto =
            estado === "cerrada"
              ? "Cerrada"
              : estado === "abierta"
                ? "Abierta"
                : estado || "Sin estado";

          return (
            <article className="neighbor-liquidacion-card" key={liquidacion.id}>
              <div className="neighbor-liquidacion-header">
                <div>
                  <span className="neighbor-eyebrow">LIQUIDACIÓN</span>
                  <h2>{mostrarPeriodo(liquidacion)}</h2>
                </div>
                <span className={`neighbor-status-badge ${estado}`}>
                  {estadoTexto}
                </span>
              </div>

              {liquidacion.detalles?.length > 0 ? (
                <div className="neighbor-table-wrapper">
                  <table className="neighbor-expensas-table">
                    <thead>
                      <tr>
                        <th>Unidad</th>
                        <th>Total a pagar</th>
                        <th>Pagado</th>
                        <th>Pendiente</th>
                      </tr>
                    </thead>
                    <tbody>
                      {liquidacion.detalles.map((detalle) => {
                        const unidadId =
                          typeof detalle.unidad === "object"
                            ? detalle.unidad?.id
                            : detalle.unidad;

                        const unidad = unidades.find(
                          (item) => Number(item.id) === Number(unidadId),
                        );

                        const consorcioId = unidad?.consorcio;
                        const consorcio = consorcios.find(
                          (item) =>
                            Number(item.id) ===
                            Number(
                              typeof consorcioId === "object"
                                ? consorcioId?.id
                                : consorcioId,
                            ),
                        );

                        const identificacionUnidad = unidad
                          ? `Piso ${unidad.piso} · Departamento ${unidad.departamento}`
                          : `Unidad ${unidadId ?? "—"}`;

                        const nombreConsorcio =
                          consorcio?.nombre || "Consorcio no identificado";

                        return (
                          <tr key={detalle.id}>
                            <td>
                              <strong>{identificacionUnidad}</strong>
                              <small className="neighbor-unit-consorcio">
                                {nombreConsorcio}
                              </small>
                            </td>
                            <td className="neighbor-amount">
                              {mostrarImporte(detalle.total_a_pagar)}
                            </td>
                            <td className="neighbor-amount">
                              {mostrarImporte(detalle.monto_pagado)}
                            </td>
                            <td className="neighbor-amount neighbor-pending-amount">
                              {mostrarImporte(detalle.saldo_pendiente)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  <div className="neighbor-expensas-details">
                    {liquidacion.detalles.map((detalle) => (
                      <div
                        className="neighbor-expensas-detail"
                        key={detalle.id}
                      >
                        <span>
                          Detalle de unidad{" "}
                          {typeof detalle.unidad === "object"
                            ? detalle.unidad?.id
                            : detalle.unidad}
                        </span>
                        <div>
                          <span>
                            Saldo anterior:{" "}
                            <strong>
                              {mostrarImporte(detalle.saldo_anterior)}
                            </strong>
                          </span>
                          <span>
                            Cargo del período:{" "}
                            <strong>
                              {mostrarImporte(detalle.cargo_periodo)}
                            </strong>
                          </span>
                          <span>
                            Saldo a favor:{" "}
                            <strong>
                              {mostrarImporte(detalle.saldo_a_favor)}
                            </strong>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="neighbor-liquidacion-no-detail">
                  Esta liquidación todavía no tiene un detalle disponible.
                </p>
              )}
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <main className="neighbor-layout">
      <aside className="neighbor-sidebar">
        <div className="neighbor-brand">
          <BrandLogo subtitle="Espacio del vecino" />
        </div>

        <div className="neighbor-menu-label">MI CONSORCIO</div>

        <nav className="neighbor-navigation" aria-label="Navegación principal">
          {secciones.map((seccion) => (
            <button
              key={seccion.id}
              type="button"
              className={`neighbor-nav-item ${
                seccionActiva === seccion.id ? "active" : ""
              }`}
              onClick={() => setSeccionActiva(seccion.id)}
              aria-current={seccionActiva === seccion.id ? "page" : undefined}
            >
              <span className="neighbor-nav-icon" aria-hidden="true">
                {seccion.simbolo}
              </span>
              <span>{seccion.nombre}</span>
              {seccionActiva === seccion.id && (
                <span className="neighbor-nav-indicator" />
              )}
            </button>
          ))}
        </nav>

        <div className="neighbor-sidebar-bottom">
          <div className="neighbor-help-card">
            <span className="neighbor-help-icon">i</span>
            <div>
              <strong>Consorcio360</strong>
              <p>Tu edificio, más conectado.</p>
            </div>
          </div>

          <button className="neighbor-logout" type="button" onClick={onLogout}>
            <span aria-hidden="true">↪</span>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <section className="neighbor-main">
        <header className="neighbor-topbar">
          <div className="neighbor-breadcrumb">
            <span>Mi espacio</span>
            <span className="neighbor-breadcrumb-separator">/</span>
            <strong>{seccionActual.nombre}</strong>
          </div>

          <div className="neighbor-user">
            <div className="neighbor-user-avatar">
              {usuario.first_name?.charAt(0)}
              {usuario.last_name?.charAt(0)}
            </div>
            <div className="neighbor-user-info">
              <strong>
                {usuario.first_name} {usuario.last_name}
              </strong>
              <span>Vecino</span>
            </div>
          </div>
        </header>

        <div className="neighbor-content">
          {seccionActiva === "inicio" ? (
            <>
              <div className="neighbor-welcome">
                <div className="neighbor-welcome-content">
                  <span className="neighbor-eyebrow">
                    TU ESPACIO EN CONSORCIO360
                  </span>
                  <h1>¡Hola, {usuario.first_name}!</h1>
                  <p>
                    Toda la información de tu consorcio, más cerca y en un solo
                    lugar.
                  </p>
                </div>
                <div className="neighbor-welcome-decoration" aria-hidden="true">
                  360
                </div>
              </div>

              <div className="neighbor-section-heading">
                <div>
                  <span className="neighbor-eyebrow">ACCESOS DIRECTOS</span>
                  <h2>¿Qué necesitás consultar?</h2>
                </div>
                <p>Elegí una sección para comenzar.</p>
              </div>

              <div className="neighbor-module-grid">
                {secciones
                  .filter((seccion) => seccion.id !== "inicio")
                  .map((seccion) => (
                    <ModuleCard
                      key={seccion.id}
                      variant="neighbor"
                      symbol={seccion.simbolo}
                      title={seccion.nombre}
                      description={
                        seccion.id === "expensas"
                          ? "Consultá tus liquidaciones"
                          : seccion.id === "pagos"
                            ? "Revisá tus pagos registrados"
                            : seccion.id === "mantenimientos"
                              ? "Conocé las tareas y novedades"
                              : seccion.id === "reuniones"
                                ? "Enterate de las reuniones"
                                : seccion.id === "consorcio"
                                  ? "Consultá los datos de tu edificio y unidad"
                                  : "Consultá tus datos personales"
                      }
                      onClick={() => setSeccionActiva(seccion.id)}
                    />
                  ))}
              </div>

              <div className="neighbor-note">
                <span className="neighbor-note-symbol" aria-hidden="true">
                  ✦
                </span>
                <div>
                  <strong>Una comunidad más conectada</strong>
                  <p>
                    Desde este espacio vas a poder consultar la información de
                    tu unidad y seguir las novedades de tu consorcio.
                  </p>
                </div>
              </div>
            </>
          ) : seccionActiva === "expensas" ? (
            <section className="neighbor-expensas-section">
              <div className="neighbor-section-heading">
                <div>
                  <span className="neighbor-eyebrow">
                    INFORMACIÓN ECONÓMICA
                  </span>
                  <h1>Mis expensas</h1>
                  <p>Consultá tus liquidaciones y el estado de tus importes.</p>
                </div>
              </div>

              {renderizarExpensas()}
            </section>
          ) : seccionActiva === "pagos" ? (
            <PaymentSection />
          ) : seccionActiva === "mantenimientos" ? (
            <NeighborMaintenanceSection />
          ) : seccionActiva === "reuniones" ? (
            <NeighborMeetingsSection />
          ) : seccionActiva === "consorcio" ? (
            <NeighborConsorcioSection />
          ) : seccionActiva === "perfil" ? (
            <NeighborProfileSection />
          ) : (
            <div className="neighbor-placeholder">
              <span className="neighbor-placeholder-icon" aria-hidden="true">
                {seccionActual.simbolo}
              </span>
              <span className="neighbor-eyebrow">MI ESPACIO</span>
              <h1>{seccionActual.nombre}</h1>
              <p>
                Esta sección está preparada para incorporar la información
                correspondiente a tu cuenta y tu unidad.
              </p>
              <button
                className="neighbor-back-button"
                type="button"
                onClick={() => setSeccionActiva("inicio")}
              >
                Volver al inicio
              </button>
            </div>
          )}
        </div>

        <footer className="neighbor-footer">
          <strong>Consorcio360</strong>
          <span>La app de tu edificio</span>
        </footer>
      </section>
    </main>
  );
}

export default NeighborDashboard;
