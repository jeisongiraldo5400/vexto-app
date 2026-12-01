import { apiFetch } from "@/core/http/api";
import { formatMontoInput, parseCantidad, parseMonto } from "@/core/utils/money";

import type { ProductoCoincidencia } from "../adapters";

/** `POST /entradas-inventario/:id/anular`. */
export const PERMISO_ANULAR = "inventario:eliminar";
export const PERMISO_COSTOS = "costos:ver";
export const PERMISO_COMPRAS = "compras:crear";
export const PERMISO_PROVEEDORES = "proveedores:ver";

export const ENTRADAS_PAGE_SIZE = 20;
/** Límites del DTO del backend. */
export const MAX_CANTIDAD = 1_000_000;
export const MAX_LINEAS = 300;
export const MIN_MOTIVO_ANULACION = 5;

export type EstadoEntrada = "REGISTRADA" | "ANULADA";

export const ESTADO_ENTRADA_LABEL: Record<EstadoEntrada, string> = {
  REGISTRADA: "Registrada",
  ANULADA: "Anulada",
};

export const ESTADO_FILTROS: { value: "" | EstadoEntrada; label: string }[] = [
  { value: "", label: "Todas" },
  { value: "REGISTRADA", label: "Registradas" },
  { value: "ANULADA", label: "Anuladas" },
];

export type EntradaItem = {
  id: string;
  productoId: string;
  productoNombre: string;
  productoCodigo: string | null;
  codigoBarras: string | null;
  cantidad: number;
  /** `null` si el usuario no tiene `costos:ver`. */
  costoUnitario: number | null;
  subtotal: number | null;
  costoAnterior: number | null;
};

export type Entrada = {
  id: string;
  numero: string;
  estado: EstadoEntrada;
  fechaDocumento: string;
  createdAt: string;
  proveedorId: string | null;
  proveedorNombre: string | null;
  almacenId: string;
  almacenNombre: string | null;
  numeroFactura: string | null;
  observaciones: string | null;
  /** `null` si el usuario no tiene `costos:ver`. */
  total: number | null;
  cantidadProductos: number;
  unidades: number;
  actualizoCostos: boolean;
  compraId: string | null;
  usuarioNombre: string | null;
  anuladaAt: string | null;
  anuladaPorNombre: string | null;
  motivoAnulacion: string | null;
  items: EntradaItem[];
};

type Raw = Record<string, unknown>;

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const numOrNull = (v: unknown) =>
  v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
const str = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);
const fecha = (v: unknown) =>
  v instanceof Date ? v.toISOString() : typeof v === "string" ? v : "";

export function toEntradaItem(raw: Raw): EntradaItem {
  return {
    id: String(raw.id ?? ""),
    productoId: String(raw.productoId ?? ""),
    productoNombre: str(raw.productoNombre) ?? "Producto",
    productoCodigo: str(raw.productoCodigo),
    codigoBarras: str(raw.codigoBarras),
    cantidad: num(raw.cantidad),
    costoUnitario: numOrNull(raw.costoUnitario),
    subtotal: numOrNull(raw.subtotal),
    costoAnterior: numOrNull(raw.costoAnterior),
  };
}

export function toEntrada(raw: Raw): Entrada {
  const estado = String(raw.estado ?? "").toUpperCase() === "ANULADA" ? "ANULADA" : "REGISTRADA";
  return {
    id: String(raw.id ?? ""),
    numero: str(raw.numero) ?? "Entrada",
    estado,
    fechaDocumento: fecha(raw.fechaDocumento),
    createdAt: fecha(raw.createdAt),
    proveedorId: str(raw.proveedorId),
    proveedorNombre: str(raw.proveedorNombre),
    almacenId: String(raw.almacenId ?? ""),
    almacenNombre: str(raw.almacenNombre),
    numeroFactura: str(raw.numeroFactura),
    observaciones: str(raw.observaciones),
    total: numOrNull(raw.total),
    cantidadProductos: num(raw.cantidadProductos),
    unidades: num(raw.unidades),
    actualizoCostos: raw.actualizoCostos === true,
    compraId: str(raw.compraId),
    usuarioNombre: str(raw.usuarioNombre),
    anuladaAt: raw.anuladaAt ? fecha(raw.anuladaAt) : null,
    anuladaPorNombre: str(raw.anuladaPorNombre),
    motivoAnulacion: str(raw.motivoAnulacion),
    items: Array.isArray(raw.items) ? (raw.items as Raw[]).map(toEntradaItem) : [],
  };
}

export type EntradasFiltros = {
  busqueda?: string;
  estado?: "" | EstadoEntrada;
  almacenId?: string | null;
  proveedorId?: string | null;
};

