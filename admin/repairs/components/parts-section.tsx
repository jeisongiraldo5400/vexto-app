import { partAction } from "@/admin/repairs/adapters";
import { ChoiceField } from "@/admin/repairs/choice-field";
import type { PartForm } from "@/admin/repairs/hooks";
import { Badge, Divider, SectionCard } from "@/components/ui/design";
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

/** Reserva, consumo y devolución de repuestos. */
export function PartsSection({
  order: o,
  closed,
  resources,
  form,
}: SectionProps & { form: PartForm }) {
  const { can } = useRepairDetailCtx();
  if (!can("inventario:editar", "inventario")) return null;
  const parts = o.partes ?? [];
  const editable = can("reparaciones:editar") && !closed;
  return (
    <SectionCard title="Repuestos" icon="memory">
      {parts.length === 0 && !editable ? (
        <RText tone="secondary">Sin repuestos reservados.</RText>
      ) : null}
      {editable && (
        <>
          <RSubheading>Reservar repuesto</RSubheading>
          <ChoiceField
            label="Producto"
            value={form.product}
            onChange={form.setProduct}
            options={resources?.productos ?? []}
          />
          <ChoiceField
            label="Almacén"
            value={form.warehouse}
            onChange={form.setWarehouse}
            options={resources?.almacenes ?? []}
          />
          <RField
            label="Cantidad"
            value={form.qty}
            onChange={form.setQty}
            kind="int"
          />
          <RButton
            label="Reservar"
            variant="primary"
            action={form.reserve}
            disabled={form.invalid}
          />
          {parts.length > 0 ? <Divider /> : null}
        </>
      )}
      {parts.map((p) => (
        <RItem key={p.id}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <RText bold>{`${Number(p.quantity)} unidad(es)`}</RText>
            <Badge label={miscLabel(p.status)} tone={miscTone(p.status)} />
          </View>
          {can("reparaciones:editar") && (
            <>
              {p.status === "RESERVED" && !closed && (
                <RButton
                  label="Consumir"
                  action={() => partAction(p.id, "consumir")}
                />
              )}
              {p.status !== "RETURNED" && (
                <RButton
                  label="Devolver"
                  variant="danger"
                  action={() => partAction(p.id, "devolver")}
                  confirm={{
                    title: "Devolver repuesto",
                    message: `¿Devolver ${p.quantity} unidad(es) al inventario?`,
                  }}
                />
              )}
            </>
          )}
        </RItem>
      ))}
    </SectionCard>
  );
}
