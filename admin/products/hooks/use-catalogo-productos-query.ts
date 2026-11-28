import { fetchProductosPagina } from '@/admin/products/adapters/products.adapter';
import { useSessionQueryEnabled } from '@/admin/auth/hooks/use-session-query-enabled';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { productsQueryKeys } from './query-keys';

/**
 * Catálogo paginado: muestra la primera página en cuanto llega y carga el resto al
 * desplazarse (antes se descargaba todo el catálogo antes de mostrar nada).
 */
export function useCatalogoProductosQuery(busqueda: string) {
  const enabled = useSessionQueryEnabled();
  const q = busqueda.trim();
  const query = useInfiniteQuery({
    queryKey: productsQueryKeys.catalogo(q),
    queryFn: ({ pageParam }) => fetchProductosPagina(q, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => {
      const cargados = pages.reduce((n, p) => n + p.productos.length, 0);
      return last.productos.length > 0 && cargados < last.total ? last.pagina + 1 : undefined;
    },
    enabled,
    // Al escribir se mantiene la lista anterior hasta que llega la nueva (sin parpadeo).
    placeholderData: keepPreviousData,
  });
  const productos = useMemo(() => {
    // Una página puede repetir productos si el catálogo cambió entre peticiones.
    const vistos = new Set<string>();
    return (query.data?.pages ?? [])
      .flatMap((p) => p.productos)
      .filter((p) => (vistos.has(p.id) ? false : (vistos.add(p.id), true)));
  }, [query.data]);
  const total = query.data?.pages[0]?.total ?? 0;
  return { ...query, productos, total, sessionEnabled: enabled };
}
