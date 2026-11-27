import { ActionButton } from "@/components/ui/kit";
import { useActionRunner } from "@/core/query/use-action-runner";

import type { VentaDetalle } from "../adapters";
import { compartirFactura, imprimirFactura } from "../factura";

/** Compartir (PDF) o reimprimir la factura de una venta. */
export function FacturaActions({ venta }: { venta: VentaDetalle }) {
  const { busy, run } = useActionRunner([]);
  return (
    <>
      <ActionButton
        label="Compartir factura"
        busy={busy}
        onPress={() => void run(() => compartirFactura({ venta }))}
      />
      <ActionButton
        label="Imprimir factura"
        busy={busy}
        onPress={() => void run(() => imprimirFactura({ venta }))}
      />
    </>
  );
}
