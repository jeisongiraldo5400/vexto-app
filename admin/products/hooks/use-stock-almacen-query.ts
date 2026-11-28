import { fetchStockAlmacenAll } from '@/admin/sales/adapters/sales.adapter';
import { useSessionQueryEnabled } from '@/admin/auth/hooks/use-session-query-enabled';
import { useQuery } from '@tanstack/react-query';

/**
 * Stock disponible de todo el almacén (productoId → disponible). No depende de la búsqueda:
 * así también cubre los productos encontrados por parecido o por escáner.
 */
export function useStockAlmacenQuery(almacenId: string | null) {
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: ['stock', 'almacen', almacenId, 'disponible'],
    queryFn: async () => {
      const stocks = await fetchStockAlmacenAll(almacenId!, '');
      const map: Record<string, number> = {};
      for (const s of stocks) map[s.productoId] = Number(s.cantidadDisponible) || 0;
      return map;
    },
    enabled: enabled && !!almacenId,
    staleTime: 30_000,
    retry: false,
  });
}
