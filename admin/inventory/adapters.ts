import { fetchStockAlmacen } from "@/admin/sales/adapters/sales.adapter";
import { apiFetch } from "@/core/http/api";

/** Módulo de licencia y permisos del backend (`@RequirePermissions`). */
export const INVENTARIO_MODULO = "inventario";
export const PERMISO_VER = "inventario:ver";
/** `POST /movimientos/entrada` y `/movimientos/salida`. */
export const PERMISO_CREAR = "inventario:crear";
/** `POST /stock/ajustar` y `/stock/transferir`. */
export const PERMISO_EDITAR = "inventario:editar";

export const STOCK_PAGE_SIZE = 30;
export const MOVIMIENTOS_PAGE_SIZE = 20;
/** Máximo que acepta `GET /productos/buscar`. */
const BUSQUEDA_LIMITE = 20;

export type TipoMovimiento =
  | "entrada"
  | "salida"
  | "ajuste"
  | "venta"
  | "devolucion"
  | "transferencia";

/** Tipos que se registran a mano desde la app. */
export type TipoRegistro = "entrada" | "salida" | "ajuste" | "transferencia";

export const TIPO_LABEL: Record<TipoMovimiento, string> = {
  entrada: "Entrada",
  salida: "Salida",
  ajuste: "Ajuste",
  venta: "Venta",
  devolucion: "Devolución",
  transferencia: "Traslado",
};

export const TIPO_FILTROS: { value: "" | TipoMovimiento; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "entrada", label: "Entradas" },
  { value: "salida", label: "Salidas" },
  { value: "ajuste", label: "Ajustes" },
  { value: "venta", label: "Ventas" },
  { value: "devolucion", label: "Devoluciones" },
  { value: "transferencia", label: "Traslados" },
];

/** Motivos sugeridos; el backend solo guarda `observaciones`, el motivo va al inicio. */
export const MOTIVOS: Record<TipoRegistro, string[]> = {
  entrada: ["Compra", "Reposición", "Otro"],
  salida: ["Daño", "Pérdida", "Uso interno", "Otro"],
  ajuste: ["Conteo físico", "Corrección", "Otro"],
  transferencia: ["Reabastecer almacén", "Otro"],
};

export type StockItem = {
  productoId: string;
  almacenId: string;
  nombre: string;
  codigo: string | null;
  cantidad: number;
  reservada: number;
  disponible: number;
  stockMinimo: number | null;
  bajo: boolean;
  /** El producto no tiene registro de stock en el almacén (cuenta como 0). */
  sinRegistro: boolean;
};

type StockRaw = {
  productoId: string;
  almacenId: string;
  cantidad: unknown;
  cantidadReservada?: unknown;
  cantidadDisponible?: unknown;
  producto?: {
    nombre?: string;
    codigo?: string | null;
    stockMinimo?: unknown;
  } | null;
};

export type ProductoCoincidencia = {
  id: string;
  nombre: string;
  codigo: string | null;
  codigoBarras: string | null;
};

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const numOrNull = (v: unknown) =>
  v === null || v === undefined || v === "" || !Number.isFinite(Number(v))
    ? null
    : Number(v);

/** Regla del backend (`GET /stock/bajo`): cantidad total ≤ stock mínimo del producto. */
export function esStockBajo(cantidad: number, stockMinimo: number | null) {
  return stockMinimo != null && cantidad <= stockMinimo;
}

export const claveStock = (productoId: string, almacenId: string) =>
  `${productoId}:${almacenId}`;

export function toStockItem(
  raw: StockRaw,
  extra: { nombre?: string; codigo?: string | null; bajo?: boolean } = {},
): StockItem {
  const cantidad = num(raw.cantidad);
  const reservada = num(raw.cantidadReservada);
  const stockMinimo = numOrNull(raw.producto?.stockMinimo);
  return {
    productoId: raw.productoId,
    almacenId: raw.almacenId,
    nombre: raw.producto?.nombre ?? extra.nombre ?? "Producto",
    codigo: raw.producto?.codigo ?? extra.codigo ?? null,
    cantidad,
    reservada,
    disponible:
      raw.cantidadDisponible === undefined
        ? cantidad - reservada
        : num(raw.cantidadDisponible),
    stockMinimo,
    bajo: extra.bajo ?? esStockBajo(cantidad, stockMinimo),
    sinRegistro: false,
  };
}

/** `GET /stock/almacen/:almacenId?pagina&limite&busqueda` → `{ stocks, total }`. */
export async function fetchStockAlmacenPagina(
  almacenId: string,
  busqueda: string,
  pagina: number,
) {
  const r = await fetchStockAlmacen(almacenId, busqueda, pagina, STOCK_PAGE_SIZE);
  return {
    items: (r.stocks as unknown as StockRaw[]).map((s) => toStockItem(s)),
    total: num(r.total),
  };
}