/** `GET /entradas-inventario?pagina&limite&busqueda&estado&almacenId&proveedorId` → `{ entradas, total }`. */
export async function fetchEntradas(f: EntradasFiltros, pagina: number) {
  const q = new URLSearchParams({ pagina: String(pagina), limite: String(ENTRADAS_PAGE_SIZE) });
  const busqueda = f.busqueda?.trim();
  if (busqueda) q.set("busqueda", busqueda);
  if (f.estado) q.set("estado", f.estado);
  if (f.almacenId) q.set("almacenId", f.almacenId);
  if (f.proveedorId) q.set("proveedorId", f.proveedorId);
  const r = await apiFetch<{ entradas: Raw[]; total: number }>(
    `/entradas-inventario?${q.toString()}`,
  );
  return { entradas: (r?.entradas ?? []).map(toEntrada), total: num(r?.total) };
}

/** `GET /entradas-inventario/:id` (con productos). */
export async function fetchEntrada(id: string) {
  return toEntrada(await apiFetch<Raw>(`/entradas-inventario/${id}`));
}

/** `POST /entradas-inventario/:id/anular` (409 si la mercancía ya se vendió). */
export async function anularEntrada(id: string, motivo: string) {
  return toEntrada(
    await apiFetch<Raw>(`/entradas-inventario/${id}/anular`, {
      method: "POST",
      body: { motivo: motivo.trim() },
    }),
  );
}

export type CrearEntradaPayload = {
  almacenId: string;
  proveedorId?: string;
  numeroFactura?: string;
  fechaDocumento?: string;
  observaciones?: string;
  items: { productoId: string; cantidad: number; costoUnitario?: number }[];
  actualizarCostos?: boolean;
  registrarCompra?: boolean;
  metodoPagoId?: string;
};

/** `POST /entradas-inventario` → entrada creada (número `ENT-AAAA-00001`). */
export async function crearEntrada(p: CrearEntradaPayload) {
  return toEntrada(await apiFetch<Raw>("/entradas-inventario", { method: "POST", body: p }));
}

// ---------- Proveedores ----------

export type Proveedor = { id: string; nombre: string; nit: string | null; telefono: string | null };

