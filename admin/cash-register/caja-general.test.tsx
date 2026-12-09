import { Alert } from "react-native";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CAJA_TODOS, resumen, sesionAbierta } from "@/test-utils/caja-fixtures";
import { router } from "@/test-utils/expo-router";
import { makeUser, signInAs, withQuery } from "@/test-utils/fixtures";
import { render, waitFor } from "@/test-utils/renderer";

import { CajaGeneralScreen } from "./caja-general-screen";
import { CajaPorConfirmarScreen } from "./caja-por-confirmar-screen";
import { CajaScreen } from "./caja-screen";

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
const confirmLast = () => vi.mocked(Alert.alert).mock.calls.at(-1)![2]!.at(-1)!.onPress!();

const principal = {
  sesion: { ...sesionAbierta, id: "p1", usuarioNombre: "Carlos Admin", esPrincipal: true },
  resumen: { ...resumen, efectivo: { ...resumen.efectivo, esperado: 726000 } },
};
const pendiente = {
  ...sesionAbierta,
  id: "s9",
  usuarioNombre: "Laura",
  estado: "POR_CONFIRMAR",
  cerradaAt: "2026-12-09T14:00:00Z",
  efectivoEsperado: 45000,
  efectivoContado: 45000,
  diferencia: 0,
  entregarAlConfirmar: true,
};
let general: unknown;
let actual: unknown;

beforeEach(() => {
  vi.clearAllMocks();
  signInAs(makeUser(CAJA_TODOS, ["caja"], ADMIN));
  general = {
    principal,
    saldoAnterior: 700000,
    cajas: [
      { id: "p1", usuarioNombre: "Carlos Admin", esPrincipal: true, efectivoEsperado: 726000, totalCobrado: 0, abiertaAt: "" },
      { id: "s1", usuarioNombre: "Ana Pérez", esPrincipal: false, efectivoEsperado: 45000, totalCobrado: 90000, abiertaAt: "" },
    ],
    efectivoTotal: 771000,
  };
  actual = { sesion: sesionAbierta, resumen };
  apiFetch.mockImplementation(async (path: string) => {
    if (path === "caja/general") return general;
    if (path === "caja/sesion-actual") return actual;
    if (path.startsWith("caja/sesiones?")) return { sesiones: [pendiente], total: 1 };
    if (path === "caja/sesiones/s9/confirmar-cierre") return { sesion: pendiente, resumen };
    if (path === "caja/sesiones/s9/rechazar-cierre") return { sesion: pendiente, resumen };
    if (path === "/metodos-pago") return [];
    if (path === "caja/alertas") return { umbral: 0, sesiones: [] };
    if (path.startsWith("caja/categorias")) return [];
    return null;
  });
});

describe("caja general (administrador)", () => {
  it("muestra el efectivo de la caja general, las cajas abiertas y sus acciones", async () => {
    const view = render(withQuery(<CajaGeneralScreen />));
    await waitFor(() => view.getByText("Efectivo en la caja general"));
    view.getByText("$726.000");
    view.getByText("Ana Pérez");
    view.getByText("Cierres por confirmar (1)");
    view.press("Pasar a otra caja");
    expect(router.push).toHaveBeenLastCalledWith("/(app)/caja/entregar?origen=general");
  });

  it("si está cerrada ofrece abrirla con su saldo anterior", async () => {
    general = { principal: null, saldoAnterior: 700000, cajas: [], efectivoTotal: 0 };
    const view = render(withQuery(<CajaGeneralScreen />));
    await waitFor(() => view.getByText("La caja general está cerrada"));
    view.press(view.queryAllByText("Abrir caja general").at(-1)!);
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/abrir", {
        method: "POST",
        body: { esPrincipal: true },
      }),
    );
  });
});

describe("cierres por confirmar", () => {
  it("confirma el cierre de un empleado", async () => {
    const view = render(withQuery(<CajaPorConfirmarScreen />));
    await waitFor(() => view.getByText("Laura"));
    view.press(view.queryAllByText("Confirmar cierre").at(-1)!);
    confirmLast();
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/sesiones/s9/confirmar-cierre", {
        method: "POST",
        body: {},
      }),
    );
  });

  it("rechaza con un motivo", async () => {
    const view = render(withQuery(<CajaPorConfirmarScreen />));
    await waitFor(() => view.getByText("Laura"));
    view.press("Rechazar");
    view.changeText({ placeholder: "Motivo del rechazo" }, "Vuelve a contar");
    view.press("Rechazar cierre");
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("caja/sesiones/s9/rechazar-cierre", {
        method: "POST",
        body: { motivo: "Vuelve a contar" },
      }),
    );
  });
});

describe("empleado con el cierre pendiente o rechazado", () => {
  it("ve que su cierre espera al administrador", async () => {
    signInAs(makeUser(CAJA_TODOS, ["caja"]));
    actual = { sesion: null, resumen: null, cierrePendiente: { sesion: pendiente, resumen } };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Cierre por confirmar"));
  });

  it("ve el motivo del rechazo en su caja", async () => {
    signInAs(makeUser(CAJA_TODOS, ["caja"]));
    actual = {
      sesion: { ...sesionAbierta, motivoRechazo: "Faltan billetes", rechazadaPorNombre: "Carlos" },
      resumen,
    };
    const view = render(withQuery(<CajaScreen />));
    await waitFor(() => view.getByText("Carlos rechazó tu cierre"));
    view.getByText("Faltan billetes. Revisa el efectivo y ciérrala de nuevo.");
  });
});
