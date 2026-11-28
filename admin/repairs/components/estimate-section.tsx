import { estimateAction } from "@/admin/repairs/adapters";
import { ChoiceField } from "@/admin/repairs/choice-field";
import type { EstimateForm } from "@/admin/repairs/hooks";
import { Badge, Divider, InfoRow, SectionCard } from "@/components/ui/design";
import { formatCurrency } from "@/core/format";
import { MaterialIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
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

const LINE_TYPES = ["LABOR", "PART", "SERVICE", "OTHER"].map((id) => ({
  id,
  nombre: miscLabel(id),
}));

/** Enlace de texto con icono (agregar concepto, editar borrador). */
function LinkButton({
  icon,
  label,
  onPress,
  disabled = false,
}: {
  icon: "add" | "edit";
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { c } = useRepairDetailCtx();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        alignSelf: "flex-start",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <MaterialIcons name={icon} size={18} color={c.tint} />
      <Text style={{ color: c.tint, fontWeight: "700", fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

/** Cotizaciones existentes y editor del borrador. */
export function EstimateSection({
  order: o,
  closed,
  form,
}: SectionProps & { form: EstimateForm }) {
  const { can, busy } = useRepairDetailCtx();
  if (!can("cotizaciones:ver")) return null;
  const canEditDraft =
    (form.editingEstimate
      ? can("cotizaciones:editar")
      : can("cotizaciones:crear")) &&
    !closed &&
    !o.cotizaciones?.some((e) => e.status === "APPROVED");
  const estimates = o.cotizaciones ?? [];
  return (
    <SectionCard title="Cotizaciones" icon="request-quote">
      {estimates.length === 0 && !canEditDraft ? (
        <RText tone="secondary">No hay cotizaciones.</RText>
      ) : null}
      {estimates.map((e) => (
        <RItem key={e.id}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <Badge label={miscLabel(e.status)} tone={miscTone(e.status)} />
            <RText bold>{formatCurrency(Number(e.total))}</RText>
          </View>
          {(e.items ?? []).map((line, i) => (
            <InfoRow
              key={i}
              label={`${line.description} × ${Number(line.quantity)}`}
              value={formatCurrency(Number(line.unit_price))}
            />
          ))}
          {e.status === "DRAFT" && can("cotizaciones:editar") && !closed && (
            <LinkButton
              icon="edit"
              label="Editar borrador"
              disabled={busy}
              onPress={() => form.startEdit(e)}
            />
          )}
          {e.status === "DRAFT" && can("cotizaciones:enviar") && (
            <RButton
              label="Enviar"
              action={() => estimateAction(e.id, "enviar")}
            />
          )}
          {e.status === "SENT" && can("cotizaciones:aprobar") && (
            <RButton
              label="Registrar aprobación"
              variant="primary"
              action={() => estimateAction(e.id, "aprobar")}
            />
          )}
        </RItem>
      ))}
      {canEditDraft && (
        <>
          {estimates.length > 0 ? <Divider /> : null}
          <RSubheading>
            {form.editingEstimate ? "Editar borrador" : "Nueva cotización"}
          </RSubheading>
          {form.lines.map((line, i) => (
            <RItem key={i}>
              <ChoiceField
                label="Tipo"
                value={line.type}
                onChange={(v) => form.updateLine(i, { type: v })}
                options={LINE_TYPES}
              />
              <RField
                label="Concepto"
                value={line.description}
                onChange={(v) => form.updateLine(i, { description: v })}
              />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <RField
                    label="Cantidad"
                    value={String(line.quantity)}
                    onChange={(v) => form.updateLine(i, { quantity: v })}
                    kind="int"
                  />
                </View>
                <View style={{ flex: 2 }}>
                  <RField
                    label="Precio"
                    value={String(line.unitPrice)}
                    onChange={(v) => form.updateLine(i, { unitPrice: v })}
                    kind="money"
                  />
                </View>
              </View>
            </RItem>
          ))}
          <LinkButton icon="add" label="Agregar concepto" onPress={form.addLine} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <RField
                label="Descuento"
                value={form.discount}
                onChange={form.setDiscount}
                kind="money"
              />
            </View>
            <View style={{ flex: 1 }}>
              <RField
                label="Impuesto"
                value={form.tax}
                onChange={form.setTax}
                kind="money"
              />
            </View>
          </View>
          <RButton
            label="Guardar borrador"
            variant="primary"
            action={form.save}
            disabled={form.invalid}
          />
        </>
      )}
    </SectionCard>
  );
}
