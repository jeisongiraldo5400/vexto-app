import { changeRepairStatus } from "@/admin/repairs/adapters";
import { ChoiceField } from "@/admin/repairs/choice-field";
import type { AssignForm } from "@/admin/repairs/hooks";
import { Badge, HeroCard, HeroLine, SectionCard } from "@/components/ui/design";
import { View } from "react-native";
import {
  RButton,
  RSubheading,
  RText,
  useRepairDetailCtx,
  type SectionProps,
} from "./repair-ui";
import {
  miscLabel,
  miscTone,
  priorityLabel,
  statusAction,
  statusLabel,
} from "./repair-status";

const NEXT: Record<string, string[]> = {
  RECEIVED: ["PENDING_DIAGNOSIS", "CANCELLED"],
  PENDING_DIAGNOSIS: ["DIAGNOSING", "CANCELLED"],
  DIAGNOSING: ["WAITING_CUSTOMER_APPROVAL", "NOT_REPAIRABLE", "CANCELLED"],
  WAITING_CUSTOMER_APPROVAL: ["CANCELLED", "NOT_REPAIRABLE"],
  APPROVED: ["READY_FOR_REPAIR", "WAITING_PART", "CANCELLED"],
  WAITING_PART: ["READY_FOR_REPAIR", "CANCELLED"],
  READY_FOR_REPAIR: ["IN_REPAIR", "CANCELLED"],
  IN_REPAIR: ["QUALITY_CONTROL", "WAITING_PART", "CANCELLED"],
  QUALITY_CONTROL: ["READY_FOR_PICKUP", "IN_REPAIR"],
  READY_FOR_PICKUP: ["DELIVERED"],
  DELIVERED: ["WARRANTY_RETURN"],
  WARRANTY_RETURN: ["PENDING_DIAGNOSIS", "DIAGNOSING"],
};

const statusPermission = (status: string) =>
  status === "CANCELLED"
    ? "reparaciones:cancelar"
    : status === "DELIVERED"
      ? "reparaciones:entregar"
      : "reparaciones:editar";

const DESTRUCTIVE = ["CANCELLED", "NOT_REPAIRABLE"];

/** Encabezado de la orden y checklist de recepción. */
export function RepairSummary({ order: o }: Pick<SectionProps, "order">) {
  const closed = ["CANCELLED", "NOT_REPAIRABLE"].includes(o.status);
  const checklist = o.checklist ?? [];
  return (
    <>
      <HeroCard
        eyebrow="Orden de reparación"
        title={o.orderNumber}
        badge={statusLabel(o.status)}
        tone={closed ? "error" : "brand"}
      >
        {o.reportedIssue ? (
          <HeroLine icon="report-problem">{o.reportedIssue}</HeroLine>
        ) : null}
        <HeroLine icon="person">{`Cliente: ${o.cliente?.nombre ?? o.customerId}`}</HeroLine>
        <HeroLine icon="smartphone">
          {`Equipo: ${o.equipo?.imei ?? o.equipo?.serial_number ?? o.deviceId}`}
        </HeroLine>
        <HeroLine icon="flag">{`Prioridad: ${priorityLabel(o.priority)}`}</HeroLine>
      </HeroCard>
      {checklist.length > 0 ? (
        <SectionCard title="Checklist de recepción" icon="fact-check">
          {checklist.map((item, i) => (
            <View
              key={i}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <View style={{ flex: 1 }}>
                <RText>{item.label}</RText>
                {item.notes ? <RText tone="secondary">{item.notes}</RText> : null}
              </View>
              <Badge label={miscLabel(item.result)} tone={miscTone(item.result)} />
            </View>
          ))}
        </SectionCard>
      ) : null}
    </>
  );
}

/** Transiciones de estado permitidas y asignación de técnico. */
export function StatusSection({
  order: o,
  closed,
  resources,
  resourcesError,
  onRetryResources,
  assign,
}: SectionProps & {
  resourcesError: boolean;
  onRetryResources: () => Promise<unknown>;
  assign: AssignForm;
}) {
  const { id, can } = useRepairDetailCtx();
  const next = (NEXT[o.status] ?? []).filter((s) => can(statusPermission(s)));
  const canAssign = can("reparaciones:asignar") && !closed;
  if (next.length === 0 && !canAssign && !resourcesError) return null;
  const firstForward = next.find((s) => !DESTRUCTIVE.includes(s));
  return (
    <SectionCard title="Cambiar estado" icon="sync-alt">
      {next.map((status) => (
        <View key={status}>
          <RButton
            label={statusAction(status)}
            variant={
              DESTRUCTIVE.includes(status)
                ? "danger"
                : status === firstForward
                  ? "primary"
                  : "outline"
            }
            action={() => changeRepairStatus(id, status)}
            confirm={
              status === "CANCELLED" || status === "DELIVERED"
                ? {
                    title:
                      status === "CANCELLED"
                        ? "Cancelar orden"
                        : "Entregar equipo",
                    message: `¿Cambiar la orden ${o.orderNumber} a ${statusLabel(status)}? Esta acción cierra la orden.`,
                  }
                : undefined
            }
          />
        </View>
      ))}
      {resourcesError && (
        <RButton label="Reintentar catálogos" action={onRetryResources} />
      )}
      {canAssign && (
        <>
          <RSubheading>Técnico asignado</RSubheading>
          <ChoiceField
            label="Técnico"
            value={assign.tech}
            onChange={assign.setTech}
            options={resources?.tecnicos ?? []}
          />
          <RButton
            label="Asignar"
            action={assign.assign}
            disabled={!assign.tech}
          />
        </>
      )}
    </SectionCard>
  );
}
