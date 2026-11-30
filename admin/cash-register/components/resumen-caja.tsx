import {
  Badge,
  Divider,
  IconTile,
  InfoRow,
  SectionCard,
} from "@/components/ui/design";
import { Line, useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing } from "@/constants/theme";
import { formatCurrency } from "@/core/format";
import { Text, View } from "react-native";

import type { CajaResumen } from "../adapters";

const mas = (v: number) => `+ ${formatCurrency(v)}`;
const menos = (v: number) => `− ${formatCurrency(v)}`;

/** Conteo en una celda: número grande y etiqueta debajo. */
function Stat({ label, value }: { label: string; value: number }) {
  const c = useThemeColors();
  return (
    <View
      style={{
        flexBasis: "30%",
        flexGrow: 1,
        paddingVertical: Spacing.sm + 2,
        paddingHorizontal: Spacing.sm,
        borderRadius: Radius.md,
        backgroundColor: c.background,
        alignItems: "center",
        gap: 2,
      }}
    >
      <Text style={{ color: c.text, fontSize: 20, fontWeight: "800" }}>
        {String(value)}
      </Text>
      <Text
        style={{ color: c.textSecondary, fontSize: 12, textAlign: "center" }}
      >
        {label}
      </Text>
    </View>
  );
}

/** Arqueo: cuadre del efectivo, totales por método, cobros por origen y conteos. */
export function ResumenCaja({ resumen: r }: { resumen: CajaResumen }) {
  const e = r.efectivo;
  const egresos = e.gastos + e.compras;
  return (
    <>
      <SectionCard title="Efectivo en caja" icon="payments">
        <InfoRow label="Base inicial" value={formatCurrency(r.baseInicial)} />
        <InfoRow
          label="Cobros en efectivo"
          value={mas(e.cobros)}
          tone={e.cobros > 0 ? "success" : undefined}
        />
        <InfoRow
          label="Ingresos"
          value={mas(e.ingresos)}
          tone={e.ingresos > 0 ? "success" : undefined}
        />
        <InfoRow
          label="Gastos y compras"
          value={menos(egresos)}
          tone={egresos > 0 ? "error" : undefined}
        />
        {e.gastos > 0 && e.compras > 0 ? (
          <Line tone="secondary">
            {`Gastos ${formatCurrency(e.gastos)} · Compras ${formatCurrency(e.compras)}`}
          </Line>
        ) : null}
        <InfoRow
          label="Retiros"
          value={menos(e.retiros)}
          tone={e.retiros > 0 ? "error" : undefined}
        />
        <InfoRow
          label="Reembolsos"
          value={menos(e.reembolsos)}
          tone={e.reembolsos > 0 ? "error" : undefined}
        />
        <Divider />
        <InfoRow
          label="Efectivo esperado"
          value={formatCurrency(e.esperado)}
          big
        />
      </SectionCard>

      <SectionCard title="Totales por método" icon="account-balance-wallet">
        {r.porMetodo.length === 0 ? (
          <Line tone="secondary">Aún no hay cobros ni movimientos.</Line>
        ) : null}
        {r.porMetodo.map((m, idx) => (
          <View
            key={m.metodoPagoId ?? "sin-metodo"}
            style={{ gap: Spacing.md }}
          >
            {idx > 0 ? <Divider /> : null}
            <View
              style={{ flexDirection: "row", gap: 12, alignItems: "center" }}
            >
              <IconTile
                icon={m.esEfectivo ? "payments" : "credit-card"}
                size={36}
                tone={m.esEfectivo ? "success" : "info"}
              />
              <View style={{ flex: 1, gap: 3 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <Line bold>{m.metodoPagoNombre}</Line>
                  {m.esEfectivo ? (
                    <Badge label="Efectivo" tone="success" />
                  ) : null}
                </View>
                <Line tone="secondary">{`Cobros: ${formatCurrency(m.cobros)} (${m.cantidadCobros})`}</Line>
                {m.ingresos || m.retiros || m.reembolsos || m.egresos ? (
                  <Line tone="secondary">
                    {`Ingresos ${formatCurrency(m.ingresos)} · Retiros ${formatCurrency(m.retiros)} · Reembolsos ${formatCurrency(m.reembolsos)} · Gastos y compras ${formatCurrency(m.egresos)}`}
                  </Line>
                ) : null}
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Line tone="secondary">Neto</Line>
                <Line bold>{formatCurrency(m.neto)}</Line>
              </View>
            </View>
          </View>
        ))}
      </SectionCard>

      <SectionCard title="Cobros por origen" icon="point-of-sale">
        <InfoRow
          label="Ventas"
          value={formatCurrency(r.cobrosPorOrigen.ventas)}
        />
        <InfoRow
          label="Abonos a crédito"
          value={formatCurrency(r.cobrosPorOrigen.creditos)}
        />
        <InfoRow
          label="Reparaciones"
          value={formatCurrency(r.cobrosPorOrigen.reparaciones)}
        />
        <InfoRow
          label="Separados"
          value={formatCurrency(r.cobrosPorOrigen.separados)}
        />
        <Divider />
        <InfoRow
          label="Total cobrado"
          value={formatCurrency(r.totales.cobros)}
          bold
        />
      </SectionCard>

      <SectionCard title="Operaciones" icon="insights">
        <View
          style={{ flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm }}
        >
          <Stat label="Ventas" value={r.conteos.ventas} />
          <Stat label="Pagos" value={r.conteos.pagos} />
          <Stat label="Abonos de separado" value={r.conteos.abonosSeparado} />
          <Stat label="Anulaciones" value={r.conteos.anulaciones} />
          <Stat label="Devoluciones" value={r.conteos.devoluciones} />
          <Stat label="Movimientos" value={r.conteos.movimientos} />
        </View>
      </SectionCard>
    </>
  );
}
