import { ChoiceField } from "@/admin/repairs/choice-field";
import {
  ActionButton,
  Chips,
  Field,
  Heading,
  Line,
  useThemeColors,
} from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";
import { Switch, Text, View } from "react-native";

import type { TipoMovimientoManual } from "../adapters";
import {
  CAJA_INVALIDATE,
  useCajaCategoriasQuery,
  useMetodosCaja,
  useMovimientoCajaForm,
} from "../hooks";
import { opcionesCategoria } from "../movimiento";

const TIPOS: { value: TipoMovimientoManual; label: string }[] = [
  { value: "INGRESO", label: "Ingreso" },
  { value: "RETIRO", label: "Retiro" },
];

const AYUDA: Record<TipoMovimientoManual, string> = {
  INGRESO:
    "Cualquier dinero que entra a la caja y no es una venta. Suma al efectivo del cierre.",
  RETIRO:
    "Cualquier dinero que sale de la caja. Se resta del efectivo del cierre.",
};

/** Entrada o salida manual de dinero de la caja abierta (en efectivo por defecto). */
export function MovimientoForm() {
  const form = useMovimientoCajaForm();
  const metodos = useMetodosCaja();
  const categorias = useCajaCategoriasQuery(form.tipo);
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);
  const c = useThemeColors();
  const nombre = form.tipo === "INGRESO" ? "ingreso" : "retiro";
  const ev = form.evaluacion;
  const otrosMedios = metodos.options.filter((m) => !m.esEfectivo);
  const opciones = opcionesCategoria(
    (categorias.data ?? []).map((cat) => cat.nombre),
  );

  return (
    <>
      <Heading>Registrar ingreso o retiro</Heading>
      <Chips options={TIPOS} value={form.tipo} onChange={form.setTipo} />
      <Line tone="secondary">{AYUDA[form.tipo]}</Line>
      <Field
        label="Monto del movimiento"
        kind="money"
        value={form.amount}
        onChange={form.setAmount}
      />
      <ChoiceField
        label="Categoría"
        value={form.categoria}
        onChange={form.setCategoria}
        options={opciones}
      />
      {categorias.isLoading ? (
        <Line tone="secondary">Cargando categorías…</Line>
      ) : null}
      <Field
        label={ev.esOtro ? "¿Cuál fue?" : "Detalle (opcional)"}
        value={form.motivo}
        onChange={form.setMotivo}
        multiline
      />
      {otrosMedios.length > 0 ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ color: c.text }}>No fue en efectivo</Text>
          <Switch
            accessibilityLabel="No fue en efectivo"
            value={form.otroMedio}
            onValueChange={form.setOtroMedio}
          />
        </View>
      ) : null}
      {form.otroMedio ? (
        <>
          <ChoiceField
            label="Medio"
            value={form.metodoId}
            onChange={form.setMetodoId}
            options={otrosMedios}
          />
          <Line tone="secondary">
            No cambia el efectivo del cajón; queda registrado en ese medio.
          </Line>
        </>
      ) : null}
      {ev.error ? <Line tone="error">{ev.error}</Line> : null}
      {form.serverError ? <Line tone="error">{form.serverError}</Line> : null}
      <ActionButton
        label={`Registrar ${nombre}`}
        variant="primary"
        busy={busy}
        disabled={!ev.payload}
        confirm={{
          title: `Registrar ${nombre}`,
          message: `¿Registrar un ${nombre} de ${formatCurrency(ev.monto)}${form.categoria ? ` (${form.categoria})` : ""}?`,
          confirmText: "Registrar",
        }}
        onPress={() => void run(form.submit)}
      />
    </>
  );
}
