import {
  Badge,
  Divider,
  IconTile,
  SectionCard,
  type IconName,
  type Tone,
} from "@/components/ui/design";
import { ActionButton, Line, useThemeColors } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { formatCurrency } from "@/core/format";
import { Text, View } from "react-native";

import {
  esTraspaso,
  formatFechaHora,
  textoMovimiento,
  tituloMovimiento,
  type CajaEgreso,
  type CajaMovimiento,
} from "../adapters";

/**
 * Solo ingresos y retiros manuales, vigentes y sin documento asociado: los que
 * nacen de una venta, devolución o entrega entre cajas (`referenciaTipo`) no se anulan.
 */
export function esMovimientoAnulable(m: CajaMovimiento, usuarioId?: string) {
  return (
    m.tipo !== "REEMBOLSO" &&
    !m.referenciaTipo &&
    !m.anuladoAt &&
    m.usuarioId === usuarioId
  );
}

const ESTILO: Record<string, { icon: IconName; tone: Tone; signo: string }> = {
  INGRESO: { icon: "arrow-downward", tone: "success", signo: "+" },
  RETIRO: { icon: "arrow-upward", tone: "error", signo: "−" },
  REEMBOLSO: { icon: "undo", tone: "warning", signo: "−" },
};

/** Fila de un movimiento o egreso: icono de tipo, textos y monto con su signo. */
function FilaMovimiento({
  resumen,
  icon,
  tone,
  title,
  subtitle,
  meta,
  monto,
  anulado = false,
  badge,
}: {
  /** Texto completo para lectores de pantalla (y para ubicar la fila). */
  resumen: string;
  icon: IconName;
  tone: Tone;
  title: string;
  subtitle: string;
  meta: string;
  monto: string;
  anulado?: boolean;
  /** Etiqueta bajo el monto (p. ej. "Gasto" o "Compra"). */
  badge?: { label: string; tone: Tone };
}) {
  const c = useThemeColors();
  const t = anulado ? c.textMuted : tone === "success" ? c.success : c.text;
  return (
    <View
      accessible
      accessibilityLabel={resumen}
      style={{ flexDirection: "row", gap: 12, alignItems: "center" }}
    >
      <IconTile
        icon={anulado ? "block" : icon}
        tone={anulado ? "neutral" : tone}
        size={38}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Text
          style={{
            color: anulado ? c.textMuted : c.text,
            fontSize: 15,
            fontWeight: "700",
          }}
        >
          {title}
        </Text>
        <Text style={{ color: c.textSecondary, fontSize: 14 }}>{subtitle}</Text>
        <Text style={{ color: c.textMuted, fontSize: 12 }}>{meta}</Text>
      </View>
      <View style={{ alignItems: "flex-end", gap: 4 }}>
        <Text
          style={{
            color: t,
            fontSize: 16,
            fontWeight: "800",
            textDecorationLine: anulado ? "line-through" : "none",
          }}
        >
          {monto}
        </Text>
        {anulado ? (
          <Badge label="Anulado" tone="neutral" />
        ) : badge ? (
          <Badge label={badge.label} tone={badge.tone} />
        ) : null}
      </View>
    </View>
  );
}

const EGRESO: Record<
  CajaEgreso["tipo"],
  { nombre: string; icon: IconName; tone: Tone; esta: string }
> = {
  GASTO: { nombre: "Gasto", icon: "receipt", tone: "warning", esta: "este gasto" },
  COMPRA: {
    nombre: "Compra",
    icon: "shopping-cart",
    tone: "info",
    esta: "esta compra",
  },
};

/**
 * Movimientos de la sesión (incluye anulados, que no suman) y los gastos y compras
 * de Finanzas pagados desde la caja. `onAnular` se ofrece solo en los movimientos
 * propios anulables; `onAnularEgreso` en los egresos de la caja abierta propia (el
 * backend valida que los haya registrado el mismo usuario).
 */
