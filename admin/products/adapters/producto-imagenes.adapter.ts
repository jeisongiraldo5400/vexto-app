import { apiFetch } from '@/core/http/api';

/** Foto de un producto (`/productos/:id/imagenes`). La primera (`orden` 0) es la principal. */
export type ProductoImagen = {
  id: string;
  url: string;
  orden: number;
  fondoRemovido: boolean;
  ancho: number | null;
  alto: number | null;
  createdAt: string;
};

/** Límite del backend por producto. */
export const MAX_IMAGENES_PRODUCTO = 6;
/** Recomendado: frente, atrás y un detalle. */
export const MIN_IMAGENES_RECOMENDADAS = 3;

const base = (productoId: string) => `/productos/${encodeURIComponent(productoId)}/imagenes`;

const ordenar = (lista: ProductoImagen[]) => [...lista].sort((a, b) => a.orden - b.orden);

export async function fetchProductoImagenes(productoId: string): Promise<ProductoImagen[]> {
  const lista = await apiFetch<ProductoImagen[]>(base(productoId));
  return Array.isArray(lista) ? ordenar(lista) : [];
}

/** Quita el prefijo `data:...;base64,` si viene incluido. */
export function base64Puro(base64: string): string {
  const i = base64.indexOf('base64,');
  return i >= 0 ? base64.slice(i + 'base64,'.length) : base64;
}

export function subirProductoImagen(
  productoId: string,
  input: { base64: string; mime?: 'image/jpeg' | 'image/png' | 'image/webp'; quitarFondo: boolean },
): Promise<ProductoImagen> {
  return apiFetch<ProductoImagen>(base(productoId), {
    method: 'POST',
    body: { base64: base64Puro(input.base64), mime: input.mime ?? 'image/jpeg', quitarFondo: input.quitarFondo },
  });
}

export function eliminarProductoImagen(productoId: string, imagenId: string): Promise<void> {
  return apiFetch<void>(`${base(productoId)}/${encodeURIComponent(imagenId)}`, { method: 'DELETE' });
}

export async function ordenarProductoImagenes(productoId: string, ids: string[]): Promise<ProductoImagen[]> {
  const lista = await apiFetch<ProductoImagen[]>(`${base(productoId)}/orden`, { method: 'PUT', body: { ids } });
  return Array.isArray(lista) ? ordenar(lista) : [];
}

/** Ids con `id` primero, conservando el orden del resto. */
export function idsConPrincipal(lista: ProductoImagen[], id: string): string[] {
  const ids = ordenar(lista).map((i) => i.id);
  return ids.includes(id) ? [id, ...ids.filter((x) => x !== id)] : ids;
}

/** Ids con `id` movido una posición (`-1` izquierda, `1` derecha). */
export function idsMovido(lista: ProductoImagen[], id: string, delta: -1 | 1): string[] {
  const ids = ordenar(lista).map((i) => i.id);
  const i = ids.indexOf(id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  return ids;
}
