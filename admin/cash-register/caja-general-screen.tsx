import { HeroCard, HeroLine, InfoRow, ListCard, SectionCard } from "@/components/ui/design";
import { ActionButton, Line, QueryState, Screen, Title } from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";
import { type Href, useRouter } from "expo-router";

import { abrirCaja, formatFechaHora } from "./adapters";
import { Aviso, AvisoTexto } from "./components/aviso";
import { MovimientoForm } from "./components/movimiento-form";
import { MovimientosCaja } from "./components/movimientos-caja";
import { CAJA_INVALIDATE, useCajaGeneralQuery, useCierresPorConfirmarQuery } from "./hooks";

/**
 * Caja general (solo administrador): donde reposa el efectivo del negocio, como un pequeño
 * banco. Recibe lo que entregan las cajas al cerrar y nunca se cierra. Desde aquí el
 * administrador ingresa, retira o pasa dinero a otra caja.
 */
export function CajaGeneralScreen() {
  const router = useRouter();
  const q = useCajaGeneralQuery();
  const pendientes = useCierresPorConfirmarQuery().data?.sesiones.length ?? 0;
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);

  if (!q.data)
    return (
      <Screen>
        <Title>Caja general</Title>
        <QueryState isLoading={q.isLoading} error={q.error} onRetry={() => void q.refetch()} />
      </Screen>
    );

  const { principal, cajas, efectivoTotal, saldoAnterior } = q.data;
  const otras = cajas.filter((c) => !c.esPrincipal);
  const efectivoOtras = otras.reduce((t, c) => t + c.efectivoEsperado, 0);

  return (
    <Screen>
      <Title subtitle="Donde reposa el efectivo del negocio. Nunca se cierra.">
        Caja general
      </Title>

      {pendientes > 0 ? (
        <ActionButton
          label={`Cierres por confirmar (${pendientes})`}
          icon="fact-check"
          variant="primary"
          onPress={() => router.push("/(app)/caja/por-confirmar" as Href)}
        />
      ) : null}

      {principal ? (
        <HeroCard
          eyebrow={`A cargo de ${principal.sesion.usuarioNombre ?? "administrador"}`}
          title="Efectivo en la caja general"
          amount={formatCurrency(principal.resumen.efectivo.esperado)}
        >
          <HeroLine icon="store">{`En cajas de empleados: ${formatCurrency(efectivoOtras)}`}</HeroLine>
          <HeroLine icon="account-balance">{`Efectivo total: ${formatCurrency(efectivoTotal)}`}</HeroLine>
        </HeroCard>
      ) : (
        <Aviso tone="info" icon="account-balance" title="La caja general está cerrada">
          <AvisoTexto>
            {`En su último cierre quedaron ${formatCurrency(saldoAnterior)}; al abrirla retoma ese saldo.`}
          </AvisoTexto>
          <ActionButton
            label="Abrir caja general"
            variant="primary"
            busy={busy}
            onPress={() => void run(() => abrirCaja({ esPrincipal: true }))}
          />
        </Aviso>
      )}

      {principal ? (
        <ActionButton
          label="Pasar a otra caja"
          icon="swap-horiz"
          onPress={() => router.push("/(app)/caja/entregar?origen=general" as Href)}
        />
      ) : null}

      <SectionCard title="Cajas abiertas" icon="point-of-sale">
        {cajas.length === 0 ? <Line tone="secondary">No hay cajas abiertas.</Line> : null}
        {cajas.map((c) => (
          <ListCard
            key={c.id}
            icon={c.esPrincipal ? "account-balance" : "person-outline"}
            title={c.esPrincipal ? `Caja general · ${c.usuarioNombre}` : c.usuarioNombre}
            subtitle={`Abierta ${formatFechaHora(c.abiertaAt)} · cobrado ${formatCurrency(c.totalCobrado)}`}
            amount={formatCurrency(c.efectivoEsperado)}
            onPress={() => router.push(`/(app)/caja/${c.id}` as Href)}
          />
        ))}
        {cajas.length > 0 ? (
          <InfoRow label="Efectivo total" value={formatCurrency(efectivoTotal)} bold />
        ) : null}
      </SectionCard>

      {principal ? (
        <>
          <MovimientoForm
            sesionId={principal.sesion.id}
            title="Ingresar o retirar dinero de la caja general"
          />
          <MovimientosCaja
            movimientos={principal.resumen.movimientos}
            egresos={principal.resumen.egresos}
            busy={busy}
          />
        </>
      ) : null}
    </Screen>
  );
}
