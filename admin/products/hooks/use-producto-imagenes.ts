import {
  eliminarProductoImagen,
  fetchProductoImagenes,
  ordenarProductoImagenes,
  subirProductoImagen,
} from '@/admin/products/adapters/producto-imagenes.adapter';
import { useSessionQueryEnabled } from '@/admin/auth/hooks/use-session-query-enabled';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { productsQueryKeys } from './query-keys';

/** Fotos del producto, ordenadas (la primera es la principal). */
export function useProductoImagenesQuery(productoId: string | null | undefined) {
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: productsQueryKeys.imagenes(productoId ?? ''),
    queryFn: () => fetchProductoImagenes(productoId!),
    enabled: enabled && !!productoId,
    retry: false,
  });
}

/**
 * Subir, borrar y reordenar fotos. Al terminar invalida todo `['productos']`: así se
 * refrescan las fotos y la miniatura principal (`imagenUrl`) del catálogo.
 */
export function useProductoImagenesMutations(productoId: string) {
  const qc = useQueryClient();
  const refrescar = () => void qc.invalidateQueries({ queryKey: ['productos'] });

  const subir = useMutation({
    mutationFn: (input: { base64: string; quitarFondo: boolean }) => subirProductoImagen(productoId, input),
    onSuccess: refrescar,
  });
  const eliminar = useMutation({
    mutationFn: (imagenId: string) => eliminarProductoImagen(productoId, imagenId),
    onSuccess: refrescar,
  });
  const ordenar = useMutation({
    mutationFn: (ids: string[]) => ordenarProductoImagenes(productoId, ids),
    onSuccess: (lista) => {
      qc.setQueryData(productsQueryKeys.imagenes(productoId), lista);
      refrescar();
    },
  });
  return { subir, eliminar, ordenar };
}
