import { Alert } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/core/http/api-error";
import { saveSession } from "@/core/session/secure-session";
import {
  CAJA_TODOS,
  categoriasIngreso,
  categoriasRetiro,
  metodosPago,
  resumen,
  sesionAbierta,
  sesionAjustada,
  sesionCerrada,
} from "@/test-utils/caja-fixtures";
import { router, useLocalSearchParams } from "@/test-utils/expo-router";
import { makeUser, signInAs, withQuery } from "@/test-utils/fixtures";
import { render, textOf, waitFor } from "@/test-utils/renderer";

import {
  fetchCajaActual,
  fetchCajaAlertas,
  fetchCajaCategorias,
  fetchCajaSesiones,
  revisarCaja,
  textoMovimiento,
  toCajaSesion,
  toCajaResumen,
} from "./adapters";
import { CajaCerrarScreen } from "./caja-cerrar-screen";
import { CajaDetailScreen } from "./caja-detail-screen";
import { CajaHistorialScreen } from "./caja-historial-screen";
import { CajaScreen } from "./caja-screen";
import { buildTicketCajaHtml, compartirTicketCaja } from "./ticket";

const { apiFetch, fetchEmpresas } = vi.hoisted(() => ({
  apiFetch: vi.fn(),
  fetchEmpresas: vi.fn(),
}));
vi.mock("@/core/http/api", async () => ({
  ...(await import("@/core/http/api-error")),
  apiFetch,
  fetchEmpresas,
}));
vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: <T,>(v: T) => v,
}));

const lastAlertButtons = () => vi.mocked(Alert.alert).mock.calls.at(-1)![2]!;
const confirmLast = () => lastAlertButtons().at(-1)!.onPress!();
let actual: { sesion: unknown; resumen: unknown };
let alertas: { umbral: unknown; sesiones: unknown[] };
/** Fila "etiqueta … valor" (InfoRow, DiferenciaBox): la etiqueta y su valor van juntos. */
const hasRow = (
  view: ReturnType<typeof render>,
  label: string,
  value: string,
) =>
  expect(
    view.queryAllByText(label).some((n) => textOf(n.parent!) === label + value),
    `${label}: ${value}`,
  ).toBe(true);

beforeEach(() => {
  vi.clearAllMocks();
  actual = { sesion: null, resumen: null };
  alertas = { umbral: 0, sesiones: [] };
  signInAs(makeUser(CAJA_TODOS, ["caja"]));
  useLocalSearchParams.mockReturnValue({ id: "s1" });
  fetchEmpresas.mockResolvedValue([
    {
      id: "e1",
      nombre: "Tecno Bray",
      nit: "900.1",
      activo: true,
      chatVentasHabilitado: false,
    },
  ]);
  apiFetch.mockImplementation(
    async (path: string, init?: { method?: string }) => {
      if (path === "caja/sesion-actual") return actual;
      if (path === "/almacenes")
        return [{ id: "a1", codigo: "01", nombre: "Principal", activo: true }];
      if (path === "/metodos-pago") return metodosPago;
      if (path === "caja/alertas") return alertas;
      if (path === "caja/categorias?tipo=INGRESO") return categoriasIngreso;
      if (path === "caja/categorias?tipo=RETIRO") return categoriasRetiro;
      if (path === "caja/sesiones/s9/ajustar")
        return {
          sesion: sesionAjustada,
          resumen: { ...resumen, enVivo: false },
        };
      if (path === "caja/abrir") return { sesion: sesionAbierta, resumen };
      if (path === "caja/movimientos")
        return { ...resumen.movimientos[0], id: "m9" };
      if (path.startsWith("caja/movimientos/") && init?.method === "DELETE")
        return { ...resumen.movimientos[0], anuladoAt: "x" };
      if (path === "caja/sesiones/s1/resumen")
        return { sesion: sesionAbierta, resumen };
      if (path === "caja/sesiones/s9/resumen")
        return {
          sesion: sesionCerrada,
          resumen: { ...resumen, enVivo: false },
        };
      if (path === "caja/sesiones/s1/cerrar")
        return { sesion: { ...sesionCerrada, id: "s1" }, resumen };
      if (path.startsWith("caja/sesiones/s9/revisar"))
        return { sesion: { ...sesionCerrada, estado: "REVISADA" }, resumen };
      if (path.startsWith("caja/sesiones?"))
        return { sesiones: [sesionCerrada, sesionAbierta], total: 2 };
      return {};
    },
  );
});

