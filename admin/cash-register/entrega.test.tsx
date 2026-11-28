import { Alert } from "react-native";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/core/http/api-error";
import {
  CAJA_TODOS,
  cajasAbiertas,
  movimientosTraspaso,
  resumen,
  sesionAbierta,
  sesionCerrada,
} from "@/test-utils/caja-fixtures";
import { router, useLocalSearchParams } from "@/test-utils/expo-router";
import { makeUser, signInAs, withQuery } from "@/test-utils/fixtures";
import { render, textOf, waitFor } from "@/test-utils/renderer";

import {
  entregarCaja,
  fetchCajasAbiertas,
  toCajaSesion,
  tituloMovimiento,
} from "./adapters";
import { CajaCerrarScreen } from "./caja-cerrar-screen";
import { CajaDetailScreen } from "./caja-detail-screen";
import { CajaEntregarScreen } from "./caja-entregar-screen";
import { CajaHistorialScreen } from "./caja-historial-screen";
import { CajaScreen } from "./caja-screen";
import {
  destinoPredeterminado,
  destinosEntrega,
  evaluarEntrega,
  mensajeErrorApertura,
  mensajeErrorEntrega,
} from "./entrega";

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }));
vi.mock("@/core/http/api", async () => ({
  ...(await import("@/core/http/api-error")),
  apiFetch,
  fetchEmpresas: vi.fn(async () => []),
}));
vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: <T,>(v: T) => v,
}));

const ADMIN = { rol: { id: "r1", codigo: "admin", nombre: "Administrador" } };
const lastAlert = () => vi.mocked(Alert.alert).mock.calls.at(-1)!;
const confirmLast = () => lastAlert()[2]!.at(-1)!.onPress!();
/** Rutas llamadas en orden (sin las consultas). */
const posts = () =>
  apiFetch.mock.calls
    .filter(([, init]) => (init as { method?: string })?.method === "POST")
    .map(([path]) => path as string);

/** Botón de la pantalla (el título también dice "Entregar efectivo"). */
const boton = (view: ReturnType<typeof render>) => view.queryAllByText("Entregar efectivo").at(-1)!;

let actual: { sesion: unknown; resumen: unknown };
let abiertas: unknown[];

beforeEach(() => {
  vi.clearAllMocks();
  actual = { sesion: sesionAbierta, resumen };
  abiertas = cajasAbiertas;
  signInAs(makeUser(CAJA_TODOS, ["caja"]));
  useLocalSearchParams.mockReturnValue({ id: "s1" });
  apiFetch.mockImplementation(async (path: string) => {
    if (path === "caja/sesion-actual") return actual;
    if (path === "caja/sesiones/abiertas") return abiertas;
    if (path === "/almacenes")
      return [{ id: "a1", codigo: "01", nombre: "Principal", activo: true }];
    if (path === "/metodos-pago") return [];
    if (path === "caja/alertas") return { umbral: 0, sesiones: [] };
    if (path.startsWith("caja/categorias")) return [];
    if (path === "caja/abrir") return { sesion: sesionAbierta, resumen };
    if (path === "caja/sesiones/s1/resumen")
      return { sesion: sesionAbierta, resumen };
    if (path === "caja/sesiones/s1/entregar")
      return {
        sesion: sesionAbierta,
        resumen: { ...resumen, efectivo: { ...resumen.efectivo, esperado: 20000 } },
      };
    if (path === "caja/sesiones/s1/cerrar")
      return { sesion: { ...sesionCerrada, id: "s1" }, resumen };
    if (path === "caja/sesiones/p1/resumen")
      return {
        sesion: { ...sesionAbierta, id: "p1", esPrincipal: true },
        resumen,
      };
    if (path.startsWith("caja/sesiones?"))
      return {
        sesiones: [{ ...sesionAbierta, id: "p1", esPrincipal: true }],
        total: 1,
      };
    return {};
  });
});

