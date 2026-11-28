import { formatFechaHora } from "@/admin/cash-register/adapters";
import { repairAction } from "@/admin/repairs/adapters";
import { SectionCard } from "@/components/ui/design";
import { View } from "react-native";
import {
  RButton,
  RText,
  useRepairDetailCtx,
  type SectionProps,
} from "./repair-ui";

/** Enlace del portal del cliente y su renovación. */
export function PortalSection({ order: o }: Pick<SectionProps, "order">) {
  const { id, can } = useRepairDetailCtx();
  if (!can("reparaciones:compartir")) return null;
  return (
    <SectionCard title="Portal del cliente" icon="link">
      <RText tone="secondary">
        {o.trackingToken ? `Código de seguimiento: ${o.trackingToken}` : "Sin enlace activo."}
      </RText>
      <RButton
        label="Revocar enlace anterior y renovar"
        variant="danger"
        action={() => repairAction(id, "portal/renovar")}
        confirm={{
          title: "Revocar enlace",
          message:
            "El enlace actual dejará de funcionar para el cliente. ¿Generar uno nuevo?",
        }}
      />
    </SectionCard>
  );
}

/** Historial de eventos de la orden. */
export function TimelineSection({ order: o }: Pick<SectionProps, "order">) {
  const { c } = useRepairDetailCtx();
  const events = o.timeline ?? [];
  return (
    <SectionCard title="Historial" icon="history">
      {events.length === 0 ? <RText tone="secondary">Sin eventos.</RText> : null}
      {events.map((e, i) => (
        <View key={e.id} style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ alignItems: "center", width: 12 }}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                marginTop: 5,
                backgroundColor: i === 0 ? c.tint : c.textMuted,
              }}
            />
            {i < events.length - 1 ? (
              <View style={{ flex: 1, width: 2, backgroundColor: c.borderSubtle, marginTop: 2 }} />
            ) : null}
          </View>
          <View style={{ flex: 1, paddingBottom: 10 }}>
            <RText bold>{e.title}</RText>
            <RText tone="secondary">{formatFechaHora(e.created_at)}</RText>
          </View>
        </View>
      ))}
    </SectionCard>
  );
}
