import { ChoiceField } from "@/admin/repairs/choice-field";
import { SectionCard } from "@/components/ui/design";
import { ActionButton, Chips, Field, Line } from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";

import type { TipoMovimientoManual } from "../adapters";
import {
  CAJA_INVALIDATE,
  useCajaCategoriasQuery,
  useMetodosCaja,
  useMovimientoCajaForm,
} from "../hooks";
import {
  nombreRegistro,
  notaRegistraComo,
  opcionesCategoria,
  registraComoDe,
} from "../movimiento";
import { Aviso } from "./aviso";
import { SwitchRow } from "./switch-row";

const TIPOS: { value: TipoMovimientoManual; label: string }[] = [
  { value: "INGRESO", label: "Ingreso" },
  { value: "RETIRO", label: "Gasto o retiro" },
];

const AYUDA: Record<TipoMovimientoManual, string> = {
  INGRESO:
    "Cualquier dinero que entra a la caja y no es una venta. Suma al efectivo del cierre.",
  RETIRO:
    "Dinero que sale de la caja: gastos, compras o retiros. Se resta del efectivo del cierre.",
};

/** Entrada o salida manual de dinero de la caja abierta (en efectivo por defecto). */
export function MovimientoForm({ sesionId, title }: { sesionId?: string; title?: string } = {}) {
  const form = useMovimientoCajaForm(sesionId);
  const metodos = useMetodosCaja();
  const categorias = useCajaCategoriasQuery(form.tipo);
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);
  const ev = form.evaluacion;
  const otrosMedios = metodos.options.filter((m) => !m.esEfectivo);
  const opciones = opcionesCategoria(
    (categorias.data ?? []).map((cat) => cat.nombre),
  );
  const registraComo = registraComoDe(
    form.tipo,
    form.categoria,
    categorias.data ?? [],
  );
  const nota = notaRegistraComo(registraComo, form.otroMedio);
  const { nombre, articulo } = nombreRegistro(
    form.tipo,
    registraComo,
    !form.categoria,
  );

  return (
    <SectionCard
      title={title ?? "Registrar ingreso, gasto o retiro"}
      icon="add-circle-outline"
    >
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
      {nota ? (
        <Aviso
          tone="info"
          icon={registraComo === "COMPRA" ? "shopping-cart" : "receipt"}
          title={nota}
        />
      ) : null}
      <Field
        label={ev.esOtro ? "¿Cuál fue?" : "Detalle (opcional)"}
        value={form.motivo}
        onChange={form.setMotivo}
        multiline
      />
      {otrosMedios.length > 0 ? (
        <SwitchRow
          icon="credit-card"
          label="No fue en efectivo"
          value={form.otroMedio}
          onChange={form.setOtroMedio}
        />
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
      {form.registrado ? (
        <Aviso tone="success" icon="check-circle" title={form.registrado} />
      ) : null}
      <ActionButton
        label={`Registrar ${nombre}`}
        variant="primary"
        busy={busy}
        disabled={!ev.payload}
        confirm={{
          title: `Registrar ${nombre}`,
          message: `¿Registrar ${articulo} ${nombre} de ${formatCurrency(ev.monto)}${form.categoria ? ` (${form.categoria})` : ""}?`,
          confirmText: "Registrar",
        }}
        onPress={() => void run(form.submit)}
      />
    </SectionCard>
  );
}
