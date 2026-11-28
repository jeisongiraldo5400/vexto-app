import { BarcodeScannerModal } from "@/admin/sales/components/barcode-scanner-modal";
import { ListCard } from "@/components/ui/design";
import { ActionButton, QueryState, useThemeColors } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { View } from "react-native";
import { ApiError } from "@/core/http/api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useState } from "react";

import type { ProductoCoincidencia } from "../adapters";
import {
  MIN_BUSQUEDA,
  useBuscarProductosQuery,
  useResolverCodigoMutation,
} from "../hooks";
import { SearchInput } from "./search-input";

/** Elige un producto con la búsqueda tolerante o escaneando su código de barras. */
export function ProductoPicker({
  value,
  onChange,
}: {
  value: ProductoCoincidencia | null;
  onChange: (p: ProductoCoincidencia | null) => void;
}) {
  const c = useThemeColors();
  const [texto, setTexto] = useState("");
  const [scanner, setScanner] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const busqueda = useDebouncedValue(texto, 350);
  const q = useBuscarProductosQuery(busqueda);
  const resolver = useResolverCodigoMutation();
  const resultados = q.data ?? [];

  if (value)
    return (
      <View style={{ gap: Spacing.sm }}>
        <ListCard
          icon="inventory-2"
          title={value.nombre}
          subtitle={value.codigo ? `Código ${value.codigo}` : undefined}
          badge="Elegido"
          badgeTone="success"
        />
        <ActionButton label="Cambiar producto" onPress={() => onChange(null)} />
      </View>
    );

  return (
    <>
      <SearchInput
        placeholder="Nombre, código o código de barras"
        value={texto}
        onChange={setTexto}
        onScan={() => setScanner(true)}
      />
      {busqueda.trim().length >= MIN_BUSQUEDA ? (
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
          icon="inventory-2"
          title={p.nombre}
          subtitle={[p.codigo ? `Código ${p.codigo}` : null, p.codigoBarras ? `Barras ${p.codigoBarras}` : null]
            .filter(Boolean)
            .join(" · ") || undefined}
          label={`Elegir ${p.nombre}`}
          onPress={() => {
            onChange(p);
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
            onChange(p);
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