describe("adapters de caja", () => {
  it("sesión actual: null sin caja y normaliza montos decimales", async () => {
    expect(await fetchCajaActual()).toEqual({ sesion: null, resumen: null });
    actual = {
      sesion: sesionAbierta,
      resumen: {
        ...resumen,
        efectivo: { ...resumen.efectivo, esperado: "520000.00" },
      },
    };
    const r = await fetchCajaActual();
    expect(r.sesion?.baseInicial).toBe(100000);
    expect(r.resumen?.efectivo.esperado).toBe(520000);
  });

  it('nulos de una caja abierta se conservan; "Sin método" para cobros históricos', () => {
    const s = toCajaSesion(sesionAbierta as never);
    expect(s).toMatchObject({
      efectivoEsperado: null,
      diferencia: null,
      denominaciones: null,
    });
    const r = toCajaResumen({
      ...resumen,
      porMetodo: [
        { ...resumen.porMetodo[1], metodoPagoId: null, metodoPagoNombre: "" },
      ],
    } as never);
    expect(r.porMetodo[0].metodoPagoNombre).toBe("Sin método");
  });

  it("listado con filtros solo envía los informados", async () => {
    await fetchCajaSesiones(
      {
        estado: "CERRADA",
        conDiferencia: "true",
        desde: "",
        hasta: "2026-11-30",
      },
      2,
    );
    expect(apiFetch).toHaveBeenCalledWith(
      "caja/sesiones?pagina=2&limite=20&estado=CERRADA&hasta=2026-11-30&conDiferencia=true",
    );
  });

  it("revisar envía observaciones solo si hay texto", async () => {
    await revisarCaja("s9", "   ");
    expect(apiFetch).toHaveBeenLastCalledWith("caja/sesiones/s9/revisar", {
      method: "POST",
      body: {},
    });
    await revisarCaja("s9", " Ok ");
    expect(apiFetch).toHaveBeenLastCalledWith("caja/sesiones/s9/revisar", {
      method: "POST",
      body: { observaciones: "Ok" },
    });
  });
});

describe("adapters de categorías, alertas y movimientos", () => {
  it("categorías por tipo: solo activas", async () => {
    expect((await fetchCajaCategorias("INGRESO")).map((c) => c.nombre)).toEqual(
      ["Préstamo"],
    );
    expect(apiFetch).toHaveBeenLastCalledWith("caja/categorias?tipo=INGRESO");
  });

  it("alertas normalizan umbral y diferencias", async () => {
    alertas = {
      umbral: "5000.00",
      sesiones: [{ ...sesionCerrada, diferencia: "-20000.00" }],
    };
    const r = await fetchCajaAlertas();
    expect(r.umbral).toBe(5000);
    expect(r.sesiones[0].diferencia).toBe(-20000);
    expect(r.sesiones[0].ajustadaAt).toBeNull();
  });

  it('texto del movimiento: "Categoría: detalle"', () => {
    expect(
      textoMovimiento({ categoria: "Préstamo", motivo: "Del socio" }),
    ).toBe("Préstamo: Del socio");
    expect(
      textoMovimiento({ categoria: "Consignación", motivo: "Consignación" }),
    ).toBe("Consignación");
    expect(textoMovimiento({ categoria: null, motivo: "Histórico" })).toBe(
      "Histórico",
    );
  });
});