describe("adapters y reglas de la entrega", () => {
  it("cajas abiertas: URL y normalización", async () => {
    abiertas = [{ ...cajasAbiertas[2], esPrincipal: undefined }];
    const r = await fetchCajasAbiertas();
    expect(apiFetch).toHaveBeenLastCalledWith("caja/sesiones/abiertas");
    expect(r[0]).toMatchObject({ id: "s2", esPrincipal: false, sucursalNombre: null });
  });

  it("entregar: URL y cuerpo", async () => {
    const r = await entregarCaja("s1", { destinoSesionId: "p1", monto: 5000 });
    expect(apiFetch).toHaveBeenLastCalledWith("caja/sesiones/s1/entregar", {
      method: "POST",
      body: { destinoSesionId: "p1", monto: 5000 },
    });
    expect(r.resumen.efectivo.esperado).toBe(20000);
  });

  it("esPrincipal llega como booleano; títulos de los traspasos", () => {
    expect(toCajaSesion({ ...sesionAbierta, esPrincipal: undefined } as never).esPrincipal).toBe(false);
    expect(toCajaSesion({ ...sesionAbierta, esPrincipal: true } as never).esPrincipal).toBe(true);
    expect(tituloMovimiento({ tipo: "RETIRO", referenciaTipo: "TRASPASO" })).toBe("Entrega a otra caja");
    expect(tituloMovimiento({ tipo: "INGRESO", referenciaTipo: "TRASPASO" })).toBe("Recibido de otra caja");
    expect(tituloMovimiento({ tipo: "RETIRO", referenciaTipo: null })).toBe("Retiro");
  });

  it("destinos: sin la caja propia, la principal primero y propuesta", () => {
    const d = destinosEntrega([...cajasAbiertas].reverse() as never, "s1");
    expect(d.map((c) => c.id)).toEqual(["p1", "s2"]);
    expect(destinoPredeterminado(d)).toBe("p1");
    expect(destinoPredeterminado([d[1]])).toBe("s2");
    expect(destinoPredeterminado([d[1], { ...d[1], id: "s3" }])).toBe("");
  });

  it("valida 0 < monto ≤ esperado y el destino", () => {
    const ev = (montoTexto: string, destinoId = "p1") =>
      evaluarEntrega({ destinoId, montoTexto, esperado: 100000, observaciones: " Turno " });
    expect(ev("").error).toBe("Indica cuánto efectivo vas a entregar.");
    expect(ev("0").error).toBe("El monto debe ser mayor a cero.");
    expect(ev("100.001").error).toBe("No puedes entregar más del efectivo de la caja ($100.000).");
    expect(ev("50.000", "").error).toBe("Elige la caja que recibe el efectivo.");
    expect(ev("100.000").payload).toEqual({ destinoSesionId: "p1", monto: 100000, observaciones: "Turno" });
  });

  it("mensajes de los códigos de error", () => {
    expect(
      mensajeErrorEntrega(new ApiError(400, "x", { code: "CAJA_EFECTIVO_INSUFICIENTE", details: { disponible: 1500 } })),
    ).toBe("No hay suficiente efectivo en la caja: hay $1.500 disponibles.");
    expect(mensajeErrorEntrega(new ApiError(400, "x", { code: "CAJA_ENTREGA_INVALIDA" }))).toBe(
      "Elige otra caja para entregar el efectivo.",
    );
    expect(mensajeErrorEntrega(new ApiError(403, "x", { code: "CAJA_SESION_AJENA" }))).toBe(
      "Solo puedes entregar el efectivo de tu propia caja.",
    );
    expect(
      mensajeErrorEntrega(new ApiError(409, "La caja de Luis ya no está abierta", { code: "CAJA_SESION_NO_ABIERTA" })),
    ).toBe("La caja de Luis ya no está abierta. Actualiza la lista y elige otra caja.");
    expect(mensajeErrorEntrega(new Error("red"))).toBeNull();
    expect(mensajeErrorApertura(new ApiError(403, "x", { code: "CAJA_PRINCIPAL_SOLO_ADMIN" }))).toMatch(
      /Solo un administrador puede abrir la caja principal/,
    );
    expect(
      mensajeErrorApertura(new ApiError(409, "Ya hay una caja principal abierta (Carlos).", { code: "CAJA_PRINCIPAL_YA_ABIERTA" })),
    ).toBe("Ya hay una caja principal abierta (Carlos).");
  });
});

