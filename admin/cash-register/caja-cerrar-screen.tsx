import { useAuthStore } from "@/admin/auth/store/auth-store";
import {
  ActionButton,
  Card,
  Field,
  Heading,
  Line,
  QueryState,
  Screen,
  Title,
} from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";
import { type Href, useLocalSearchParams, useRouter } from "expo-router";

import {
  formatFechaHora,
  type CajaResumen,
  type CajaSesion,
} from "./adapters";
import { etiquetaDiferencia, lineasEsperado, otrosMediosEsperados } from "./cierre";
import {
  CAJA_INVALIDATE,
  useCajaResumenQuery,
  useCerrarCajaForm,
} from "./hooks";

const TONO = { cuadrada: "success", sobrante: "warning", faltante: "error" } as const;

/** Cierre con arqueo de la caja `id` (la propia o, con `caja:ver`, la de otro cajero). */
export function CajaCerrarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const q = useCajaResumenQuery(id);
  if (!q.data)
    return (
      <Screen>
        <QueryState
          isLoading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
          empty={!id && "No se indicó la caja a cerrar."}
        />
      </Screen>
    );
  if (q.data.sesion.estado !== "ABIERTA")
    return (
      <Screen>
        <Title subtitle="No admite un nuevo arqueo.">Caja ya cerrada</Title>
        <ActionButton
          label="Ver el cierre"
          variant="primary"
          onPress={() => router.replace(`/(app)/caja/${id}` as Href)}
        />
      </Screen>
    );
  return <CerrarCaja sesion={q.data.sesion} resumen={q.data.resumen} />;
}

function CerrarCaja({
  sesion,
  resumen,
}: {
  sesion: CajaSesion;
  resumen: CajaResumen;
}) {
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id);
  const esperado = resumen.efectivo.esperado;
  const form = useCerrarCajaForm(sesion.id, esperado);
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);
  const ev = form.evaluacion;
  const forzado = sesion.usuarioId !== userId;

  const cerrar = async () => {
    let cerrada = false;
    const ok = await run(async () => {
      cerrada = (await form.submit()) !== null;
    });
    if (ok && cerrada)
      router.replace(`/(app)/caja/${sesion.id}?cerrada=1` as Href);
  };

  return (
    <Screen>
      <Title subtitle="El sistema ya sumó el efectivo; cámbialo solo si al contar te sobra o te falta.">
        Cerrar caja
      </Title>
      {forzado ? (
        <Line tone="warning" bold>
          {`Cierre forzado: vas a cerrar la caja de ${sesion.usuarioNombre ?? "otro usuario"}.`}
        </Line>
      ) : null}
      <Card>
        <Line>{`Cajero: ${sesion.usuarioNombre ?? "—"}`}</Line>
        <Line>{`Apertura: ${formatFechaHora(sesion.abiertaAt)}`}</Line>
      </Card>

      <Heading>Efectivo que debe haber en el cajón</Heading>
      <Card>
        {lineasEsperado(resumen).map((l) => (
          <Line key={l.label}>{`${l.signo} ${l.label}: ${formatCurrency(l.valor)}`}</Line>
        ))}
        <Line bold>{`= Efectivo esperado: ${formatCurrency(esperado)}`}</Line>
      </Card>

      {otrosMediosEsperados(resumen).length > 0 ? (
        <>
          <Heading>Otros medios (compáralos con el datáfono o el banco)</Heading>
          <Card>
            {otrosMediosEsperados(resumen).map((m) => (
              <Line key={m.nombre}>
                {`${m.nombre} (${m.cantidad} ${m.cantidad === 1 ? "cobro" : "cobros"}): ${formatCurrency(m.neto)}`}
              </Line>
            ))}
          </Card>
        </>
      ) : null}

      <Heading>Efectivo contado</Heading>
      <Field
        label="Efectivo contado"
        kind="money"
        value={form.contado}
        onChange={form.setContado}
      />
      <Line tone="secondary">
        Total del dinero del cajón. Viene con lo calculado por el sistema: cámbialo si al contar te sobra o te falta.
      </Line>

      {ev.diferencia != null && ev.tipo ? (
        <Card>
          <Line>{`Esperado: ${formatCurrency(esperado)}`}</Line>
          <Line>{`Contado: ${formatCurrency(ev.contado)}`}</Line>
          <Line bold tone={TONO[ev.tipo]}>
            {`Diferencia: ${etiquetaDiferencia(ev.diferencia)}`}
          </Line>
          {resumen.baseInicial > 0 && ev.contado > resumen.baseInicial ? (
            <Line tone="secondary">
              {`Si dejas la base de ${formatCurrency(resumen.baseInicial)} en el cajón, entregas ${formatCurrency(ev.contado - resumen.baseInicial)}.`}
            </Line>
          ) : null}
        </Card>
      ) : null}

      <Field
        label="Observaciones del cierre"
        value={form.observaciones}
        onChange={form.setObservaciones}
        multiline
      />
      {ev.requiereObservaciones ? (
        <Line tone="secondary">
          Hay diferencia: las observaciones son obligatorias.
        </Line>
      ) : null}
      {ev.error ? <Line tone="error">{ev.error}</Line> : null}
      {form.serverError ? <Line tone="error">{form.serverError}</Line> : null}
      <ActionButton
        label="Cerrar caja"
        variant="primary"
        busy={busy}
        disabled={!ev.payload}
        confirm={{
          title: "Cerrar caja",
          message: `Contado ${formatCurrency(Number.isFinite(ev.contado) ? ev.contado : 0)} · ${ev.diferencia != null ? etiquetaDiferencia(ev.diferencia) : ""}. No se podrán registrar más cobros en esta caja. ¿Continuar?`,
          confirmText: "Cerrar caja",
        }}
        onPress={() => void cerrar()}
      />
    </Screen>
  );
}