/** `GET /stock/bajo`: todos los almacenes de la empresa, con producto y almacén. */
export async function fetchStockBajo(): Promise<StockItem[]> {
  const raw = await apiFetch<StockRaw[]>("/stock/bajo");
  return (Array.isArray(raw) ? raw : []).map((s) =>
    toStockItem(s, { bajo: true }),
  );
}

/** `GET /productos/buscar?q&limite`: búsqueda tolerante (tildes, partes, errores). */
export async function buscarProductos(
  texto: string,
): Promise<ProductoCoincidencia[]> {
  const q = new URLSearchParams({ q: texto.trim(), limite: String(BUSQUEDA_LIMITE) });
  const lista = await apiFetch<ProductoCoincidencia[]>(
    `/productos/buscar?${q.toString()}`,
  );
  return (Array.isArray(lista) ? lista : []).map((p) => ({
    id: p.id,
    nombre: p.nombre,
    codigo: p.codigo ?? null,
    codigoBarras: p.codigoBarras ?? null,
  }));
}

/**
 * `POST /stock/almacen/:almacenId/por-productos` → `{ stocks }` (sin datos del
 * producto). Los productos sin registro en el almacén se devuelven en 0.
 */
export async function fetchStockDeProductos(
  almacenId: string,
  productos: ProductoCoincidencia[],
  bajos: Set<string> = new Set(),
): Promise<StockItem[]> {
  if (productos.length === 0) return [];
  const r = await apiFetch<{ stocks: StockRaw[] }>(
    `/stock/almacen/${almacenId}/por-productos`,
    { method: "POST", body: { productoIds: productos.map((p) => p.id) } },
  );
  const porId = new Map((r?.stocks ?? []).map((s) => [s.productoId, s]));
  return productos.map((p) => {
    const s = porId.get(p.id);
    const bajo = bajos.has(claveStock(p.id, almacenId));
    if (!s)
      return {
        productoId: p.id,
        almacenId,
        nombre: p.nombre,
        codigo: p.codigo,
        cantidad: 0,
        reservada: 0,
        disponible: 0,
        stockMinimo: null,
        bajo,
        sinRegistro: true,
      };
    return toStockItem(s, { nombre: p.nombre, codigo: p.codigo, bajo });
  });
}

/** Stock de un producto en un almacén (0 si no hay registro). */
export async function fetchStockProducto(
  almacenId: string,
  producto: ProductoCoincidencia,
): Promise<StockItem> {
  const [item] = await fetchStockDeProductos(almacenId, [producto]);
  return item;
}

// ---------- Movimientos ----------

export type MovimientoPayload = {
  tipo: TipoRegistro;
  productoId: string;
  almacenId: string;
  /** Entrada/salida/traslado: unidades. Ajuste: cantidad real contada. */
  cantidad: number;
  almacenDestinoId?: string;
  observaciones?: string;
};

/** Cada tipo va a su endpoint con el DTO exacto del backend. */
export function registrarMovimiento(p: MovimientoPayload) {
  const observaciones = p.observaciones?.trim() || undefined;
  const extra = observaciones ? { observaciones } : {};
  switch (p.tipo) {
    case "entrada":
    case "salida":
      return apiFetch<unknown>(`/movimientos/${p.tipo}`, {
        method: "POST",
        body: {
          productoId: p.productoId,
          almacenId: p.almacenId,
          cantidad: p.cantidad,
          ...extra,
        },
      });
    case "ajuste":
      return apiFetch<unknown>("/stock/ajustar", {
        method: "POST",
        body: {
          productoId: p.productoId,
          almacenId: p.almacenId,
          nuevaCantidad: p.cantidad,
          ...extra,
        },
      });
    case "transferencia":
      return apiFetch<unknown>("/stock/transferir", {
        method: "POST",
        body: {
          productoId: p.productoId,
          almacenOrigenId: p.almacenId,
          almacenDestinoId: p.almacenDestinoId,
          cantidad: p.cantidad,
          ...extra,
        },
      });
  }
}

/** "Motivo: detalle" (o solo uno de los dos). */
export function componerObservaciones(motivo: string, detalle: string) {
  const m = motivo.trim();
  const d = detalle.trim();
  if (m && d) return `${m}: ${d}`;
  return m || d;
}