describe("pantalla de caja", () => {
  it("sin caja abierta: abre con base, almacén predeterminado y observaciones", async () => {
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Almacén: Principal"));
    expect(view.isDisabled(view.queryAllByText("Abrir caja").at(-1)!)).toBe(
      true,
    );
    view.changeText({ placeholder: "Base inicial" }, "100.000");
    view.changeText(
      { placeholder: "Observaciones (opcional)" },
      " Turno mañana ",
    );
    view.press(view.queryAllByText("Abrir caja").at(-1)!);
    expect(vi.mocked(Alert.alert).mock.calls.at(-1)![1]).toBe(
      "¿Abrir tu caja con una base de $100.000?",
    );
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/abrir", {
        method: "POST",
        body: {
          baseInicial: 100000,
          almacenId: "a1",
          observaciones: "Turno mañana",
        },
      }),
    );
  });

  it("sin permiso caja:abrir explica cómo conseguirlo", async () => {
    signInAs(makeUser(["caja:ver"], ["caja"]));
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText(/no tiene permiso para abrir caja/));
    expect(view.queryByText("Abrir caja")).toBeNull();
  });

  it("con caja abierta: arqueo en vivo, movimientos y acciones", async () => {
    actual = { sesion: sesionAbierta, resumen };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Caja abierta · Ana Pérez"));
    hasRow(view, "Base inicial", "$100.000");
    hasRow(view, "Cobros en efectivo", "+ $440.000");
    hasRow(view, "Retiros", "− $30.000");
    // El esperado se ve en la tarjeta principal y en el cuadre del efectivo.
    expect(
      textOf(view.getByText("Efectivo esperado en el cajón").parent!),
    ).toContain("$520.000");
    hasRow(view, "Efectivo esperado", "$520.000");
    view.getByText("Nequi");
    view.getByText("Cobros: $80.000 (1)");
    view.getByProps({ accessibilityLabel: "Gasto · $15.000" });
    view.getByProps({ accessibilityLabel: "Ingreso · $7.000 · Anulado" });
    // Solo el ingreso propio vigente es anulable (no el retiro ajeno, el reembolso ni el anulado).
    expect(view.queryAllByText(/^Anular /)).toHaveLength(1);
    view.press("Anular ingreso de $10.000");
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/movimientos/m1", {
        method: "DELETE",
      }),
    );
    view.press(view.queryAllByText("Cerrar caja").at(-1)!);
    expect(router.push).toHaveBeenLastCalledWith("/(app)/caja/cerrar?id=s1");
  });

  it("retiro en efectivo con categoría: no envía método ni detalle vacío", async () => {
    actual = { sesion: sesionAbierta, resumen };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Registrar ingreso"));
    // El chip del formulario (los movimientos listados también dicen "Retiro").
    view.press(view.queryAllByText("Retiro").at(-1)!);
    view.changeText({ placeholder: "Monto del movimiento" }, "50.000");
    // Sin categoría no se puede registrar.
    expect(view.isDisabled("Registrar retiro")).toBe(true);
    view.press("Categoría: Seleccionar");
    await waitFor(() => view.getByText("Pago de servicios"));
    view.getByText("Otro (escribir cuál)");
    view.press(view.queryAllByText("Consignación").at(-1)!);
    view.getByText("Categoría: Consignación");
    expect(view.isDisabled("Registrar retiro")).toBe(false);
    view.press("Registrar retiro");
    expect(vi.mocked(Alert.alert).mock.calls.at(-1)![1]).toBe(
      "¿Registrar un retiro de $50.000 (Consignación)?",
    );
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/movimientos", {
        method: "POST",
        body: { tipo: "RETIRO", monto: 50000, categoria: "Consignación" },
      }),
    );
  });

  it('"Otro" exige escribir cuál fue; las categorías inactivas no se ofrecen', async () => {
    actual = { sesion: sesionAbierta, resumen };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Registrar ingreso"));
    view.changeText({ placeholder: "Monto del movimiento" }, "20.000");
    view.press("Categoría: Seleccionar");
    await waitFor(() => view.getByText("Préstamo"));
    expect(view.queryByText("Inactiva")).toBeNull();
    view.press("Otro (escribir cuál)");
    expect(view.isDisabled("Registrar ingreso")).toBe(true);
    view.changeText({ placeholder: "¿Cuál fue?" }, "ab");
    view.getByText("Escribe cuál fue (al menos 3 caracteres).");
    expect(view.isDisabled("Registrar ingreso")).toBe(true);
    view.changeText({ placeholder: "¿Cuál fue?" }, " Aporte del socio ");
    view.press("Registrar ingreso");
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/movimientos", {
        method: "POST",
        body: {
          tipo: "INGRESO",
          monto: 20000,
          categoria: "Otro",
          motivo: "Aporte del socio",
        },
      }),
    );
  });

  it('"No fue en efectivo" pide el medio (sin efectivo, crédito ni separado) y lo envía', async () => {
    actual = { sesion: sesionAbierta, resumen };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("No fue en efectivo"));
    // El chip del formulario (los movimientos listados también dicen "Retiro").
    view.press(view.queryAllByText("Retiro").at(-1)!);
    view.changeText({ placeholder: "Monto del movimiento" }, "10.000");
    view.press("Categoría: Seleccionar");
    await waitFor(() => view.getByText("Pago de servicios"));
    view.press("Pago de servicios");
    view.changeText({ placeholder: "Detalle (opcional)" }, "Luz de noviembre");
    view.fire(
      view.getByProps({ accessibilityLabel: "No fue en efectivo" }),
      "onValueChange",
      true,
    );
    expect(view.isDisabled("Registrar retiro")).toBe(true);
    view.press("Medio: Seleccionar");
    await waitFor(() => view.getByText("Nequi"));
    expect(view.queryByText("Crédito")).toBeNull();
    expect(view.queryByText("Separado")).toBeNull();
    expect(view.queryByText("Cheque")).toBeNull();
    view.press(view.queryAllByText("Nequi").at(-1)!);
    view.press("Registrar retiro");
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/movimientos", {
        method: "POST",
        body: {
          tipo: "RETIRO",
          monto: 10000,
          categoria: "Pago de servicios",
          motivo: "Luz de noviembre",
          metodoPagoId: "nequi",
        },
      }),
    );
  });

  it("CAJA_EFECTIVO_INSUFICIENTE se muestra en el formulario", async () => {
    actual = { sesion: sesionAbierta, resumen };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Registrar ingreso"));
    // El chip del formulario (los movimientos listados también dicen "Retiro").
    view.press(view.queryAllByText("Retiro").at(-1)!);
    view.changeText({ placeholder: "Monto del movimiento" }, "900.000");
    view.press("Categoría: Seleccionar");
    await waitFor(() => view.getByText("Pago de servicios"));
    view.press(view.queryAllByText("Consignación").at(-1)!);
    apiFetch.mockRejectedValueOnce(
      new ApiError(
        400,
        "No hay suficiente efectivo en la caja: hay $520.000 disponibles",
        {
          code: "CAJA_EFECTIVO_INSUFICIENTE",
          details: { disponible: 520000 },
        },
      ),
    );
    view.press("Registrar retiro");
    confirmLast();
    await waitFor(() =>
      view.getByText(
        "No hay suficiente efectivo en la caja: hay $520.000 disponibles",
      ),
    );
    expect(vi.mocked(Alert.alert).mock.calls.at(-1)![0]).not.toBe(
      "No se pudo completar",
    );
  });

  it('lista "Categoría: detalle" y solo el motivo si lo repite', async () => {
    actual = { sesion: sesionAbierta, resumen };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Préstamo: Cambio de la vecina"));
    view.getByText("Consignación");
    view.getByText("Devolución DEV-1");
  });

  it("Corte X: comparte el informe parcial de la caja abierta", async () => {
    actual = { sesion: sesionAbierta, resumen };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Corte X"));
    view.press("Corte X");
    await waitFor(() =>
      expect(Sharing.shareAsync).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ dialogTitle: "Corte X" }),
      ),
    );
    const html = vi.mocked(Print.printToFileAsync).mock.calls.at(-1)![0]!.html!;
    expect(html).toContain("CORTE X - INFORME PARCIAL");
    expect(html).toContain(
      "Informe parcial: la caja sigue abierta. No reemplaza el cierre de caja.",
    );
  });

  it("alertas de diferencias para supervisores: lista y abre el detalle", async () => {
    alertas = {
      umbral: "10000.00",
      sesiones: [
        sesionCerrada,
        {
          ...sesionCerrada,
          id: "s8",
          usuarioNombre: "Luis",
          diferencia: "15000",
        },
      ],
    };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() =>
      view.getByText(
        "2 cajas cerraron con diferencias mayores a $10.000 y no se han revisado",
      ),
    );
    view.getByText("Faltante $20.000");
    view.getByText("Sobrante $15.000");
    view.press("Luis");
    expect(router.push).toHaveBeenLastCalledWith("/(app)/caja/s8");
  });

  it("sin caja:ver ni caja:aprobar no consulta alertas", async () => {
    signInAs(makeUser(["caja:abrir", "caja:movimientos"], ["caja"]));
    alertas = { umbral: 0, sesiones: [sesionCerrada] };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Abrir caja"));
    expect(apiFetch).not.toHaveBeenCalledWith("caja/alertas");
    expect(view.queryByText(/cerró con una diferencia/)).toBeNull();
  });
});

