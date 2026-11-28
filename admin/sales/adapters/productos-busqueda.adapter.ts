import { apiFetch } from '@/core/http/api';
import type { Producto } from '@/core/types';

type Coincidencia = {
  id: string;
  nombre: string;
  codigo: string | null;
  codigoBarras: string | null;
  precioVenta: number;
};

/**
 * Búsqueda por parecido del POS (nombre, código o código de barras): ignora tildes y acepta
 * partes de palabra y errores de escritura. Devuelve los productos más parecidos primero.
 */
export async function buscarProductosVenta(texto: string): Promise<Producto[]> {
  const q = new URLSearchParams({ q: texto, limite: '8' });
  const lista = await apiFetch<Coincidencia[]>(`/productos/buscar?${q.toString()}`);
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
