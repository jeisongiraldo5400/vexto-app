import { InfoRow, ListCard, SectionCard } from "@/components/ui/design";
import { Line } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { formatNumber } from "@/core/format";
import { View } from "react-native";

import { diaCorto, formatMoney, horaLabel, plural, type BalanceGeneral } from "../adapters";
import { BarRow } from "./bar-row";

const maxTotal = (rows: { total: number }[]) => rows.reduce((m, r) => Math.max(m, r.total), 0);

function Subtitulo({ children }: { children: string }) {
  return (
    <View style={{ marginTop: Spacing.sm }}>
      <Line bold>{children}</Line>
    </View>
  );
}

/** Estadísticas del periodo: top productos, vendedores, ventas por día y por hora. */
export function EstadisticasSection({ balance: b }: { balance: BalanceGeneral }) {
  const e = b.estadisticas;
  const maxDia = maxTotal(e.porDia);
  const maxHora = maxTotal(e.porHora);
  return (
    <SectionCard title="Estadísticas" icon="insights">
      <Line bold>Productos más vendidos</Line>
      {e.topProductos.length === 0 ? <Line tone="secondary">Sin ventas en el periodo.</Line> : null}
      {e.topProductos.map((p, i) => (
        <ListCard
          key={p.productoId}
          icon={i < 3 ? "emoji-events" : "label-outline"}
          tone={i === 0 ? "warning" : "brand"}
          title={`${i + 1}. ${p.nombre}`}
          subtitle={`${formatNumber(p.unidades)} ${p.unidades === 1 ? "unidad" : "unidades"}`}
          meta={`Utilidad ${formatMoney(p.utilidad)}`}
          amount={formatMoney(p.total)}
        />
      ))}

      {e.porVendedor.length > 0 ? <Subtitulo>Ventas por vendedor</Subtitulo> : null}
      {e.porVendedor.map((v) => (
        <InfoRow
          key={v.usuarioId}
          label={`${v.nombre} (${plural(v.cantidad, "venta", "ventas")})`}
          value={formatMoney(v.total)}
        />
      ))}

      {e.porDia.length > 0 ? <Subtitulo>Ventas por día</Subtitulo> : null}
      {e.porDia.map((d) => (
        <BarRow key={d.fecha} label={diaCorto(d.fecha)} value={d.total} max={maxDia} valueText={formatMoney(d.total)} />
      ))}

      {e.porHora.length > 0 ? <Subtitulo>Ventas por hora</Subtitulo> : null}
      {e.porHora.map((h) => (
        <BarRow key={h.hora} label={horaLabel(h.hora)} value={h.total} max={maxHora} valueText={formatMoney(h.total)} />
      ))}
    </SectionCard>
  );
}