describe("pantalla Entregar efectivo", () => {
  it("propone la caja principal y todo el efectivo; entrega y vuelve", async () => {
    const view = render(withQuery(<CajaEntregarScreen />));
    await waitFor(() => view.getByText("Carlos Admin"));
    // La propia caja no es destino.
    expect(view.queryByText("Ana Pérez")).toBeNull();
    const principal = view.getByProps({ accessibilityLabel: "Caja de Carlos Admin (Caja principal)" });
    expect(principal.props.accessibilityState).toEqual({ selected: true });
    expect(view.getByProps({ accessibilityLabel: "Caja de Luis Gómez" }).props.accessibilityState).toEqual({
      selected: false,
    });
    view.getByText("Caja principal");
    expect(view.getByProps({ placeholder: "Monto a entregar" }).props.value).toBe("520.000");
    view.getByText("Tu caja quedará con $0.");

    view.changeText({ placeholder: "Monto a entregar" }, "600.000");
    view.getByText("No puedes entregar más del efectivo de la caja ($520.000).");
    expect(view.isDisabled(boton(view))).toBe(true);
    view.changeText({ placeholder: "Monto a entregar" }, "0");
    view.getByText("El monto debe ser mayor a cero.");

    view.changeText({ placeholder: "Monto a entregar" }, "200.000");
    view.press(view.getByProps({ accessibilityLabel: "Caja de Luis Gómez" }));
    expect(view.getByProps({ accessibilityLabel: "Caja de Luis Gómez" }).props.accessibilityState).toEqual({
      selected: true,
    });
    view.changeText({ placeholder: "Observaciones de la entrega (opcional)" }, " Sobres ");
    view.press(boton(view));
    expect(lastAlert()[1]).toBe("¿Entregar $200.000 a la caja de Luis Gómez?");
    confirmLast();
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(apiFetch).toHaveBeenCalledWith("caja/sesiones/s1/entregar", {
      method: "POST",
      body: { destinoSesionId: "s2", monto: 200000, observaciones: "Sobres" },
    });
    expect(lastAlert()[0]).toBe("Efectivo entregado");
    expect(lastAlert()[1]).toBe("Entregaste $200.000 a la caja de Luis Gómez.");
  });

  it("CAJA_EFECTIVO_INSUFICIENTE se explica en la pantalla, sin volver", async () => {
    const view = render(withQuery(<CajaEntregarScreen />));
    await waitFor(() => view.getByText("Carlos Admin"));
    apiFetch.mockRejectedValueOnce(
      new ApiError(400, "No hay suficiente efectivo", {
        code: "CAJA_EFECTIVO_INSUFICIENTE",
        details: { disponible: 300000 },
      }),
    );
    view.press(boton(view));
    confirmLast();
    await waitFor(() => view.getByText("No hay suficiente efectivo en la caja: hay $300.000 disponibles."));
    expect(router.back).not.toHaveBeenCalled();
  });

  it("CAJA_SESION_NO_ABIERTA del destino pide elegir otra caja", async () => {
    const view = render(withQuery(<CajaEntregarScreen />));
    await waitFor(() => view.getByText("Carlos Admin"));
    apiFetch.mockRejectedValueOnce(
      new ApiError(409, "La caja de Carlos Admin ya no está abierta", { code: "CAJA_SESION_NO_ABIERTA" }),
    );
    view.press(boton(view));
    confirmLast();
    await waitFor(() =>
      view.getByText("La caja de Carlos Admin ya no está abierta. Actualiza la lista y elige otra caja."),
    );
    expect(router.back).not.toHaveBeenCalled();
  });

  it("sin otra caja abierta muestra el estado vacío", async () => {
    abiertas = [cajasAbiertas[1]];
    const view = render(withQuery(<CajaEntregarScreen />));
    await waitFor(() => view.getByText("No hay otra caja abierta"));
    // Solo el título: sin monto ni botón de entregar.
    expect(view.queryAllByText("Entregar efectivo")).toHaveLength(1);
    expect(view.queryAll((n) => n.props.placeholder === "Monto a entregar")).toHaveLength(0);
    view.press("Actualizar cajas abiertas");
  });

  it("sin caja abierta lo indica", async () => {
    actual = { sesion: null, resumen: null };
    const view = render(withQuery(<CajaEntregarScreen />));
    await waitFor(() => view.getByText("No tienes una caja abierta"));
  });
});

