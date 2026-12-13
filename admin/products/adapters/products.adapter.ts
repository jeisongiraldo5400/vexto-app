import { apiFetch } from '@/core/http/api';
import type { Producto } from '@/core/types';

export type ProductosListResponse = { productos: Producto[]; total: number };

const PRODUCTOS_PAGE_SIZE = 100;

export async function fetchProductosList(busqueda: string): Promise<ProductosListResponse> {
  const all: Producto[] = [];
  let pagina = 1;
  let total = Infinity;

  while (all.length < total) {
    const params = new URLSearchParams({
      busqueda: busqueda.trim(),
      limite: String(PRODUCTOS_PAGE_SIZE),
      pagina: String(pagina),
      estado: 'activo',
    });

    const page = await apiFetch<ProductosListResponse>(`/productos?${params.toString()}`);
    total = page.total;
    all.push(...page.productos);

    if (page.productos.length === 0) break;
    pagina += 1;
  }

  return { productos: all, total: all.length };
}

export function fetchProductoByCodigoBarras(codigo: string) {
  return apiFetch<Producto>(`/productos/codigo-barras/${encodeURIComponent(codigo)}`);
}

/** Producto del catálogo con los campos extra que devuelve `GET /productos`. */
export type ProductoCatalogo = Producto & {
  stockMinimo?: number | null;
  descripcion?: string | null;
  categoria?: { id: string; nombre: string } | null;
  /** URL de la foto principal (la primera de `/productos/:id/imagenes`). */
  imagenUrl?: string | null;
};

export type ProductosPagina = { productos: ProductoCatalogo[]; total: number; pagina: number };

/** Tamaño de página del catálogo: se carga más al llegar al final de la lista. */
export const CATALOGO_PAGE_SIZE = 50;

/**
 * Una página del catálogo activo (`GET /productos`). `busqueda` filtra por nombre, código o
 * código de barras (contiene).
 */
export async function fetchProductosPagina(busqueda: string, pagina: number): Promise<ProductosPagina> {
  const params = new URLSearchParams({
    busqueda: busqueda.trim(),
    limite: String(CATALOGO_PAGE_SIZE),
    pagina: String(pagina),
    estado: 'activo',
  });
  const page = await apiFetch<{ productos?: ProductoCatalogo[]; total?: number }>(
    `/productos?${params.toString()}`,
  );
  const productos = Array.isArray(page?.productos) ? page.productos : [];
  const total = Number(page?.total);
  return { productos, total: Number.isFinite(total) ? total : productos.length, pagina };
}

/** Máximo que acepta `GET /productos/buscar`. */
const PARECIDOS_LIMITE = 20;

/**
 * Búsqueda tolerante (`GET /productos/buscar`): ignora tildes, acepta partes de palabra y
 * errores de escritura. Se usa cuando la búsqueda exacta no encuentra nada.
 */
export async function buscarProductosParecidos(texto: string): Promise<ProductoCatalogo[]> {
  const q = new URLSearchParams({ q: texto.trim(), limite: String(PARECIDOS_LIMITE) });
  const lista = await apiFetch<
    { id: string; nombre: string; codigo: string | null; codigoBarras: string | null; precioVenta: number }[]
  >(`/productos/buscar?${q.toString()}`);
  return (Array.isArray(lista) ? lista : []).map((p) => ({
    id: p.id,
    nombre: p.nombre,
    codigo: p.codigo ?? '',
    codigoBarras: p.codigoBarras ?? null,
    precioVenta: Number(p.precioVenta) || 0,
    unidadMedidaId: '',
    estado: 'activo',
  }));
}
