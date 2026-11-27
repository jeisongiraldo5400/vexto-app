import { Card, Line } from "@/components/ui/kit";
import { formatNumber } from "@/core/format";
import { Pressable, Text, View } from "react-native";

import type { StockItem } from "../adapters";

/** Producto con disponible, reservado y total; resalta el stock bajo. */
export function StockCard({
  item,
  tint,
  onMover,
  onHistorial,
}: {
  item: StockItem;
  tint: string;
  onMover?: () => void;
  onHistorial?: () => void;
}) {
  return (
    <Card>
      <Line bold>{item.nombre}</Line>
      {item.codigo ? <Line tone="secondary">{`Código ${item.codigo}`}</Line> : null}
      <Line bold tone={item.disponible <= 0 ? "error" : "text"}>
        {`Disponible: ${formatNumber(item.disponible)}`}
      </Line>
      <Line tone="secondary">
        {`Reservado: ${formatNumber(item.reservada)} · Total: ${formatNumber(item.cantidad)}`}
      </Line>
      {item.sinRegistro ? (
        <Line tone="secondary">Sin stock registrado en este almacén.</Line>
      ) : null}
      {item.bajo ? (
        <Line bold tone="warning">
          {item.stockMinimo != null
            ? `Stock bajo (mínimo ${formatNumber(item.stockMinimo)})`
            : "Stock bajo"}
        </Line>
      ) : null}
      {onMover || onHistorial ? (
        <View style={{ flexDirection: "row", gap: 16, marginTop: 6 }}>
          {onMover ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Movimiento de ${item.nombre}`}
              onPress={onMover}
              style={{ paddingVertical: 6 }}
            >
              <Text style={{ color: tint, fontWeight: "700" }}>Registrar movimiento</Text>
            </Pressable>
          ) : null}
          {onHistorial ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Historial de ${item.nombre}`}
              onPress={onHistorial}
              style={{ paddingVertical: 6 }}
            >
              <Text style={{ color: tint, fontWeight: "700" }}>Historial</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}