/** Error de validación del formulario o `null` si se puede enviar. */
export function validarMovimiento(input: {
  tipo: TipoRegistro;
  cantidad: number;
  stock: StockItem | null;
  almacenId: string | null;
  almacenDestinoId: string | null;
}): string | null {
  const { tipo, cantidad, stock } = input;
  if (!input.almacenId) return "Elige un almacén.";
  if (!stock) return "Elige un producto.";
  if (!Number.isInteger(cantidad))
    return tipo === "ajuste"
      ? "Escribe la cantidad real contada."
      : "Escribe la cantidad.";
  if (tipo === "ajuste") {
    if (cantidad < 0) return "La cantidad no puede ser negativa.";
    if (cantidad < stock.reservada)
      return `No puede ser menor a lo reservado (${stock.reservada}).`;
    if (cantidad === stock.cantidad && !stock.sinRegistro)
      return "La cantidad contada es igual a la actual.";
    return null;
  }
  if (cantidad < 1) return "La cantidad debe ser mayor a 0.";
  if ((tipo === "salida" || tipo === "transferencia") && cantidad > stock.disponible)
    return `Solo hay ${stock.disponible} disponible(s).`;
  if (tipo === "transferencia") {
    if (!input.almacenDestinoId) return "Elige el almacén destino.";
    if (input.almacenDestinoId === input.almacenId)
      return "El almacén destino debe ser distinto al de origen.";
  }
  return null;
}

/** Cantidad que quedará en el almacén (origen) tras el movimiento. */
export function cantidadResultante(tipo: TipoRegistro, actual: number, cantidad: number) {
  if (tipo === "entrada") return actual + cantidad;
  if (tipo === "ajuste") return cantidad;
  return actual - cantidad;
}

export type Movimiento = {
  id: string;
  tipo: TipoMovimiento;
  productoId: string;
  productoNombre: string;
  productoCodigo: string | null;
  almacenId: string;
  almacenNombre: string | null;
  almacenDestinoNombre: string | null;
  cantidad: number;
  cantidadAnterior: number;
  cantidadNueva: number;
  cantidadAnteriorDestino: number | null;
  cantidadNuevaDestino: number | null;
  observaciones: string | null;
  referenciaNumero: string | null;
  usuarioId: string;
  usuarioNombre: string | null;
  createdAt: string;
};

type MovimientoRaw = Record<string, unknown> & {
  producto?: { nombre?: string; codigo?: string } | null;
  almacen?: { nombre?: string } | null;
  almacenDestino?: { nombre?: string } | null;
  usuario?: { fullName?: string } | null;
};

const str = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);

export function toMovimiento(raw: MovimientoRaw): Movimiento {
  return {
    id: String(raw.id),
    tipo: String(raw.tipo ?? "").toLowerCase() as TipoMovimiento,
    productoId: String(raw.productoId ?? ""),
    productoNombre:
      str(raw.productoNombre) ?? raw.producto?.nombre ?? "Producto",
    productoCodigo: str(raw.productoCodigo) ?? raw.producto?.codigo ?? null,
    almacenId: String(raw.almacenId ?? ""),
    almacenNombre: str(raw.almacenNombre) ?? raw.almacen?.nombre ?? null,
    almacenDestinoNombre:
      str(raw.almacenDestinoNombre) ?? raw.almacenDestino?.nombre ?? null,
    cantidad: num(raw.cantidad),
    cantidadAnterior: num(raw.cantidadAnterior),
    cantidadNueva: num(raw.cantidadNueva),
    cantidadAnteriorDestino: numOrNull(raw.cantidadAnteriorDestino),
    cantidadNuevaDestino: numOrNull(raw.cantidadNuevaDestino),
    observaciones: str(raw.observaciones),
    referenciaNumero: str(raw.referenciaNumero),
    usuarioId: String(raw.usuarioId ?? ""),
    // El backend hoy solo envía `usuarioId`; se usa el nombre si algún día llega.
    usuarioNombre: str(raw.usuarioNombre) ?? raw.usuario?.fullName ?? null,
    createdAt: String(raw.createdAt ?? ""),
  };
}

export type MovimientosFiltros = {
  almacenId?: string | null;
  productoId?: string | null;
  tipo?: "" | TipoMovimiento;
};

/** `GET /movimientos?pagina&limite&almacenId&productoId&tipo` → `{ movimientos, total }`. */
export async function fetchMovimientos(f: MovimientosFiltros, pagina: number) {
  const q = new URLSearchParams({
    pagina: String(pagina),
    limite: String(MOVIMIENTOS_PAGE_SIZE),
  });
  if (f.almacenId) q.set("almacenId", f.almacenId);
  if (f.productoId) q.set("productoId", f.productoId);
  if (f.tipo) q.set("tipo", f.tipo);
  const r = await apiFetch<{ movimientos: MovimientoRaw[]; total: number }>(
    `/movimientos?${q.toString()}`,
  );
  return {
    movimientos: (r?.movimientos ?? []).map(toMovimiento),
    total: num(r?.total),
  };
}

/** Signo con el que se muestra la cantidad según el efecto en el almacén. */
export function cantidadConSigno(m: Movimiento) {
  if (m.tipo === "ajuste") return `= ${m.cantidadNueva}`;
  const sube = m.cantidadNueva >= m.cantidadAnterior;
  return `${sube ? "+" : "−"}${m.cantidad}`;
}