describe("caja principal", () => {
  it("un administrador puede abrirla como principal", async () => {
    signInAs(makeUser(CAJA_TODOS, ["caja"], ADMIN));
    actual = { sesion: null, resumen: null };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Recibe el efectivo que entregan las demás cajas"));
    view.changeText({ placeholder: "Base inicial" }, "0");
    view.fire(view.getByProps({ accessibilityLabel: "Caja principal" }), "onValueChange", true);
    view.press(view.queryAllByText("Abrir caja").at(-1)!);
    expect(lastAlert()[1]).toBe("¿Abrir tu caja principal con una base de $0?");
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/abrir", {
        method: "POST",
        body: { baseInicial: 0, almacenId: "a1", esPrincipal: true },
      }),
    );
  });

  it("CAJA_PRINCIPAL_YA_ABIERTA se muestra en el formulario", async () => {
    signInAs(makeUser(CAJA_TODOS, ["caja"], ADMIN));
    actual = { sesion: null, resumen: null };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Recibe el efectivo que entregan las demás cajas"));
    view.changeText({ placeholder: "Base inicial" }, "0");
    view.fire(view.getByProps({ accessibilityLabel: "Caja principal" }), "onValueChange", true);
    apiFetch.mockRejectedValueOnce(
      new ApiError(409, "Ya hay una caja principal abierta (Carlos Admin). Ciérrala o abre una caja normal.", {
        code: "CAJA_PRINCIPAL_YA_ABIERTA",
      }),
    );
    view.press(view.queryAllByText("Abrir caja").at(-1)!);
    confirmLast();
    await waitFor(() =>
      view.getByText("Ya hay una caja principal abierta (Carlos Admin). Ciérrala o abre una caja normal."),
    );
    expect(lastAlert()[0]).not.toBe("No se pudo completar");
  });

  it("un cajero no ve la opción de caja principal", async () => {
    signInAs(makeUser(CAJA_TODOS, ["caja"], { rol: { id: "r2", codigo: "cajero", nombre: "Cajero" } }));
    actual = { sesion: null, resumen: null };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Base inicial"));
    expect(view.queryByText("Caja principal")).toBeNull();
    view.changeText({ placeholder: "Base inicial" }, "0");
    view.press(view.queryAllByText("Abrir caja").at(-1)!);
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/abrir", {
        method: "POST",
        body: { baseInicial: 0, almacenId: "a1" },
      }),
    );
  });

  it("insignia en la caja abierta, el historial y el detalle", async () => {
    actual = { sesion: { ...sesionAbierta, esPrincipal: true }, resumen };
    const caja = render(withQuery(<CajaScreen />));
    await waitFor(() => caja.getByText("Caja principal"));
    caja.unmount();

    const historial = render(withQuery(<CajaHistorialScreen />));
    await waitFor(() => historial.getByText("Caja principal"));
    historial.unmount();

    useLocalSearchParams.mockReturnValue({ id: "p1" });
    const detalle = render(withQuery(<CajaDetailScreen />));
    await waitFor(() => detalle.getByText("Caja principal"));
  });

  it("una caja normal no lleva la insignia", async () => {
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Caja abierta · Ana Pérez"));
    expect(view.queryByText("Caja principal")).toBeNull();
  });
});

describe("acceso a la entrega desde la caja abierta", () => {
  it("con caja:movimientos o caja:cerrar abre la pantalla de entrega", async () => {
    signInAs(makeUser(["caja:cerrar"], ["caja"]));
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Entregar efectivo"));
    view.press("Entregar efectivo");
    expect(router.push).toHaveBeenLastCalledWith("/(app)/caja/entregar");
  });

  it("sin esos permisos no se ofrece", async () => {
    signInAs(makeUser(["caja:abrir", "caja:ver"], ["caja"]));
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Caja abierta · Ana Pérez"));
    expect(view.queryByText("Entregar efectivo")).toBeNull();
  });
});

describe("movimientos de una entrega entre cajas", () => {
  it("icono de traspaso, etiquetas con el motivo y sin Anular", async () => {
    actual = { sesion: sesionAbierta, resumen: { ...resumen, movimientos: movimientosTraspaso } };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Entrega a otra caja"));
    view.getByText("Entrega a la caja de Carlos Admin");
    view.getByText("Recibido de otra caja");
    view.getByText("Recibido de la caja de Luis Gómez · Sencillo");
    const filas = view.queryAll((n) => n.props.accessibilityLabel === "Entrega a otra caja · $200.000");
    expect(filas).toHaveLength(1);
    expect(textOf(filas[0])).toContain("− $200.000");
    const iconos = (n: (typeof filas)[number]): string[] =>
      n.children.flatMap((c) => (typeof c === "string" ? [] : [String(c.props.name ?? ""), ...iconos(c)]));
    expect(iconos(filas[0])).toContain("swap-horiz");
    // Son del usuario y están vigentes, pero un traspaso no se anula por separado.
    expect(view.queryAllByText(/^Anular /)).toHaveLength(0);
  });
});

