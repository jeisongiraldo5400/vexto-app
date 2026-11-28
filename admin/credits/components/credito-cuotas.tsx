import { Badge, Divider, IconTile, SectionCard } from "@/components/ui/design";
import { Line } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { formatCurrency, formatDateLabel } from "@/core/format";
import { View } from "react-native";

import type { CreditoCuota } from "../adapters";
import { estadoCuotaLabel, tonoEstadoCredito } from "./estado-credito";

/** Plan de cuotas: número, vencimiento, valor, saldo y estado. */
export function CreditoCuotas({ cuotas }: { cuotas: CreditoCuota[] }) {
  if (cuotas.length === 0) return null;
  return (
    <SectionCard
      title="Cuotas"
      icon="calendar-month"
      right={<Badge label={`${cuotas.length}`} tone="brand" />}
    >
      {cuotas.map((cu, idx) => {
        const tone = tonoEstadoCredito(cu.estado);
        return (
          <View key={cu.id ?? cu.numero} style={{ gap: Spacing.md }}>
            {idx > 0 ? <Divider /> : null}
            <View
              style={{ flexDirection: "row", gap: 12, alignItems: "center" }}
            >
              <IconTile
                icon="event"
                size={34}
                tone={tone === "error" ? "error" : "brand"}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Line bold>
                  {cu.numero === 0 ? "Cuota inicial" : `Cuota #${cu.numero}`}
                </Line>
                <Line tone={cu.estado === "vencida" ? "error" : "secondary"}>
                  {`Vence ${formatDateLabel(cu.fechaVencimiento)}`}
                </Line>
              </View>
              <View style={{ alignItems: "flex-end", gap: 4 }}>
                <Line bold>{formatCurrency(cu.monto)}</Line>
                {cu.saldoPendiente > 0 && cu.saldoPendiente !== cu.monto ? (
                  <Line tone="warning">{`Saldo ${formatCurrency(cu.saldoPendiente)}`}</Line>
                ) : null}
                <Badge label={estadoCuotaLabel(cu.estado)} tone={tone} />
              </View>
            </View>
          </View>
        );
      })}
    </SectionCard>
  );
}
