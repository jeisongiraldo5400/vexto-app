import type { ProductoCatalogo } from '@/admin/products/adapters/products.adapter';
import { useResolveProductoBarcodeMutation } from '@/admin/sales/hooks/use-resolve-producto-barcode-mutation';
import { ApiError } from '@/core/http/api-error';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';

/** En iOS un modal no se puede abrir mientras otro se está cerrando. */
const ESPERA_CIERRE_MS = Platform.OS === 'ios' ? 450 : 0;

/**
 * Escáner del catálogo: el código leído se busca como código de barras y abre la ficha; si no
 * hay coincidencia exacta, se usa como texto de búsqueda (nombre, código o barras).
 */
export function useProductoScanner({
  onFound,
  onNotFound,
}: {
  onFound: (p: ProductoCatalogo) => void;
  onNotFound: (code: string) => void;
}) {
  const resolve = useResolveProductoBarcodeMutation();
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const openScanner = useCallback(() => {
    // En web no hay cámara: el modal muestra el ingreso manual del código.
    setFeedback(Platform.OS === 'web' ? 'En web no hay cámara disponible.' : null);
    setOpen(true);
  }, []);

  const onCode = useCallback(
    async (code: string) => {
      setFeedback('Buscando…');
      try {
        const p = await resolve.mutateAsync(code);
        setFeedback(null);
        setOpen(false);
        setTimeout(() => onFound(p), ESPERA_CIERRE_MS);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) {
          setFeedback(null);
          setOpen(false);
          onNotFound(code);
          return;
        }
        setFeedback('No se pudo consultar el producto. Revisa la conexión o los permisos.');
      }
    },
    [onFound, onNotFound, resolve],
  );

  return {
    open,
    feedback,
    openScanner,
    close: () => setOpen(false),
    clearFeedback: () => setFeedback(null),
    onCode,
  };
}
