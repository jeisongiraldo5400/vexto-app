import { metodosDeCaja, type MetodoCobro } from "@/admin/cash-register/cobro";
import { formatCurrency } from "@/core/format";
import { apiFetch } from "@/core/http/api";
import { ApiError } from "@/core/http/api-error";
import { postIdempotent } from "@/core/http/idempotent";
import type { AuthUser } from "@/core/types";
import { toLocalYmd } from "@/core/utils/date";

/** Estados del backend (`EstadoVenta`), en minúsculas. */
export type EstadoVenta =
  | "pendiente"
  | "pagada"
  | "cancelada"
  | "parcial"
  | "separado";

export type VentaItem = {
  productoId: string;
  productoNombre: string;
  productoCodigo: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  impuesto: number;
  total: number;
};

/** `VentaResponseDto` de `GET /ventas` y `GET /ventas/numero/:numero`. */
export type Venta = {
  id: string;
  numeroFactura: string;
  clienteId: string | null;
  clienteNombre: string;
  usuarioId: string;
  usuarioNombre: string;
  almacenId: string;
  almacenNombre: string;
  fecha: string;
  items: VentaItem[];
  subtotal: number;
  impuesto: number;
  total: number;
  estado: EstadoVenta;
  metodoPagoId: string;
  metodoPagoNombre: string;
  metodosPagoNombres: string[];
  observaciones?: string | null;
  esCredito?: boolean;
  creditoId?: string | null;
  saldoPendiente?: number | null;
  estadoCredito?: string | null;
  /** Devoluciones del cliente sobre la venta (no cambian `estado`). */
  devolucion: DevolucionVenta;
};

export type DevolucionVenta = "ninguna" | "parcial" | "total";

/** Pago de `PagoResponseDto` (solo los campos que usa la app). */
export type PagoVenta = {
  id: string;
  monto: number;
  metodoPagoId: string;
  metodoPagoNombre: string;
  estado: string;
  fechaPago: string;
  usuarioNombre?: string;
};

/** `VentaDetallesResponseDto` de `GET /ventas/detalles/:id`. */
export type VentaDetalle = Venta & {
  pagos: PagoVenta[];
  totalPagado: number;
  saldoPendiente: number;
  /** Lo cobrado que aún puede devolverse (tope del reembolso al anular). */
  saldoReembolsable: number;
};

export const VENTAS_PAGE_SIZE = 20;