describe("cierre de caja", () => {
  it("diferencia en vivo; con faltante exige observaciones y luego cierra", async () => {
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() => hasRow(view, "Efectivo esperado", "$520.000"));
    // Sin escribir nada ya propone lo calculado por el sistema: la caja cuadra.
    hasRow(view, "Diferencia", "Caja cuadrada");
    hasRow(view, "Base inicial", "+ $100.000");
    view.changeText({ placeholder: "Efectivo contado" }, "500.000");
    hasRow(view, "Diferencia", "Faltante $20.000");
    view.getByText("Explica la diferencia en las observaciones.");
    expect(view.isDisabled(view.queryAllByText("Cerrar caja").at(-1)!)).toBe(
      true,
    );
    view.changeText(
      { placeholder: "Observaciones del cierre" },
      "Faltó un billete",
    );
    view.press(view.queryAllByText("Cerrar caja").at(-1)!);
    confirmLast();
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/(app)/caja/s1?cerrada=1"),
    );
    expect(apiFetch).toHaveBeenCalledWith("caja/sesiones/s1/cerrar", {
      method: "POST",
      body: { efectivoContado: 500000, observaciones: "Faltó un billete" },
    });
  });

  it("solo pide el total contado: no hay modo por denominaciones", async () => {
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() => hasRow(view, "Efectivo esperado", "$520.000"));
    expect(view.queryAllByText("Por denominaciones")).toHaveLength(0);
  });

  it("CAJA_OBSERVACIONES_REQUERIDAS del backend se muestra en el formulario, sin navegar", async () => {
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() => hasRow(view, "Efectivo esperado", "$520.000"));
    apiFetch.mockRejectedValueOnce(
      new ApiError(400, "Hay diferencia", {
        code: "CAJA_OBSERVACIONES_REQUERIDAS",
      }),
    );
    view.changeText({ placeholder: "Efectivo contado" }, "520.000");
    view.press(view.queryAllByText("Cerrar caja").at(-1)!);
    confirmLast();
    await waitFor(() =>
      view.getByText(/El efectivo esperado cambió mientras contabas/),
    );
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("CAJA_DENOMINACIONES_NO_COINCIDEN también se explica en el formulario", async () => {
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() => hasRow(view, "Efectivo esperado", "$520.000"));
    apiFetch.mockRejectedValueOnce(
      new ApiError(400, "No coincide", {
        code: "CAJA_DENOMINACIONES_NO_COINCIDEN",
      }),
    );
    view.changeText({ placeholder: "Efectivo contado" }, "520.000");
    view.press(view.queryAllByText("Cerrar caja").at(-1)!);
    confirmLast();
    await waitFor(() =>
      view.getByText(/La suma de las denominaciones no coincide/),
    );
  });

  it("cierre forzado de la caja de otro cajero lo advierte", async () => {
    signInAs(makeUser(CAJA_TODOS, ["caja"], { id: "admin" }));
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() =>
      view.getByText("Cierre forzado: vas a cerrar la caja de Ana Pérez."),
    );
  });

  it("una caja ya cerrada no admite otro arqueo", async () => {
    useLocalSearchParams.mockReturnValue({ id: "s9" });
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() => view.getByText("Caja ya cerrada"));
    view.press("Ver el cierre");
    expect(router.replace).toHaveBeenCalledWith("/(app)/caja/s9");
  });
});

