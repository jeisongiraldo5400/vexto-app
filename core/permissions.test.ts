import { describe, expect, it } from "vitest";
import { canAccess, canOpenPath } from "./permissions";
import type { AuthUser } from "./types";

const user = (permisos: string[], modulosHabilitados: string[]): AuthUser => ({
  id: "u",
  email: "u@test",
  fullName: null,
  roleId: "r",
  permisos,
  modulosHabilitados,
});
describe("acceso móvil por permisos y licencia", () => {
  it("no muestra módulos con permiso pero sin licencia", () => {
    expect(canOpenPath(user(["gastos:ver"], []), "/gastos")).toBe(false);
    expect(canOpenPath(user(["reparaciones:ver"], []), "/reparacion/id")).toBe(
      false,
    );
  });
  it("no concede gastos por rol o licencia sin permiso", () => {
    expect(
      canAccess(
        {
          ...user([], ["finanzas"]),
          rol: { id: "r", codigo: "admin", nombre: "Admin" },
        },
        "finanzas",
        "gastos:ver",
      ),
    ).toBe(false);
  });
  it("separa recepción de consulta de órdenes", () => {
    const reception = user(["reparaciones:crear"], ["reparaciones"]);
    expect(canOpenPath(reception, "/reparacion/nueva")).toBe(true);
    expect(canOpenPath(reception, "/reparacion/id")).toBe(false);
  });
  it("inventario: ver requiere inventario:ver; registrar movimientos, crear o editar", () => {
    expect(canOpenPath(user(["inventario:ver"], ["inventario"]), "/inventario")).toBe(true);
    expect(canOpenPath(user([], ["inventario"]), "/inventario")).toBe(false);
    expect(canOpenPath(user(["inventario:ver"], ["inventario"]), "/inventario/movimiento")).toBe(false);
    expect(canOpenPath(user(["inventario:crear"], ["inventario"]), "/inventario/movimiento")).toBe(true);
    expect(canOpenPath(user(["inventario:ver"], []), "/inventario")).toBe(false);
  });
  it("entradas de mercancía: lista y detalle con inventario:ver; nueva con inventario:crear", () => {
    const ver = user(["inventario:ver"], ["inventario"]);
    const crear = user(["inventario:crear"], ["inventario"]);
    expect(canOpenPath(ver, "/inventario/entradas")).toBe(true);
    expect(canOpenPath(ver, "/(app)/inventario/entradas/abc-123")).toBe(true);
    expect(canOpenPath(ver, "/inventario/entradas/nueva")).toBe(false);
    expect(canOpenPath(crear, "/inventario/entradas/nueva?productoId=p1")).toBe(true);
    expect(canOpenPath(crear, "/inventario/entradas")).toBe(false);
    expect(canOpenPath(user(["inventario:crear"], []), "/inventario/entradas/nueva")).toBe(false);
    expect(canOpenPath(user(["inventario:editar"], ["inventario"]), "/inventario/entradas/nueva")).toBe(false);
  });
  it("venta por chat requiere el módulo Venta por chat y permiso de venta (no basta el POS)", () => {
    expect(canOpenPath(user([], ["chat_ventas"]), "/chat-venta")).toBe(false);
    expect(canOpenPath(user(["pos:crear"], ["pos"]), "/chat-venta")).toBe(false);
    expect(
      canOpenPath(user(["pos:crear"], ["pos", "chat_ventas"]), "/chat-venta"),
    ).toBe(true);
  });
  it("las pestañas Venta y Reparaciones conservan la lógica previa del layout", () => {
    // Lógica inline anterior de app/(app)/(tabs)/_layout.tsx.
    const legacyVenta = (u: AuthUser | null) =>
      !!(
        u?.modulosHabilitados?.includes("pos") &&
        (u?.permisos?.includes("ventas:crear") ||
          u?.permisos?.includes("pos:crear"))
      );
    const legacyReparaciones = (u: AuthUser | null) =>
      !!u?.modulosHabilitados?.includes("reparaciones") &&
      !!u?.permisos?.includes("reparaciones:ver");
    const permisos = [
      [],
      ["ventas:crear"],
      ["pos:crear"],
      ["reparaciones:ver"],
      ["reparaciones:crear"],
      ["ventas:crear", "reparaciones:ver"],
    ];
    const modulos = [
      [],
      ["pos"],
      ["reparaciones"],
      ["pos", "reparaciones"],
      ["core"],
    ];
    const cases: (AuthUser | null)[] = [null];
    for (const p of permisos) for (const m of modulos) cases.push(user(p, m));
    for (const u of cases) {
      expect(canOpenPath(u, "/venta")).toBe(legacyVenta(u));
      expect(canOpenPath(u, "/reparaciones")).toBe(legacyReparaciones(u));
    }
  });
});