const num = (v: unknown) => Number(v ?? 0) || 0;
const numOrNull = (v: unknown) => {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function toVenta(raw: Record<string, unknown>): Venta {
  const r = raw as Partial<Venta> & Record<string, unknown>;
  return {
    ...(r as Venta),
    clienteNombre: String(r.clienteNombre ?? ""),
    usuarioNombre: String(r.usuarioNombre ?? ""),
    almacenNombre: String(r.almacenNombre ?? ""),
    fecha: String(r.fecha ?? r.createdAt ?? ""),
    estado: String(r.estado ?? "").toLowerCase() as EstadoVenta,
    items: (Array.isArray(r.items) ? r.items : []).map((i) => ({
      ...i,
      cantidad: num(i.cantidad),
      precioUnitario: num(i.precioUnitario),
      subtotal: num(i.subtotal),
      impuesto: num(i.impuesto),
      total: num(i.total),
    })),
    subtotal: num(r.subtotal),
    impuesto: num(r.impuesto),
    total: num(r.total),
    metodosPagoNombres: Array.isArray(r.metodosPagoNombres)
      ? r.metodosPagoNombres.filter(
          (n): n is string => typeof n === "string" && !!n.trim(),
        )
      : [],
    saldoPendiente: numOrNull(r.saldoPendiente),
    devolucion:
      r.devolucion === "parcial" || r.devolucion === "total" ? r.devolucion : "ninguna",
  };
}

export function toVentaDetalle(raw: Record<string, unknown>): VentaDetalle {
  const v = toVenta(raw);
  const pagos = (Array.isArray(raw.pagos) ? raw.pagos : []) as PagoVenta[];
  return {
    ...v,
    pagos: pagos.map((p) => ({
      ...p,
      monto: num(p.monto),
      estado: String(p.estado ?? "").toLowerCase(),
    })),
    totalPagado: num(raw.totalPagado),
    saldoPendiente: num(raw.saldoPendiente),
    saldoReembolsable: num(raw.saldoReembolsable ?? raw.totalPagado),
  };
}

// ---------------------------------------------------------------------------
// Etiquetas y filtros
// ---------------------------------------------------------------------------

export const ESTADO_VENTA_LABEL: Record<string, string> = {
  pendiente: "Pendiente",
  parcial: "Parcial",
  pagada: "Pagada",
  cancelada: "Anulada",
  separado: "Separado",
};

/**
 * Estado de devolución visible ("Devuelta" / "Devolución parcial"), o null. Una venta
 * anulada ya se ve como "Anulada" y no lo lleva.
 */
export function devolucionVentaLabel(
  v: Pick<Venta, "estado" | "devolucion">,
): string | null {
  if (v.estado === "cancelada") return null;
  if (v.devolucion === "total") return "Devuelta";
  if (v.devolucion === "parcial") return "Devolución parcial";
  return null;
}

/** Estado visible: una venta a crédito no anulada se muestra como "Crédito". */
export function estadoVentaLabel(
  v: Pick<Venta, "estado" | "esCredito">,
): string {
  if (v.esCredito && v.estado !== "cancelada") return "Crédito";
  return ESTADO_VENTA_LABEL[v.estado] ?? (v.estado || "—");
}

export function metodosPagoTexto(
  v: Pick<Venta, "metodosPagoNombres" | "metodoPagoNombre">,
): string {
  const nombres = v.metodosPagoNombres.length
    ? v.metodosPagoNombres
    : v.metodoPagoNombre
      ? [v.metodoPagoNombre]
      : [];
  return nombres.join(", ") || "—";
}

export const ESTADO_VENTA_FILTROS = [
  { value: "", label: "Todas" },
  { value: "pagada", label: "Pagadas" },
  { value: "pendiente", label: "Pendientes" },
  { value: "parcial", label: "Parciales" },
  { value: "cancelada", label: "Anuladas" },
];

export type RangoFechas = "hoy" | "ayer" | "7d" | "30d";

export const RANGO_FILTROS: { value: RangoFechas; label: string }[] = [
  { value: "hoy", label: "Hoy" },
  { value: "ayer", label: "Ayer" },
  { value: "7d", label: "7 días" },
  { value: "30d", label: "30 días" },
];

/** Rango `YYYY-MM-DD` (fecha local) para `fechaDesde`/`fechaHasta`. */
export function rangoFechas(
  rango: RangoFechas,
  hoy: Date = new Date(),
): { fechaDesde: string; fechaHasta: string } {
  const dias = (n: number) => {
    const d = new Date(hoy);
    d.setDate(d.getDate() - n);
    return toLocalYmd(d);
  };
  switch (rango) {
    case "ayer":
      return { fechaDesde: dias(1), fechaHasta: dias(1) };
    case "7d":
      return { fechaDesde: dias(6), fechaHasta: dias(0) };
    case "30d":
      return { fechaDesde: dias(29), fechaHasta: dias(0) };
    default:
      return { fechaDesde: dias(0), fechaHasta: dias(0) };
  }
}

// ---------------------------------------------------------------------------
// Llamadas a la API
// ---------------------------------------------------------------------------

export type VentasFiltros = {
  rango: RangoFechas;
  estado: string;
  pagina: number;
};

/** `GET /ventas?pagina&limite&estado&fechaDesde&fechaHasta` → `{ ventas, total }`. */
export async function fetchVentas({ rango, estado, pagina }: VentasFiltros) {
  const q = new URLSearchParams({
    pagina: String(pagina),
    limite: String(VENTAS_PAGE_SIZE),
    ...rangoFechas(rango),
  });
  if (estado) q.set("estado", estado);
  const data = await apiFetch<{
    ventas: Record<string, unknown>[];
    total: number;
  }>(`ventas?${q.toString()}`);
  return {
    ventas: (data?.ventas ?? []).map(toVenta),
    total: num(data?.total),
  };
}

/** `GET /ventas/numero/:numeroFactura`; `null` si no existe (404). */
export async function fetchVentaPorNumero(
  numeroFactura: string,
): Promise<Venta | null> {
  try {
    const raw = await apiFetch<Record<string, unknown>>(
      `ventas/numero/${encodeURIComponent(numeroFactura.trim())}`,
    );
    return toVenta(raw);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

/** `GET /ventas/detalles/:id`: venta, pagos, total pagado y saldo reembolsable. */
export async function fetchVentaDetalle(id: string) {
  const raw = await apiFetch<Record<string, unknown>>(`ventas/detalles/${id}`);
  return toVentaDetalle(raw);
}

export type Reembolso = { metodoPagoId: string; monto: number };
export type AnularVentaPayload = { motivo: string; reembolsos?: Reembolso[] };

/** `POST /ventas/:id/anular` (sin cuerpo de respuesta). */
export function anularVenta(
  id: string,
  body: AnularVentaPayload,
  intent?: string,
) {
  return postIdempotent<void>(`ventas/${id}/anular`, body, intent);
}

// ---------------------------------------------------------------------------
// Reglas de anulación (las mismas que valida el backend)
// ---------------------------------------------------------------------------

export const MIN_MOTIVO_ANULACION = 5;
export const MAX_MOTIVO_ANULACION = 500;

export const VENTA_ANULACION_FUERA_DE_PLAZO = "VENTA_ANULACION_FUERA_DE_PLAZO";
export const VENTA_REEMBOLSO_INCOMPLETO = "VENTA_REEMBOLSO_INCOMPLETO";
export const CAJA_REEMBOLSO_EXCEDE = "CAJA_REEMBOLSO_EXCEDE";

export const MENSAJE_ANULACION_FUERA_DE_PLAZO =
  "Solo se anulan ventas pagadas el mismo día. Para corregir esta venta registra una devolución.";

const ROLES_ADMINISTRADOR = ["admin", "administrador", "super_admin"];

/** Administrador de la empresa (mismo criterio que `esRolAdministradorTenant` del backend). */
export function esAdministrador(user: AuthUser | null | undefined): boolean {
  return ROLES_ADMINISTRADOR.includes(
    (user?.rol?.codigo ?? "").trim().toLowerCase(),
  );
}

/** Puede anular: administrador y con `ventas:eliminar` o `pos:eliminar` (guard del backend). */
export function puedeAnularVentas(user: AuthUser | null | undefined): boolean {
  return (
    esAdministrador(user) &&
    ["ventas:eliminar", "pos:eliminar"].some((p) => user?.permisos?.includes(p))
  );
}

/** Día de negocio (America/Bogota); si el motor no soporta zonas, la fecha local. */
function diaNegocio(d: Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bogota",
    }).format(d);
  } catch {
    return toLocalYmd(d);
  }
}

