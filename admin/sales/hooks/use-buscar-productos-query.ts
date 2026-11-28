import { useSessionQueryEnabled } from '@/admin/auth/hooks/use-session-query-enabled';
import { buscarProductosVenta } from '@/admin/sales/adapters/productos-busqueda.adapter';
import { useQuery } from '@tanstack/react-query';

import { salesQueryKeys } from './query-keys';

export function useBuscarProductosQuery(texto: string) {
  const sessionEnabled = useSessionQueryEnabled();
  const q = texto.trim();
  return useQuery({
    queryKey: salesQueryKeys.productosBusqueda(q),
    queryFn: () => buscarProductosVenta(q),
    enabled: sessionEnabled && q.length >= 2,
    staleTime: 30 * 1000,
  });
}
