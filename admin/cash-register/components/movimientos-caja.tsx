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
        {anulado ? <Badge label="Anulado" tone="neutral" /> : null}
      </View>
    </View>
  );
}

/**
 * Movimientos de la sesión (incluye anulados, que no suman) y egresos sellados.
 * `onAnular` se ofrece solo en los movimientos propios anulables.
 */
export function MovimientosCaja({
  movimientos,
  egresos = [],
  usuarioId,
  busy = false,
  onAnular,
}: {
  movimientos: CajaMovimiento[];
  egresos?: CajaEgreso[];
  usuarioId?: string;
  busy?: boolean;
  onAnular?: (m: CajaMovimiento) => void;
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
        <SectionCard title="Gastos y compras" icon="receipt-long">
          {egresos.map((g, idx) => {
            const nombre = g.tipo === "COMPRA" ? "Compra" : "Gasto";
            return (
              <View key={`${g.tipo}-${g.id}`} style={{ gap: Spacing.md }}>
                {idx > 0 ? <Divider /> : null}
                <FilaMovimiento
                  resumen={`${nombre} · ${formatCurrency(g.monto)}`}
                  icon={g.tipo === "COMPRA" ? "shopping-cart" : "receipt"}
                  tone="warning"
                  title={nombre}
                  subtitle={g.concepto}
                  meta={`${g.metodoPagoNombre ?? "Sin método"} · ${formatFechaHora(g.createdAt)}`}
                  monto={`− ${formatCurrency(g.monto)}`}
                />
              </View>
            );
          })}
        </SectionCard>
      ) : null}
    </>
  );
}
