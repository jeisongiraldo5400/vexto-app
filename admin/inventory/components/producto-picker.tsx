import { BarcodeScannerModal } from "@/admin/sales/components/barcode-scanner-modal";
import {
  ActionButton,
  Card,
  Field,
  Line,
  QueryState,
  useThemeColors,
} from "@/components/ui/kit";
import { ApiError } from "@/core/http/api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useState } from "react";

import type { ProductoCoincidencia } from "../adapters";
import {
  MIN_BUSQUEDA,
  useBuscarProductosQuery,
  useResolverCodigoMutation,
} from "../hooks";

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
      <Card>
        <Line bold>{value.nombre}</Line>
        {value.codigo ? <Line tone="secondary">{`Código ${value.codigo}`}</Line> : null}
        <ActionButton label="Cambiar producto" onPress={() => onChange(null)} />
      </Card>
    );

  return (
    <>
      <Field label="Buscar producto (nombre o código)" value={texto} onChange={setTexto} />
      <ActionButton label="Escanear código de barras" onPress={() => setScanner(true)} />
      {busqueda.trim().length >= MIN_BUSQUEDA ? (
        <QueryState
          isLoading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
          empty={!q.isLoading && resultados.length === 0 && "No se encontraron productos."}
        />
      ) : null}
      {resultados.map((p) => (
        <Card
          key={p.id}
          label={`Elegir ${p.nombre}`}
          onPress={() => {
            onChange(p);
            setTexto("");
          }}
        >
          <Line bold>{p.nombre}</Line>
          {p.codigo ? <Line tone="secondary">{`Código ${p.codigo}`}</Line> : null}
        </Card>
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