export function MovimientosCaja({
  movimientos,
  egresos = [],
  usuarioId,
  busy = false,
  onAnular,
  onAnularEgreso,
}: {
  movimientos: CajaMovimiento[];
  egresos?: CajaEgreso[];
  usuarioId?: string;
  busy?: boolean;
  onAnular?: (m: CajaMovimiento) => void;
  onAnularEgreso?: (e: CajaEgreso) => void;
}) {
  const vigentes = movimientos.filter((m) => !m.anuladoAt).length;
  return (
    <>
      <SectionCard
        title="Movimientos"
        icon="swap-vert"
        right={
          movimientos.length > 0 ? (
            <Badge label={String(vigentes)} tone="brand" />
          ) : null
        }
      >
        {movimientos.length === 0 ? (
          <Line tone="secondary">Sin ingresos, retiros ni reembolsos.</Line>
        ) : null}
        {movimientos.map((m, idx) => {
          const tipo = tituloMovimiento(m);
          const traspaso = esTraspaso(m);
          const est = ESTILO[m.tipo] ?? ESTILO.RETIRO;
          return (
            <View key={m.id} style={{ gap: Spacing.md }}>
              {idx > 0 ? <Divider /> : null}
              <FilaMovimiento
                resumen={`${tipo} · ${formatCurrency(m.monto)}${m.anuladoAt ? " · Anulado" : ""}`}
                icon={traspaso ? "swap-horiz" : est.icon}
                tone={est.tone}
                title={tipo}
                subtitle={traspaso ? m.motivo : textoMovimiento(m)}
                meta={`${m.metodoPagoNombre ?? "Método"} · ${formatFechaHora(m.createdAt)}`}
                monto={`${est.signo} ${formatCurrency(m.monto)}`}
                anulado={!!m.anuladoAt}
              />
              {onAnular && esMovimientoAnulable(m, usuarioId) ? (
                <ActionButton
                  label={`Anular ${tipo.toLowerCase()} de ${formatCurrency(m.monto)}`}
                  variant="danger"
                  busy={busy}
                  confirm={{
                    title: "Anular movimiento",
                    message: `¿Anular el ${tipo.toLowerCase()} de ${formatCurrency(m.monto)}? Dejará de contar en el arqueo.`,
                    confirmText: "Anular",
                  }}
                  onPress={() => onAnular(m)}
                />
              ) : null}
            </View>
          );
        })}
      </SectionCard>
      {egresos.length > 0 ? (
        <SectionCard
          title="Gastos y compras"
          icon="receipt-long"
          right={<Badge label={String(egresos.length)} tone="warning" />}
        >
          <Line tone="secondary">
            Registrados en Finanzas y pagados desde esta caja.
          </Line>
          {egresos.map((g, idx) => {
            const est = EGRESO[g.tipo] ?? EGRESO.GASTO;
            const monto = formatCurrency(g.monto);
            return (
              <View key={`${g.tipo}-${g.id}`} style={{ gap: Spacing.sm }}>
                {idx > 0 ? <Divider /> : null}
                <FilaMovimiento
                  resumen={`${est.nombre} · ${g.concepto} · ${monto}`}
                  icon={est.icon}
                  tone={est.tone}
                  title={g.concepto}
                  subtitle={g.metodoPagoNombre ?? "Sin método"}
                  meta={formatFechaHora(g.createdAt)}
                  monto={`− ${monto}`}
                  badge={{ label: est.nombre, tone: est.tone }}
                />
                {onAnularEgreso ? (
                  <View style={{ alignItems: "flex-end" }}>
                    <ActionButton
                      label="Anular"
                      icon="block"
                      variant="ghost"
                      compact
                      busy={busy}
                      confirm={{
                        title: `Anular ${est.nombre.toLowerCase()}`,
                        message: `¿Anular ${est.esta} de ${monto} (${g.concepto})? Se elimina de Finanzas${g.esEfectivo ? " y su monto vuelve al efectivo esperado" : ""}.`,
                        confirmText: "Anular",
                      }}
                      onPress={() => onAnularEgreso(g)}
                    />
                  </View>
                ) : null}
              </View>
            );
          })}
        </SectionCard>
      ) : null}
    </>
  );
}