describe("historial y detalle", () => {
  it("lista con diferencia, filtra y abre el detalle", async () => {
    const view = render(withQuery(<CajaHistorialScreen />));
    await waitFor(() => view.getByText("Cerrada"));
    view.getByText("Todas las cajas de la empresa.");
    view.getByText("Faltante $20.000");
    view.press("Con diferencia");
    await waitFor(() =>
      expect(apiFetch).toHaveBeenLastCalledWith(
        "caja/sesiones?pagina=1&limite=20&conDiferencia=true",
      ),
    );
    view.changeText({ placeholder: "Desde (AAAA-MM-DD)" }, "2026-11");
    view.getByText("Escribe las fechas completas con el formato AAAA-MM-DD.");
    view.changeText({ placeholder: "Desde (AAAA-MM-DD)" }, "2026-11-01");
    await waitFor(() =>
      expect(apiFetch).toHaveBeenLastCalledWith(
        "caja/sesiones?pagina=1&limite=20&desde=2026-11-01&conDiferencia=true",
      ),
    );
    view.press("Cerrada");
    expect(router.push).toHaveBeenLastCalledWith("/(app)/caja/s9");
  });

  it("sin caja:ver indica que son las sesiones propias", async () => {
    signInAs(makeUser(["caja:abrir"], ["caja"]));
    const view = render(withQuery(<CajaHistorialScreen />));
    await waitFor(() => view.getByText("Tus sesiones de caja."));
  });

  it("detalle de un cierre: snapshot, denominaciones, revisión y comprobante", async () => {
    useLocalSearchParams.mockReturnValue({ id: "s9", cerrada: "1" });
    await saveSession({
      accessToken: "t",
      refreshToken: "r",
      empresaId: "e1",
      user: makeUser(CAJA_TODOS, ["caja"]),
      needsCompanyPick: false,
    });
    const view = render(withQuery(<CajaDetailScreen />));
    await waitFor(() => view.getByText("Caja cerrada correctamente"));
    hasRow(view, "Diferencia", "Faltante $20.000");
    hasRow(view, "$100.000 × 4", "$400.000");
    view.press("Marcar como revisada");
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/sesiones/s9/revisar", {
        method: "POST",
        body: {},
      }),
    );
    view.press("Compartir comprobante");
    await waitFor(() =>
      expect(Sharing.shareAsync).toHaveBeenCalledWith(
        "file:///tmp/cierre.pdf",
        expect.objectContaining({ mimeType: "application/pdf" }),
      ),
    );
    const html = vi.mocked(Print.printToFileAsync).mock.calls[0][0]!.html!;
    expect(html).toContain("Tecno Bray");
    expect(html).toContain("NIT 900.1");
  });

  it("ajuste de cierre: propone el esperado, diferencia en vivo y motivo obligatorio", async () => {
    useLocalSearchParams.mockReturnValue({ id: "s9" });
    const view = render(withQuery(<CajaDetailScreen />));
    await waitFor(() => view.getByText("Ajustar cierre"));
    view.press("Ajustar cierre");
    hasRow(view, "Contado registrado", "$500.000");
    hasRow(view, "Nueva diferencia", "Caja cuadrada");
    view.changeText({ placeholder: "Efectivo real contado" }, "530.000");
    hasRow(view, "Nueva diferencia", "Sobrante $10.000");
    expect(view.isDisabled("Guardar ajuste")).toBe(true);
    view.changeText({ placeholder: "Motivo del ajuste" }, "mal");
    view.getByText("Explica el motivo (al menos 5 caracteres).");
    expect(view.isDisabled("Guardar ajuste")).toBe(true);
    view.changeText({ placeholder: "Motivo del ajuste" }, " Digitó la base ");
    view.press("Guardar ajuste");
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/sesiones/s9/ajustar", {
        method: "POST",
        body: { efectivoContado: 530000, motivo: "Digitó la base" },
      }),
    );
    await waitFor(() => expect(view.queryByText("Guardar ajuste")).toBeNull());
  });

  it("una caja ajustada muestra quién, cuándo, el contado original y el motivo", async () => {
    useLocalSearchParams.mockReturnValue({ id: "s7" });
    apiFetch.mockImplementation(async (path: string) =>
      path === "caja/sesiones/s7/resumen"
        ? {
            sesion: { ...sesionAjustada, estado: "REVISADA" },
            resumen: { ...resumen, enVivo: false },
          }
        : {},
    );
    const view = render(withQuery(<CajaDetailScreen />));
    await waitFor(() =>
      view.getByText(/^Cierre ajustado por Sofía Supervisora el /),
    );
    view.getByText(
      /Contado original: \$500\.000 · Motivo: El cajero digitó mal el total$/,
    );
    // Una caja revisada también se puede ajustar.
    view.getByText("Ajustar cierre");
  });

  it("sin caja:aprobar no se revisa; una caja ajena abierta permite forzar el cierre con caja:ver", async () => {
    signInAs(makeUser(["caja:ver", "caja:cerrar"], ["caja"], { id: "admin" }));
    const view = render(withQuery(<CajaDetailScreen />));
    await waitFor(() => view.getByText("Forzar cierre de esta caja"));
    expect(view.queryByText("Marcar como revisada")).toBeNull();
    expect(view.queryByText("Compartir comprobante")).toBeNull();
    view.press("Forzar cierre de esta caja");
    expect(router.push).toHaveBeenLastCalledWith("/(app)/caja/cerrar?id=s1");
  });

  it("sin caja:aprobar no se ofrece ajustar un cierre", async () => {
    signInAs(makeUser(["caja:ver"], ["caja"], { id: "admin" }));
    useLocalSearchParams.mockReturnValue({ id: "s9" });
    const view = render(withQuery(<CajaDetailScreen />));
    await waitFor(() => view.getByText("Cerrada"));
    view.getByText("Ana Pérez");
    expect(view.queryByText("Ajustar cierre")).toBeNull();
  });

  it("sin caja:ver no se ofrece cerrar la caja de otro", async () => {
    signInAs(makeUser(["caja:cerrar"], ["caja"], { id: "otro" }));
    const view = render(withQuery(<CajaDetailScreen />));
    await waitFor(() => view.getByText("Abierta"));
    view.getByText("Ana Pérez");
    expect(view.queryByText(/cierre/i)).toBeNull();
  });
});