export function esMismoDiaNegocio(fecha: string, ahora: Date = new Date()) {
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return false;
  return diaNegocio(d) === diaNegocio(ahora);
}

export type AnulacionVenta = {
  visible: boolean;
  permitida: boolean;
  motivoBloqueo?: string;
};

/**
 * - Pendiente/parcial: se anula sin límite de fecha.
 * - Pagada: en cualquier momento (sin límite de fecha).
 * - Anulada/separado: no aplica.
 */
export function getAnulacionVenta(
  v: Pick<Venta, "estado" | "fecha">,
  ahora: Date = new Date(),
): AnulacionVenta {
  if (v.estado === "pendiente" || v.estado === "parcial")
    return { visible: true, permitida: true };
  // Sin límite de fecha: una venta pagada se puede anular en cualquier momento.
  if (v.estado === "pagada") return { visible: true, permitida: true };
  return { visible: false, permitida: false };
}

const aCentavos = (n: number) => Math.round(n * 100);
const deCentavos = (c: number) => c / 100;

export type LineaReembolso = {
  metodoPagoId: string;
  metodoPagoNombre: string;
  monto: number;
};

/**
 * Reembolso propuesto: lo que pagó el cliente por cada método (pagos completados),
 * sin métodos que no mueven dinero de caja y recortado a `maximo` desde la última línea.
 */
