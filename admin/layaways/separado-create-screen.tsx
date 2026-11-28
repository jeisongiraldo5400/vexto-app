import { MetodoCobroFields } from "@/admin/cash-register/components/cobro-fields";
import { useMetodosCaja } from "@/admin/cash-register/hooks";
import { ClientePicker } from "@/admin/customers/components/cliente-picker";
import { ChoiceField } from "@/admin/repairs/choice-field";
import { useAlmacenesQuery } from "@/admin/sales/hooks/use-almacenes-query";
import { Divider, InfoRow, SectionCard } from "@/components/ui/design";
import { ActionButton, Field, Line, Screen, Title } from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";
import { getAlmacenPredeterminado } from "@/core/utils/almacen";
import { type Href, useRouter } from "expo-router";
import { useEffect } from "react";

import { ProductoPicker } from "./components/producto-picker";
import { SeparadoLineas } from "./components/separado-lineas";
import { SEPARADOS_INVALIDATE } from "./hooks";
import { useSeparadoForm } from "./use-separado-form";

export function SeparadoCreateScreen() {
  const router = useRouter();
  const metodos = useMetodosCaja();
  const form = useSeparadoForm(metodos.options);
  const almacenes = useAlmacenesQuery();
  const { busy, run } = useActionRunner(SEPARADOS_INVALIDATE);
  const { almacenId, setAlmacenId } = form;

  useEffect(() => {
    if (almacenId) return;
    const def = getAlmacenPredeterminado(almacenes.data);
    if (def) setAlmacenId(def.id);
  }, [almacenes.data, almacenId, setAlmacenId]);

  const anticipo = Number.isFinite(form.anticipoNum) ? form.anticipoNum : 0;

  const save = async () => {
    let createdId: string | undefined;
    const ok = await run(async () => {
      createdId = (await form.submit()).id;
    });
    if (ok && createdId)
      router.replace(`/(app)/separados/${createdId}` as Href);
  };

  return (
    <Screen>
      <Title subtitle="Aparta productos con un anticipo.">Nuevo separado</Title>
      <SectionCard title="Cliente" icon="person-outline">
        <ClientePicker value={form.cliente} onChange={form.setCliente} />
      </SectionCard>
      <SectionCard title="Almacén" icon="store">
        <ChoiceField
          label="Almacén"
          value={form.almacenId}
          onChange={form.setAlmacenId}
          options={(almacenes.data ?? []).filter((a) => a.activo !== false)}
        />
      </SectionCard>
      <SectionCard title="Productos" icon="shopping-bag">
        <ProductoPicker onPick={form.addProducto} />
        <SeparadoLineas form={form} />
      </SectionCard>
      <SectionCard title="Condiciones" icon="event-note">
        <Field
          label="Anticipo"
          kind="money"
          value={form.anticipo}
          onChange={form.setAnticipo}
        />
        {form.cobraAnticipo ? (
          <MetodoCobroFields
            metodos={metodos.options}
            metodoId={form.method}
            onMetodo={form.setMethod}
            recibido={form.received}
            onRecibido={form.setReceived}
            cobro={form.cobro}
          />
        ) : null}
        <Field
          label="Fecha límite de retiro (AAAA-MM-DD)"
          value={form.fecha}
          onChange={form.setFecha}
        />
      </SectionCard>
      <SectionCard title="Resumen" icon="receipt-long">
        <InfoRow
          label="Anticipo"
          value={formatCurrency(anticipo)}
          tone="success"
        />
        <InfoRow
          label="Saldo"
          value={formatCurrency(Math.max(0, form.total - anticipo))}
          tone="warning"
        />
        <Divider />
        <InfoRow label="Total" value={formatCurrency(form.total)} big />
      </SectionCard>
      {form.error ? <Line tone="error">{form.error}</Line> : null}
      <ActionButton
        label="Crear separado"
        variant="primary"
        busy={busy}
        disabled={!!form.error}
        confirm={{
          title: "Crear separado",
          message: `Total ${formatCurrency(form.total)} con anticipo de ${formatCurrency(anticipo)}. ¿Continuar?`,
        }}
        onPress={() => void save()}
      />
    </Screen>
  );
}
