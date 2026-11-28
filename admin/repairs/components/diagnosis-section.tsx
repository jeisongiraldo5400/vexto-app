import type { DiagnosisForm } from "@/admin/repairs/hooks";
import { SectionCard } from "@/components/ui/design";
import {
  RButton,
  RField,
  RItem,
  RSubheading,
  RText,
  useRepairDetailCtx,
  type SectionProps,
} from "./repair-ui";

export function DiagnosisSection({
  order: o,
  closed,
  form,
}: SectionProps & { form: DiagnosisForm }) {
  const { can } = useRepairDetailCtx();
  const items = (o.diagnosticos ?? []).filter((d) => d.technical_diagnosis);
  const editable = can("reparaciones:diagnosticar") && !closed;
  return (
    <SectionCard title="Diagnóstico" icon="troubleshoot">
      {items.length === 0 && !editable ? (
        <RText tone="secondary">Aún no hay diagnóstico registrado.</RText>
      ) : null}
      {items.map((d) => (
        <RItem key={d.id}>
          <RText>{d.technical_diagnosis ?? ""}</RText>
        </RItem>
      ))}
      {editable && (
        <>
          <RSubheading>Nuevo diagnóstico</RSubheading>
          <RField
            label="Diagnóstico interno"
            value={form.note}
            onChange={form.setNote}
            multiline
          />
          <RField
            label="Resumen para cliente"
            value={form.publicNote}
            onChange={form.setPublicNote}
            multiline
          />
          <RButton
            label="Guardar diagnóstico"
            variant="primary"
            action={form.save}
            disabled={!form.note.trim()}
          />
        </>
      )}
    </SectionCard>
  );
}