describe("comprobante de cierre", () => {
  it("incluye empresa, cajero, cuadre, métodos, denominaciones y escapa el HTML", () => {
    const html = buildTicketCajaHtml({
      empresa: { nombre: "Tecno <Bray>", nit: "900" },
      sesion: toCajaSesion(sesionCerrada as never),
      resumen: toCajaResumen(resumen as never),
    });
    for (const t of [
      "Tecno &lt;Bray&gt;",
      "Comprobante de cierre de caja",
      "Ana Pérez",
      "Base inicial",
      "$100.000",
      "Efectivo esperado",
      "$520.000",
      "Efectivo contado",
      "$500.000",
      "Faltante $20.000",
      "Nequi (1)",
      "$100.000 × 4",
      "Faltó un billete &lt;de 20&gt;",
      "Turno mañana",
    ])
      expect(html, t).toContain(t);
  });

  it("corte X con la caja abierta: informe parcial sin contado, diferencia ni firmas", () => {
    const html = buildTicketCajaHtml({
      empresa: null,
      sesion: toCajaSesion(sesionAbierta as never),
      resumen: toCajaResumen(resumen as never),
    });
    for (const t of [
      "CORTE X - INFORME PARCIAL",
      "Generado",
      "EFECTIVO EN CAJA",
      "$520.000",
      "Informe parcial: la caja sigue abierta. No reemplaza el cierre de caja.",
    ])
      expect(html, t).toContain(t);
    for (const t of [
      "Efectivo esperado",
      "Efectivo contado",
      "Diferencia",
      "Firma del cajero",
      "Comprobante de cierre de caja",
    ])
      expect(html, t).not.toContain(t);
  });

  it("el cierre ajustado lo registra en el comprobante", () => {
    const html = buildTicketCajaHtml({
      empresa: null,
      sesion: toCajaSesion(sesionAjustada as never),
      resumen: toCajaResumen(resumen as never),
    });
    expect(html).toContain("Ajustado por Sofía Supervisora");
    expect(html).toContain("Contado original: $500.000");
    expect(html).toContain("Firma del cajero");
  });

  it("sin hoja de compartir imprime directamente", async () => {
    vi.mocked(Sharing.isAvailableAsync).mockResolvedValueOnce(false);
    await compartirTicketCaja({
      empresa: null,
      sesion: toCajaSesion(sesionCerrada as never),
      resumen: toCajaResumen(resumen as never),
    });
    expect(Print.printAsync).toHaveBeenCalled();
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });
});