/** `GET /proveedores?activo=true` (lista completa; se filtra en el dispositivo). */
export async function fetchProveedores(): Promise<Proveedor[]> {
  const lista = await apiFetch<Raw[]>("/proveedores?activo=true");
  return (Array.isArray(lista) ? lista : [])
    .filter((p) => p.activo !== false)
    .map((p) => ({
      id: String(p.id),
      nombre: str(p.nombre) ?? "Proveedor",
      nit: str(p.nit),
      telefono: str(p.telefono),
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Filtra proveedores por nombre, NIT o teléfono (sin tildes ni mayúsculas). */
export function filtrarProveedores(lista: Proveedor[], texto: string) {
  const t = normalizar(texto.trim());
  if (!t) return lista;
  return lista.filter((p) => normalizar(`${p.nombre} ${p.nit ?? ""} ${p.telefono ?? ""}`).includes(t));
}

/** Precio de compra actual del producto (`GET /productos/:id`); `null` si no llega (sin `costos:ver`). */
export async function fetchCostoProducto(productoId: string): Promise<number | null> {
  const p = await apiFetch<Raw>(`/productos/${productoId}`);
  return numOrNull(p?.precioCompra);
}

// ---------- Formulario ----------

export type LineaEntrada = {
  productoId: string;
  nombre: string;
  codigo: string | null;
  /** Texto crudo de los campos (se interpretan al enviar). */
  cantidadTxt: string;
  costoTxt: string;
  /** El usuario escribió el costo: ya no se reemplaza con el precio de compra. */
  costoEditado: boolean;
};

export function nuevaLinea(p: ProductoCoincidencia, cantidad = 1): LineaEntrada {
  return {
    productoId: p.id,
    nombre: p.nombre,
    codigo: p.codigo,
    cantidadTxt: String(cantidad),
    costoTxt: "",
    costoEditado: false,
  };
}

/** Agrega el producto; si ya está en la lista, suma 1 a su cantidad (el backend no acepta repetidos). */
export function agregarProducto(lineas: LineaEntrada[], p: ProductoCoincidencia) {
  const i = lineas.findIndex((l) => l.productoId === p.id);
  if (i < 0) return { lineas: [...lineas, nuevaLinea(p)], existente: false };
  const actual = parseCantidad(lineas[i].cantidadTxt);
  const cantidad = Math.min(MAX_CANTIDAD, (Number.isFinite(actual) ? actual : 0) + 1);
  return {
    lineas: lineas.map((l, j) => (j === i ? { ...l, cantidadTxt: String(cantidad) } : l)),
    existente: true,
  };
}

/** Precarga el costo con el precio de compra mientras el usuario no lo haya escrito. */
export function precargarCosto(lineas: LineaEntrada[], productoId: string, costo: number | null) {
  if (costo === null) return lineas;
  return lineas.map((l) =>
    l.productoId === productoId && !l.costoEditado && l.costoTxt === ""
      ? { ...l, costoTxt: formatMontoInput(costo) }
      : l,
  );
}

export const subtotalLinea = (l: LineaEntrada) => {
  const cantidad = parseCantidad(l.cantidadTxt);
  const costo = parseMonto(l.costoTxt);
  return Number.isFinite(cantidad) && Number.isFinite(costo) ? cantidad * costo : 0;
};

export function totalesEntrada(lineas: LineaEntrada[]) {
  return lineas.reduce(
    (t, l) => {
      const cantidad = parseCantidad(l.cantidadTxt);
      return {
        productos: t.productos + 1,
        unidades: t.unidades + (Number.isFinite(cantidad) ? cantidad : 0),
        total: t.total + subtotalLinea(l),
      };
    },
    { productos: 0, unidades: 0, total: 0 },
  );
}

const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

export function fechaValida(ymd: string) {
  if (!FECHA_RE.test(ymd)) return false;
  const [y, m, d] = ymd.split("-").map(Number);
  const f = new Date(y, m - 1, d);
  return f.getFullYear() === y && f.getMonth() === m - 1 && f.getDate() === d;
}

export type FormEntrada = {
  almacenId: string | null;
  proveedorId: string | null;
  numeroFactura: string;
  fechaDocumento: string;
  observaciones: string;
  lineas: LineaEntrada[];
  verCostos: boolean;
  actualizarCostos: boolean;
  registrarCompra: boolean;
  metodoPagoId: string | null;
};

/** Primer error del formulario o `null` si se puede enviar. */
export function validarEntrada(f: FormEntrada): string | null {
  if (!f.almacenId) return "Elige el almacén que recibe la mercancía.";
  if (f.numeroFactura.trim().length > 60) return "La factura admite máximo 60 caracteres.";
  if (f.fechaDocumento.trim() && !fechaValida(f.fechaDocumento.trim()))
    return "La fecha debe tener el formato AAAA-MM-DD.";
  if (f.observaciones.trim().length > 500) return "Las observaciones admiten máximo 500 caracteres.";
  if (f.lineas.length === 0) return "Agrega al menos un producto.";
  if (f.lineas.length > MAX_LINEAS) return `Máximo ${MAX_LINEAS} productos por entrada.`;
  for (const l of f.lineas) {
    const cantidad = parseCantidad(l.cantidadTxt);
    if (!Number.isInteger(cantidad) || cantidad < 1)
      return `La cantidad de ${l.nombre} debe ser mayor a 0.`;
    if (cantidad > MAX_CANTIDAD) return `La cantidad de ${l.nombre} es demasiado grande.`;
    if (f.verCostos && l.costoTxt.trim() !== "") {
      const costo = parseMonto(l.costoTxt);
      if (!Number.isFinite(costo) || costo < 0) return `Revisa el costo de ${l.nombre}.`;
    }
  }
  if (f.registrarCompra && !f.metodoPagoId) return "Elige el método con el que se pagó la compra.";
  return null;
}

/** Cuerpo de `POST /entradas-inventario` (sin campos vacíos; costos solo con `costos:ver`). */
export function construirPayload(f: FormEntrada): CrearEntradaPayload {
  const numeroFactura = f.numeroFactura.trim();
  const observaciones = f.observaciones.trim();
  const fechaDocumento = f.fechaDocumento.trim();
  return {
    almacenId: f.almacenId!,
    ...(f.proveedorId ? { proveedorId: f.proveedorId } : {}),
    ...(numeroFactura ? { numeroFactura } : {}),
    ...(fechaDocumento ? { fechaDocumento } : {}),
    ...(observaciones ? { observaciones } : {}),
    items: f.lineas.map((l) => {
      const costo = parseMonto(l.costoTxt);
      return {
        productoId: l.productoId,
        cantidad: parseCantidad(l.cantidadTxt),
        ...(f.verCostos && Number.isFinite(costo) ? { costoUnitario: Math.round(costo * 100) / 100 } : {}),
      };
    }),
    ...(f.verCostos ? { actualizarCostos: f.actualizarCostos } : {}),
    ...(f.registrarCompra && f.metodoPagoId
      ? { registrarCompra: true, metodoPagoId: f.metodoPagoId }
      : {}),
  };
}
