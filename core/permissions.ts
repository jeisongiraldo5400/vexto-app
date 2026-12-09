import type { AuthUser } from "./types";

/** Administrador de la empresa (mismo criterio que `esRolAdministradorTenant` del backend). */
export function esRolAdministrador(user: AuthUser | null | undefined): boolean {
  return ["admin", "administrador", "super_admin"].includes(
    (user?.rol?.codigo ?? "").trim().toLowerCase(),
  );
}

export function canAccess(
  user: AuthUser | null,
  module: string,
  ...permissions: string[]
) {
  return (
    !!user &&
    (module === "core" || !!user.modulosHabilitados?.includes(module)) &&
    permissions.some((p) => user.permisos?.includes(p))
  );
}

/** Primeros tres segmentos de la ruta (`/clientes/nuevo` → `["clientes", "nuevo", ""]`). */
function segments(path: string) {
  const parts = path.split("?")[0].split("/").filter((p) => p && !p.startsWith("("));
  return [parts[0] ?? "", parts[1] ?? "", parts[2] ?? ""] as const;
}

/** Módulos de gestión: [licencia, permiso de lista, permiso de alta, permiso del detalle]. */
const MANAGEMENT: Record<string, [string, string, string, string]> = {
  clientes: ["clientes", "clientes:ver", "clientes:crear", "clientes:editar"],
  separados: ["ventas", "separados:ver", "separados:crear", "separados:ver"],
  creditos: ["ventas", "ventas:ver", "ventas:crear", "ventas:ver"],
  pagos: ["pagos", "pagos:ver", "pagos:crear", "pagos:ver"],
  devoluciones: [
    "ventas",
    "devoluciones:ver",
    "devoluciones:crear",
    "devoluciones:ver",
  ],
};

/** Permisos del módulo `caja`; cualquiera de ellos deja ver la caja propia. */
export const CAJA_PERMISOS = [
  "caja:ver",
  "caja:abrir",
  "caja:cerrar",
  "caja:movimientos",
  "caja:aprobar",
];

export function canOpenPath(user: AuthUser | null, path: string) {
  const [first, second, third] = segments(path);
  // Caja: opt-in por empresa. El cierre exige `caja:cerrar`; entregar efectivo a otra
  // caja, `caja:movimientos` o `caja:cerrar`; el resto, cualquier permiso.
  // Caja general y cierres por confirmar: solo el administrador.
  if (first === "caja" && (second === "general" || second === "por-confirmar"))
    return esRolAdministrador(user) && canAccess(user, "caja", ...CAJA_PERMISOS);
  if (first === "caja")
    return canAccess(
      user,
      "caja",
      ...(second === "cerrar"
        ? ["caja:cerrar"]
        : second === "entregar"
          ? ["caja:movimientos", "caja:cerrar"]
          : CAJA_PERMISOS),
    );
  // Historial de ventas: GET /ventas acepta ventas:ver o pos:ver.
  if (first === "ventas")
    return canAccess(user, "ventas", "ventas:ver", "pos:ver");
  const managed = MANAGEMENT[first];
  if (managed) {
    const [module, list, create, detail] = managed;
    const permission = !second
      ? list
      : second === "nuevo" || second === "nueva"
        ? create
        : detail;
    return canAccess(user, module, permission);
  }
  if (first === "perfil") return !!user;
  // Balance general: solo administradores con reportes:ver (lo exige también el backend).
  if (first === "balance")
    return esRolAdministrador(user) && canAccess(user, "reportes", "reportes:ver");
  if (first === "inventario") {
    if (second === "movimiento")
      return canAccess(user, "inventario", "inventario:crear", "inventario:editar");
    // Entradas de mercancía: registrar exige inventario:crear; lista y detalle, inventario:ver.
    if (second === "entradas" && third === "nueva")
      return canAccess(user, "inventario", "inventario:crear");
    return canAccess(user, "inventario", "inventario:ver");
  }
  if (path.includes("productos"))
    return canAccess(user, "inventario", "productos:ver");
  if (path.includes("reparacion/nueva"))
    return canAccess(user, "reparaciones", "reparaciones:crear");
  if (path.includes("reparaci"))
    return canAccess(user, "reparaciones", "reparaciones:ver");
  if (path.includes("gastos")) return canAccess(user, "finanzas", "gastos:ver");
  // Solo para empresas con el módulo "Venta por chat" contratado (no basta con el POS).
  if (path.includes("chat-venta"))
    return canAccess(user, "chat_ventas", "ventas:crear", "pos:crear");
  if (path.endsWith("/venta"))
    return canAccess(user, "pos", "ventas:crear", "pos:crear");
  return true;
}