describe("cierre con entrega previa", () => {
  const activarEntrega = async (view: ReturnType<typeof render>) => {
    view.fire(
      view.getByProps({ accessibilityLabel: "Entregar el efectivo a otra caja antes de cerrar" }),
      "onValueChange",
      true,
    );
    await waitFor(() => view.getByText("Carlos Admin"));
  };

  it("entrega primero y cierra con el contado que queda", async () => {
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() => view.getByText("Entregar el efectivo a otra caja antes de cerrar"));
    expect(apiFetch).not.toHaveBeenCalledWith("caja/sesiones/abiertas");
    await activarEntrega(view);
    view.getByText("Se entregarán $520.000 a la caja de Carlos Admin y la caja quedará con $0");
    expect(view.getByProps({ placeholder: "Efectivo contado" }).props.value).toBe("0");
    view.changeText({ placeholder: "Monto a entregar" }, "500.000");
    view.getByText("Se entregarán $500.000 a la caja de Carlos Admin y la caja quedará con $20.000");
    expect(view.getByProps({ placeholder: "Efectivo contado" }).props.value).toBe("20.000");
    view.press("Entregar y cerrar caja");
    expect(lastAlert()[1]).toMatch(/^Se entregarán \$500\.000 a la caja de Carlos Admin y luego se cerrará tu caja: contado \$20\.000 · Caja cuadrada\./);
    confirmLast();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/(app)/caja/s1?cerrada=1"));
    expect(posts()).toEqual(["caja/sesiones/s1/entregar", "caja/sesiones/s1/cerrar"]);
    expect(apiFetch).toHaveBeenCalledWith("caja/sesiones/s1/entregar", {
      method: "POST",
      body: { destinoSesionId: "p1", monto: 500000 },
    });
    expect(apiFetch).toHaveBeenCalledWith("caja/sesiones/s1/cerrar", {
      method: "POST",
      body: { efectivoContado: 20000 },
    });
  });

  it("si la entrega falla no cierra y muestra el error", async () => {
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() => view.getByText("Entregar el efectivo a otra caja antes de cerrar"));
    await activarEntrega(view);
    apiFetch.mockRejectedValueOnce(
      new ApiError(400, "x", { code: "CAJA_EFECTIVO_INSUFICIENTE", details: { disponible: 400000 } }),
    );
    view.press("Entregar y cerrar caja");
    confirmLast();
    await waitFor(() => view.getByText("No hay suficiente efectivo en la caja: hay $400.000 disponibles."));
    expect(posts()).toEqual(["caja/sesiones/s1/entregar"]);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("un error inesperado de la entrega tampoco cierra", async () => {
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() => view.getByText("Entregar el efectivo a otra caja antes de cerrar"));
    await activarEntrega(view);
    apiFetch.mockRejectedValueOnce(new Error("Sin conexión"));
    view.press("Entregar y cerrar caja");
    confirmLast();
    await waitFor(() => expect(lastAlert()[0]).toBe("No se pudo completar"));
    expect(posts()).toEqual(["caja/sesiones/s1/entregar"]);
  });

  it("si la entrega salió y el cierre falla, no se vuelve a entregar", async () => {
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() => view.getByText("Entregar el efectivo a otra caja antes de cerrar"));
    await activarEntrega(view);
    view.changeText({ placeholder: "Monto a entregar" }, "500.000");
    apiFetch.mockImplementationOnce(async () => ({
      sesion: sesionAbierta,
      resumen: { ...resumen, efectivo: { ...resumen.efectivo, esperado: 20000 } },
    }));
    apiFetch.mockRejectedValueOnce(new ApiError(400, "x", { code: "CAJA_OBSERVACIONES_REQUERIDAS" }));
    view.press("Entregar y cerrar caja");
    confirmLast();
    await waitFor(() => view.getByText("Entregaste $500.000 a la caja de Carlos Admin"));
    view.press(view.queryAllByText("Cerrar caja").at(-1)!);
    confirmLast();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/(app)/caja/s1?cerrada=1"));
    expect(posts()).toEqual([
      "caja/sesiones/s1/entregar",
      "caja/sesiones/s1/cerrar",
      "caja/sesiones/s1/cerrar",
    ]);
  });

  it("sin otra caja abierta no deja cerrar con la entrega activa", async () => {
    abiertas = [cajasAbiertas[1]];
    const view = render(withQuery(<CajaCerrarScreen />));
    await waitFor(() => view.getByText("Entregar el efectivo a otra caja antes de cerrar"));
    view.fire(
      view.getByProps({ accessibilityLabel: "Entregar el efectivo a otra caja antes de cerrar" }),
      "onValueChange",
      true,
    );
    await waitFor(() => view.getByText("No hay otra caja abierta"));
    expect(view.isDisabled("Entregar y cerrar caja")).toBe(true);
  });
});
