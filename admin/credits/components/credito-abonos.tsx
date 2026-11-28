import { ESTADO_PAGO_LABEL } from "@/admin/payments/adapters";
import {
  Badge,
  Divider,
  IconTile,
  SectionCard,
  type Tone,
} from "@/components/ui/design";
import { Line, QueryState } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { formatCurrency, formatDateLabel } from "@/core/format";
import { View } from "react-native";

import type { PagoCredito } from "../adapters";

const TONO_PAGO: Record<string, Tone> = {
  completado: "success",
  pendiente: "warning",
  parcial: "warning",
  cancelado: "error",
};

/** Abonos registrados a este crédito. */
export function CreditoAbonos({
  abonos,
  isLoading,
  error,
  onRetry,
}: {
  abonos: PagoCredito[];
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  return (
    <SectionCard title="Abonos" icon="account-balance-wallet">
      <QueryState
        isLoading={isLoading}
        error={error}
        onRetry={onRetry}
        empty={!isLoading && abonos.length === 0 && "Sin abonos registrados."}
      />
      {abonos.map((p, idx) => (
        <View key={p.id} style={{ gap: Spacing.md }}>
          {idx > 0 ? <Divider /> : null}
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <IconTile
              icon="payments"
              size={34}
              tone={p.estado === "cancelado" ? "neutral" : "brand"}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Line bold>{p.metodoPagoNombre || "—"}</Line>
              <Line tone="secondary">
                {formatDateLabel(p.fechaPago ?? p.createdAt ?? "")}
              </Line>
            </View>
            <View style={{ alignItems: "flex-end", gap: 4 }}>
              <Line bold>{formatCurrency(p.monto)}</Line>
              <Badge
                label={ESTADO_PAGO_LABEL[p.estado] ?? p.estado}
                tone={TONO_PAGO[p.estado] ?? "neutral"}
              />
            </View>
          </View>
        </View>
      ))}
    </SectionCard>
  );
}
