import { QA_ITEMS, type QaForm } from "@/admin/repairs/hooks";
import { Badge, SectionCard } from "@/components/ui/design";
import { Switch, View } from "react-native";
import {
  RButton,
  RText,
  useRepairDetailCtx,
  type SectionProps,
} from "./repair-ui";

/** Resultados de QA y checklist de control de calidad. */
export function QaSection({
  order: o,
  form,
}: Pick<SectionProps, "order"> & { form: QaForm }) {
  const { c, can } = useRepairDetailCtx();
  const results = o.qa ?? [];
  const editable = can("reparaciones:completar") && o.status === "QUALITY_CONTROL";
  if (results.length === 0 && !editable) return null;
  return (
    <SectionCard title="Control de calidad" icon="verified">
      {results.map((q) => (
        <View
          key={q.id}
          style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
        >
          <Badge
            label={q.passed ? "Aprobado" : "Rechazado"}
            tone={q.passed ? "success" : "error"}
          />
          {q.notes ? (
            <View style={{ flex: 1 }}>
              <RText tone="secondary">{q.notes}</RText>
            </View>
          ) : null}
        </View>
      ))}
      {editable && (
        <>
          {QA_ITEMS.map((label) => (
            <View
              key={label}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                minHeight: 44,
              }}
            >
              <RText>{label}</RText>
              <Switch
                accessibilityLabel={label}
                value={form.checks[label] ?? false}
                onValueChange={(v) => form.toggle(label, v)}
                trackColor={{ true: c.tint, false: c.border }}
              />
            </View>
          ))}
          <RButton label="Guardar QA" variant="primary" action={form.save} />
        </>
      )}
    </SectionCard>
  );
}
