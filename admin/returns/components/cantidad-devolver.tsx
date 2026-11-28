import { Badge, IconTile } from "@/components/ui/design";
import { Field, Line } from "@/components/ui/kit";
import { View } from "react-native";

import type { VentaParaDevolucion } from "../adapters";

type Item = VentaParaDevolucion["items"][number];

/** Producto de la venta con sus cantidades y el campo de cuántas devolver. */
export function CantidadDevolver({
  item: i,
  value,
  onChange,
}: {
  item: Item;
  value: string;
  onChange: (v: string) => void;
}) {
  const pendiente = i.cantidadPendienteDevolver > 0;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <IconTile icon="inventory-2" size={34} tone={pendiente ? "brand" : "neutral"} />
        <View style={{ flex: 1, gap: 2 }}>
          <Line bold>{i.productoNombre}</Line>
          <Line tone="secondary">
            {`Vendidas ${i.cantidad} · devueltas ${i.cantidadYaDevuelta} · pendientes ${i.cantidadPendienteDevolver}`}
          </Line>
        </View>
        {!pendiente ? <Badge label="Completo" tone="success" /> : null}
      </View>
      {pendiente ? (
        <Field
          label={`Devolver de ${i.productoNombre}`}
          kind="int"
          value={value}
          onChange={onChange}
        />
      ) : (
        <Line tone="secondary">Ya se devolvió todo.</Line>
      )}
    </View>
  );
}
