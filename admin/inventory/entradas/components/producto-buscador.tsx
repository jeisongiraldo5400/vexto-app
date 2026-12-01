import { BarcodeScannerModal } from "@/admin/sales/components/barcode-scanner-modal";
import { ListCard } from "@/components/ui/design";
import { QueryState, useThemeColors } from "@/components/ui/kit";
import { ApiError } from "@/core/http/api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useState } from "react";

import type { ProductoCoincidencia } from "../../adapters";
import { SearchInput } from "../../components/search-input";
import { MIN_BUSQUEDA, useBuscarProductosQuery, useResolverCodigoMutation } from "../../hooks";

export const PLACEHOLDER_PRODUCTO = "Agregar producto: nombre, código o barras";

/**
 * Buscador para agregar productos a la entrada: búsqueda tolerante o escaneo del código de
 * barras. No guarda selección: cada elección se entrega con `onAdd` y el buscador se limpia.
 */
export function ProductoBuscador({ onAdd }: { onAdd: (p: ProductoCoincidencia) => void }) {
  const c = useThemeColors();
  const [texto, setTexto] = useState("");
  const [scanner, setScanner] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const busqueda = useDebouncedValue(texto, 350);
  const q = useBuscarProductosQuery(busqueda);
  const resolver = useResolverCodigoMutation();
  const buscando = busqueda.trim().length >= MIN_BUSQUEDA;
  const resultados = buscando ? (q.data ?? []) : [];

  return (
    <>
      <SearchInput
        placeholder={PLACEHOLDER_PRODUCTO}
        value={texto}
        onChange={setTexto}
        onScan={() => setScanner(true)}
      />
      {buscando ? (
        <QueryState
          isLoading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
          empty={!q.isLoading && resultados.length === 0 && "No se encontraron productos."}
        />
      ) : null}
      {resultados.map((p) => (
        <ListCard
          key={p.id}
          icon="add-box"
          title={p.nombre}
          subtitle={
            [p.codigo ? `Código ${p.codigo}` : null, p.codigoBarras ? `Barras ${p.codigoBarras}` : null]
              .filter(Boolean)
              .join(" · ") || undefined
          }
          label={`Agregar ${p.nombre}`}
          onPress={() => {
            onAdd(p);
            setTexto("");
          }}
        />
      ))}
      <BarcodeScannerModal
        visible={scanner}
        tint={c.tint}
        feedback={feedback}
        onClose={() => setScanner(false)}
        onClearFeedback={() => setFeedback(null)}
        onCode={async (code) => {
          try {
            const p = await resolver.mutateAsync(code);
            onAdd(p);
            setScanner(false);
          } catch (e) {
            setFeedback(
              e instanceof ApiError && e.status === 404
                ? "No hay un producto con ese código."
                : "No se pudo consultar. Revisa la conexión o permisos.",
            );
          }
        }}
      />
    </>
  );
}
