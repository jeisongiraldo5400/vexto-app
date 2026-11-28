import { formatFechaHora } from "@/admin/cash-register/adapters";
import { Badge, Divider, IconTile, InfoRow, SectionCard } from "@/components/ui/design";
import { Line } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { View } from "react-native";

import { formatMoney, plural, type BalanceGeneral, type FlujoMetodo } from "../adapters";

function MetodoRow({ m }: { m: FlujoMetodo }) {
  return (
    <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
      <IconTile icon={m.esEfectivo ? "payments" : "account-balance"} size={34} />
      <View style={{ flex: 1, gap: 2 }}>
        <Line bold>{m.metodoNombre}</Line>
        <Line tone="secondary">{`+${formatMoney(m.entradas)} · −${formatMoney(m.salidas)}`}</Line>
      </View>
      <Line bold tone={m.neto < 0 ? "error" : "success"}>
        {formatMoney(m.neto)}
      </Line>
    </View>
  );
}

/** "¿Con cuánta plata cuento?": dinero por método, cajas abiertas y cierres. */
export function DineroSection({ balance: b }: { balance: BalanceGeneral }) {
  const { cajas, flujo } = b;
  return (
    <SectionCard title="¿Con cuánta plata cuento?" icon="account-balance-wallet">
      {flujo.porMetodo.length === 0 ? (
        <Line tone="secondary">Sin entradas ni salidas de dinero en el periodo.</Line>
      ) : null}
      {flujo.porMetodo.map((m, i) => (
        <View key={m.metodoPagoId ?? `sin-metodo-${i}`} style={{ gap: Spacing.md }}>
          {i > 0 ? <Divider /> : null}
          <MetodoRow m={m} />
        </View>
      ))}

      <Divider />
      <InfoRow
        label="Efectivo en cajas abiertas"
        value={formatMoney(cajas.efectivoCajasAbiertas)}
        bold
      />
      {cajas.abiertas.length === 0 ? <Line tone="secondary">No hay cajas abiertas.</Line> : null}
      {cajas.abiertas.map((a) => (
        <View key={a.sesionId} style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          <IconTile icon="point-of-sale" tone="success" size={34} />
          <View style={{ flex: 1, gap: 2 }}>
            <Line bold>{a.usuarioNombre}</Line>
            <Line tone="secondary">{`Abierta ${formatFechaHora(a.abiertaAt)}`}</Line>
          </View>
          <Line bold>{formatMoney(a.efectivoEsperado)}</Line>
        </View>
      ))}

      <Divider />
      <InfoRow label="Cierres del periodo" value={plural(cajas.cierresPeriodo, "cierre", "cierres")} />
      {cajas.cierresPeriodo > 0 ? (
        <InfoRow label="Efectivo contado" value={formatMoney(cajas.contadoCierres)} />
      ) : null}
      {cajas.faltantes > 0 || cajas.sobrantes > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm }}>
          {cajas.faltantes > 0 ? (
            <Badge label={`Faltantes ${formatMoney(cajas.faltantes)}`} tone="error" />
          ) : null}
          {cajas.sobrantes > 0 ? (
            <Badge label={`Sobrantes ${formatMoney(cajas.sobrantes)}`} tone="warning" />
          ) : null}
        </View>
      ) : null}
    </SectionCard>
  );
}