export function sugerirReembolsos(
  pagos: Pick<
    PagoVenta,
    "metodoPagoId" | "metodoPagoNombre" | "monto" | "estado"
  >[],
  maximo: number,
  metodos: MetodoCobro[] = [],
): LineaReembolso[] {
  const permitidos = new Set(metodosDeCaja(metodos).map((m) => m.id));
  const conocidos = new Set(metodos.map((m) => m.id));
  const porMetodo = new Map<string, LineaReembolso>();
  for (const p of pagos) {
    if (!p.metodoPagoId || p.estado !== "completado") continue;
    if (conocidos.has(p.metodoPagoId) && !permitidos.has(p.metodoPagoId))
      continue;
    const actual = porMetodo.get(p.metodoPagoId);
    porMetodo.set(p.metodoPagoId, {
      metodoPagoId: p.metodoPagoId,
      metodoPagoNombre: p.metodoPagoNombre || "Método",
      monto: deCentavos(aCentavos(actual?.monto ?? 0) + aCentavos(p.monto)),
    });
  }
  const lineas = [...porMetodo.values()].filter((l) => l.monto > 0);
  let exceso =
    lineas.reduce((t, l) => t + aCentavos(l.monto), 0) -
    aCentavos(Math.max(0, maximo));
  for (let i = lineas.length - 1; i >= 0 && exceso > 0; i--) {
    const c = aCentavos(lineas[i].monto);
    const descuento = Math.min(c, exceso);
    lineas[i] = { ...lineas[i], monto: deCentavos(c - descuento) };
    exceso -= descuento;
  }
  return lineas.filter((l) => l.monto > 0);
}

export function totalReembolso(lineas: { monto: number }[]): number {
  return deCentavos(
    lineas.reduce(
      (t, l) => t + (Number.isFinite(l.monto) ? aCentavos(l.monto) : 0),
      0,
    ),
  );
}

/**
 * `null` si el reembolso es válido. `requerido` (venta pagada con caja) exige devolver
 * exactamente ese total; `maximo` es el tope de lo reembolsable.
 */
export function validarReembolsos(
  lineas: { monto: number }[],
  maximo: number,
  requerido: boolean,
): string | null {
  if (lineas.some((l) => !Number.isFinite(l.monto) || l.monto < 0))
    return "Revisa los montos del reembolso.";
  const total = aCentavos(totalReembolso(lineas));
  if (total > aCentavos(maximo))
    return `El reembolso no puede superar ${formatCurrency(maximo)}.`;
  if (requerido && total !== aCentavos(maximo))
    return `Para anular una venta pagada debes devolver todo lo cobrado: ${formatCurrency(maximo)}.`;
  if (!requerido && total === 0)
    return "Indica el monto a reembolsar.";
  return null;
}

/** Traduce los errores de negocio de la anulación; `CAJA_NO_ABIERTA` sigue intacto. */
export function errorAnulacion(e: unknown): unknown {
  if (!(e instanceof ApiError)) return e;
  if (e.code === VENTA_ANULACION_FUERA_DE_PLAZO)
    return new Error(MENSAJE_ANULACION_FUERA_DE_PLAZO);
  if (e.code === VENTA_REEMBOLSO_INCOMPLETO) {
    const requerido = Number(e.details?.requerido);
    return new Error(
      Number.isFinite(requerido)
        ? `Para anular una venta pagada debes devolver todo lo cobrado: ${formatCurrency(requerido)}.`
        : e.message,
    );
  }
  if (e.code === CAJA_REEMBOLSO_EXCEDE) {
    const maximo = Number(e.details?.maximo);
    return new Error(
      Number.isFinite(maximo)
        ? `El reembolso supera lo permitido. Puedes devolver máximo ${formatCurrency(maximo)}.`
        : e.message,
    );
  }
  if (e.status === 403 && !e.code)
    return new Error("Solo el administrador puede anular ventas.");
  return e;
}
