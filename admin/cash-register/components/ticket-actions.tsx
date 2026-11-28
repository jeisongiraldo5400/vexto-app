import { ActionButton } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { useActionRunner } from "@/core/query/use-action-runner";
import { View } from "react-native";

import {
  compartirTicketCaja,
  imprimirTicketCaja,
  type TicketCajaData,
} from "../ticket";

/** Compartir (PDF) o imprimir el comprobante de una sesión de caja. */
export function TicketActions(data: TicketCajaData) {
  const { busy, run } = useActionRunner([]);
  return (
    <View style={{ gap: Spacing.sm }}>
      <ActionButton
        label="Compartir comprobante"
        busy={busy}
        onPress={() => void run(() => compartirTicketCaja(data))}
      />
      <ActionButton
        label="Imprimir comprobante"
        busy={busy}
        onPress={() => void run(() => imprimirTicketCaja(data))}
      />
    </View>
  );
}

/** Corte X de la caja abierta: informe parcial para compartir o imprimir. */
export function CorteXAction(data: TicketCajaData) {
  const { busy, run } = useActionRunner([]);
  return (
    <ActionButton
      label="Corte X"
      busy={busy}
      onPress={() => void run(() => compartirTicketCaja(data))}
    />
  );
}
