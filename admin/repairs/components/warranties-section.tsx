import type { WarrantyForm } from "@/admin/repairs/hooks";
import { Badge, Divider, SectionCard } from "@/components/ui/design";
import { formatDateLabel } from "@/core/format";
import { View } from "react-native";
import {
  RButton,
  RField,
  RItem,
  RSubheading,
  RText,
  useRepairDetailCtx,
  type SectionProps,
} from "./repair-ui";
import { miscLabel, miscTone } from "./repair-status";

/** Creación de garantías y gestión de reclamos. */
export function WarrantiesSection({
  order: o,
  form,
}: Pick<SectionProps, "order"> & { form: WarrantyForm }) {
  const { can } = useRepairDetailCtx();
  if (!can("garantias:ver")) return null;
  const warranties = o.garantias ?? [];
  const canCreate =
    can("garantias:crear") && ["READY_FOR_PICKUP", "DELIVERED"].includes(o.status);
  return (
    <SectionCard title="Garantías" icon="shield">
      {warranties.length === 0 && !canCreate ? (
        <RText tone="secondary">Sin garantías registradas.</RText>
      ) : null}
      {canCreate && (
        <>
          <RSubheading>Nueva garantía</RSubheading>
          <RField
            label="Días"
            value={form.days}
            onChange={form.setDays}
            kind="int"
          />
          <RField
            label="Condiciones"
            value={form.terms}
            onChange={form.setTerms}
            multiline
          />
          <RButton
            label="Crear garantía"
            variant="primary"
            action={form.create}
            disabled={form.invalid}
          />
          {warranties.length > 0 ? <Divider /> : null}
        </>
      )}
      {warranties.map((w) => (
        <RItem key={w.id}>
          <RText bold>{w.coverage}</RText>
          <RText tone="secondary">{`Vence: ${formatDateLabel(w.expires_at)}`}</RText>
          {can("garantias:editar") && (
            <>
              <RField
                label="Motivo de reclamo"
                value={form.reasons[w.id] ?? ""}
                onChange={(v) => form.setReason(w.id, v)}
              />
              <RButton
                label="Abrir reclamo"
                action={() => form.openClaim(w.id)}
                disabled={!form.reasons[w.id]?.trim()}
              />
              {(w.reclamos ?? []).map((claim) => (
                <View key={claim.id} style={{ gap: 8, marginTop: 4 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <RText>{claim.reason}</RText>
                    </View>
                    <Badge label={miscLabel(claim.status)} tone={miscTone(claim.status)} />
                  </View>
                  {claim.status === "OPEN" && (
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <View style={{ flex: 1 }}>
                        <RButton
                          label="Resolver"
                          variant="primary"
                          action={() => form.resolveClaim(claim.id, "RESOLVED")}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <RButton
                          label="Rechazar"
                          variant="danger"
                          action={() => form.resolveClaim(claim.id, "REJECTED")}
                        />
                      </View>
                    </View>
                  )}
                </View>
              ))}
            </>
          )}
        </RItem>
      ))}
    </SectionCard>
  );
}