describe("módulos de gestión (clientes, separados, créditos, pagos, devoluciones, perfil)", () => {
  it.each([
    ["/clientes", ["clientes:ver"], ["clientes"], true],
    ["/clientes", ["clientes:ver"], [], false],
    ["/clientes/nuevo", ["clientes:ver"], ["clientes"], false],
    ["/clientes/nuevo", ["clientes:crear"], ["clientes"], true],
    ["/clientes/abc", ["clientes:ver"], ["clientes"], false],
    ["/clientes/abc", ["clientes:editar"], ["clientes"], true],
    ["/separados", ["separados:ver"], ["ventas"], true],
    ["/separados", ["separados:ver"], ["pos"], false],
    ["/separados/nuevo", ["separados:ver"], ["ventas"], false],
    ["/separados/nuevo", ["separados:crear"], ["ventas"], true],
    ["/separados/s1", ["separados:ver"], ["ventas"], true],
    ["/creditos", ["ventas:ver"], ["ventas"], true],
    ["/creditos/c1", ["ventas:crear"], ["ventas"], false],
    ["/pagos", ["pagos:ver"], ["pagos"], true],
    ["/pagos", ["pagos:ver"], ["ventas"], false],
    ["/pagos/nuevo", ["pagos:ver"], ["pagos"], false],
    ["/pagos/nuevo", ["pagos:crear"], ["pagos"], true],
    ["/devoluciones", ["devoluciones:ver"], ["ventas"], true],
    ["/devoluciones/nueva", ["devoluciones:ver"], ["ventas"], false],
    ["/devoluciones/nueva", ["devoluciones:crear"], ["ventas"], true],
    ["/devoluciones/d1", ["devoluciones:ver"], ["ventas"], true],
  ])("%s con %j y módulos %j → %s", (path, permisos, modulos, expected) => {
    expect(canOpenPath(user(permisos, modulos), path)).toBe(expected);
  });

  it("ignora grupos de ruta y query string", () => {
    const u = user(["clientes:crear"], ["clientes"]);
    expect(canOpenPath(u, "/(app)/clientes/nuevo?x=1")).toBe(true);
  });

  it("perfil: cualquier sesión", () => {
    expect(canOpenPath(user([], []), "/perfil")).toBe(true);
    expect(canOpenPath(null, "/perfil")).toBe(false);
  });
  it("balance: solo administradores con el módulo reportes y reportes:ver", () => {
    const admin = (p: string[], m: string[]) => ({ ...user(p, m), rol: { id: "r", codigo: "admin", nombre: "Administrador" } });
    expect(canOpenPath(admin(["reportes:ver"], ["reportes"]), "/(app)/balance")).toBe(true);
    // Un cajero o vendedor con reportes:ver no lo ve.
    expect(canOpenPath(user(["reportes:ver"], ["reportes"]), "/(app)/balance")).toBe(false);
    expect(canOpenPath(admin(["reportes:ver"], []), "/balance")).toBe(false);
    // Caja general y cierres por confirmar: solo el administrador.
    expect(canOpenPath(admin(["caja:ver"], ["caja"]), "/(app)/caja/general")).toBe(true);
    expect(canOpenPath(user(["caja:ver"], ["caja"]), "/(app)/caja/general")).toBe(false);
    expect(canOpenPath(user(["caja:aprobar"], ["caja"]), "/(app)/caja/por-confirmar")).toBe(false);
    expect(canOpenPath(user(["reportes:ver"], []), "/balance")).toBe(false);
    expect(canOpenPath(user(["ventas:ver", "gastos:ver"], ["reportes", "ventas", "finanzas"]), "/balance")).toBe(false);
    expect(canOpenPath(null, "/balance")).toBe(false);
  });
  it("caja: exige el módulo y algún permiso; el cierre exige caja:cerrar", () => {
    const cajero = user(["caja:abrir", "caja:movimientos"], ["caja"]);
    for (const path of ["/caja", "/(app)/caja", "/caja/historial", "/caja/abc-123"])
      expect(canOpenPath(cajero, path), path).toBe(true);
    expect(canOpenPath(cajero, "/caja/cerrar")).toBe(false);
    expect(canOpenPath(cajero, "/caja/cerrar?id=abc")).toBe(false);
    expect(
      canOpenPath(user(["caja:cerrar"], ["caja"]), "/(app)/caja/cerrar?id=abc"),
    ).toBe(true);
    // Supervisor que solo revisa: ve el historial sin poder abrir ni cerrar.
    const supervisor = user(["caja:ver", "caja:aprobar"], ["caja"]);
    expect(canOpenPath(supervisor, "/caja/abc-123")).toBe(true);
    expect(canOpenPath(supervisor, "/caja/cerrar")).toBe(false);
  });
  it("caja: entregar efectivo exige caja:movimientos o caja:cerrar", () => {
    expect(canOpenPath(user(["caja:movimientos"], ["caja"]), "/(app)/caja/entregar")).toBe(true);
    expect(canOpenPath(user(["caja:cerrar"], ["caja"]), "/caja/entregar")).toBe(true);
    expect(canOpenPath(user(["caja:abrir", "caja:ver", "caja:aprobar"], ["caja"]), "/caja/entregar")).toBe(false);
    expect(canOpenPath(user(["caja:movimientos"], []), "/caja/entregar")).toBe(false);
  });
  it("caja: sin módulo o sin permisos de caja no se abre", () => {
    expect(canOpenPath(user(["caja:abrir", "caja:cerrar"], ["pos"]), "/caja")).toBe(false);
    expect(canOpenPath(user(["caja:cerrar"], []), "/caja/cerrar")).toBe(false);
    expect(canOpenPath(user(["pos:crear", "ventas:crear"], ["pos", "caja"]), "/caja")).toBe(false);
    expect(canOpenPath(null, "/caja")).toBe(false);
  });
  it("el módulo caja no altera el acceso al resto de rutas", () => {
    const vendedor = user(["pos:crear"], ["pos", "caja"]);
    expect(canOpenPath(vendedor, "/venta")).toBe(true);
    expect(canOpenPath(vendedor, "/perfil")).toBe(true);
    expect(canOpenPath(vendedor, "/gastos")).toBe(false);
  });
});
