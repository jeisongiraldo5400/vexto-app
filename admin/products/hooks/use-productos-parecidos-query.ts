import { buscarProductosParecidos } from '@/admin/products/adapters/products.adapter';
import { useSessionQueryEnabled } from '@/admin/auth/hooks/use-session-query-enabled';
import { useQuery } from '@tanstack/react-query';

import { productsQueryKeys } from './query-keys';

/** Mínimo de letras para la búsqueda tolerante. */
export const MIN_PARECIDOS = 2;

/** Productos parecidos al texto (con tildes o errores de escritura) cuando `activo`. */
export function useProductosParecidosQuery(texto: string, activo: boolean) {
  const sessionEnabled = useSessionQueryEnabled();
  const q = texto.trim();
  return useQuery({
    queryKey: productsQueryKeys.parecidos(q),
    queryFn: () => buscarProductosParecidos(q),
    enabled: sessionEnabled && activo && q.length >= MIN_PARECIDOS,
    staleTime: 30_000,
  });
}
