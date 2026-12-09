import { useAuthStore } from "@/admin/auth/store/auth-store";
import { Divider, InfoRow, SectionCard } from "@/components/ui/design";
import {
  ActionButton,
  Field,
  Line,
  QueryState,
  Screen,
  Title,
} from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";
import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";

import { formatFechaHora, type CajaResumen, type CajaSesion } from "./adapters";
import {
  etiquetaDiferencia,
  lineasEsperado,
  otrosMediosEsperados,
} from "./cierre";
import {
  CAJA_INVALIDATE,
  puedeEntregarEfectivo,
  useCajaResumenQuery,
  useCajasAbiertasQuery,
  useCerrarCajaForm,
  useEntregaForm,
} from "./hooks";
import { Aviso, AvisoTexto } from "./components/aviso";
import { DiferenciaBox } from "./components/diferencia-box";
import { SwitchRow } from "./components/switch-row";
import {
  EntregaAntesDeCerrar,
  type EntregaRealizada,
} from "./components/entrega-antes-de-cerrar";
import { destinosEntrega, nombreCaja } from "./entrega";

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
        <Aviso tone="info" icon="lock" title="Esta caja ya tiene su cierre">
          <AvisoTexto>
            Puedes consultar el arqueo y el comprobante en el detalle.
          </AvisoTexto>
        </Aviso>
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
  const user = useAuthStore((s) => s.user);
  const userId = user?.id;
  const esperadoActual = resumen.efectivo.esperado;

  // Entrega opcional a otra caja (p. ej. la principal) antes del cierre.
  const [entregar, setEntregarState] = useState(false);
  const [realizada, setRealizada] = useState<EntregaRealizada | null>(null);
  // Se consultan siempre: dicen si hay caja general a la cual pasar el efectivo.
  const abiertas = useCajasAbiertasQuery(true);
  const general =
    (abiertas.data ?? []).find((c) => c.esPrincipal && c.id !== sesion.id) ?? null;
  // Con caja general, lo contado pasa allá al cerrar (o al confirmarse el cierre).
  const [aGeneralElegido, setAGeneral] = useState<boolean | null>(null);
  const aGeneral = !!general && !realizada && (aGeneralElegido ?? true);
  const destinos = destinosEntrega(abiertas.data ?? [], sesion.id);
  const entregaForm = useEntregaForm(sesion.id, esperadoActual, destinos);
  const pendiente = entregar && !realizada;
  const ent = entregaForm.evaluacion;

  // Tras la entrega el cajón queda con (esperado − entregado): eso es lo que se cuenta.
  const esperado = realizada
    ? realizada.esperado
    : pendiente && ent.payload
      ? esperadoActual - ent.monto
      : esperadoActual;
  const form = useCerrarCajaForm(sesion.id, esperado);
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);
  const ev = form.evaluacion;
  const forzado = sesion.usuarioId !== userId;

  const setEntregar = (v: boolean) => {
    setEntregarState(v);
    form.resetContado();
  };
  const entrega = {
    ...entregaForm,
    setMonto: (v: string) => {
      entregaForm.setMonto(v);
      form.resetContado();
    },
  };

  /** Primero la entrega (si se pidió) y solo si salió bien, el cierre. */
  const cerrar = async () => {
    let cerrada = false;
    let porConfirmar = false;
    const ok = await run(async () => {
      if (pendiente) {
        const res = await entregaForm.submit();
        if (!res) return;
        setRealizada({
          monto: ent.monto,
          destino: nombreCaja(entregaForm.destino),
          esperado: res.resumen.efectivo.esperado,
        });
      }
      const res = await form.submit({
        entregarACajaGeneral: aGeneral && !pendiente,
      });
      cerrada = res !== null;
      porConfirmar = res?.sesion.estado === "POR_CONFIRMAR";
    });
    if (ok && cerrada && porConfirmar) router.replace("/(app)/caja" as Href);
    else if (ok && cerrada)
      router.replace(`/(app)/caja/${sesion.id}?cerrada=1` as Href);
  };

  const contadoTexto = formatCurrency(
    Number.isFinite(ev.contado) ? ev.contado : 0,
  );
  const diferenciaTexto =
    ev.diferencia != null ? etiquetaDiferencia(ev.diferencia) : "";
  const mensajeCierre = pendiente
    ? `Se entregarán ${formatCurrency(ent.monto)} a la caja de ${nombreCaja(entregaForm.destino)} y luego se cerrará tu caja: contado ${contadoTexto} · ${diferenciaTexto}. No se podrán registrar más cobros en esta caja. ¿Continuar?`
    : `Contado ${contadoTexto} · ${diferenciaTexto}. No se podrán registrar más cobros en esta caja. ¿Continuar?`;

  return (
    <Screen>
      <Title subtitle="El sistema ya sumó el efectivo; cámbialo solo si al contar te sobra o te falta.">
        Cerrar caja
      </Title>
      {forzado ? (
        <Aviso
          tone="warning"
          icon="gpp-maybe"
          title={`Cierre forzado: vas a cerrar la caja de ${sesion.usuarioNombre ?? "otro usuario"}.`}
        />
      ) : null}
      <SectionCard title="Turno" icon="person-outline">
        <InfoRow label="Cajero" value={sesion.usuarioNombre ?? "—"} />
        <InfoRow label="Apertura" value={formatFechaHora(sesion.abiertaAt)} />
      </SectionCard>

      <SectionCard title="Efectivo que debe haber en el cajón" icon="payments">
        {lineasEsperado(resumen).map((l) => (
          <InfoRow
            key={l.label}
            label={l.label}
            value={`${l.signo} ${formatCurrency(l.valor)}`}
            tone={
              l.valor > 0 && l.label !== "Base inicial"
                ? l.signo === "+"
                  ? "success"
                  : "error"
                : undefined
            }
          />
        ))}
        <Divider />
        <InfoRow
          label="Efectivo esperado"
          value={formatCurrency(esperadoActual)}
          big
        />
      </SectionCard>

      {general && !realizada ? (
        <SwitchRow
          icon="account-balance"
          label="Pasar el efectivo contado a la caja general"
          hint="Si tu empresa exige confirmar los cierres, pasa cuando el administrador lo confirme."
          value={aGeneral}
          onChange={(v) => {
            setAGeneral(v);
            if (v) setEntregar(false);
          }}
        />
      ) : null}

      {puedeEntregarEfectivo(user) && !aGeneral ? (
        <EntregaAntesDeCerrar
          activo={entregar}
          onActivo={setEntregar}
          realizada={realizada}
          form={entrega}
          destinos={destinos}
          esperado={esperadoActual}
          isLoading={abiertas.isLoading}
          error={abiertas.error}
          onRetry={() => void abiertas.refetch()}
        />
      ) : null}

      {otrosMediosEsperados(resumen).length > 0 ? (
        <SectionCard title="Otros medios" icon="credit-card">
          <Line tone="secondary">Compáralos con el datáfono o el banco.</Line>
          {otrosMediosEsperados(resumen).map((m) => (
            <InfoRow
              key={m.nombre}
              label={`${m.nombre} (${m.cantidad} ${m.cantidad === 1 ? "cobro" : "cobros"})`}
              value={formatCurrency(m.neto)}
            />
          ))}
        </SectionCard>
      ) : null}

      <SectionCard title="Efectivo contado" icon="calculate">
        <Field
          label="Efectivo contado"
          kind="money"
          value={form.contado}
          onChange={form.setContado}
        />
        <Line tone="secondary">
          Total del dinero del cajón. Viene con lo calculado por el sistema:
          cámbialo si al contar te sobra o te falta.
        </Line>
        {ev.diferencia != null && ev.tipo ? (
          <>
            <Divider />
            <InfoRow label="Esperado" value={formatCurrency(esperado)} />
            <InfoRow label="Contado" value={formatCurrency(ev.contado)} />
            <DiferenciaBox diferencia={ev.diferencia} />
            {resumen.baseInicial > 0 && ev.contado > resumen.baseInicial ? (
              <Line tone="secondary">
                {`Si dejas la base de ${formatCurrency(resumen.baseInicial)} en el cajón, entregas ${formatCurrency(ev.contado - resumen.baseInicial)}.`}
              </Line>
            ) : null}
          </>
        ) : null}
      </SectionCard>

      <SectionCard title="Notas del cierre" icon="edit-note">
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
      </SectionCard>
      <ActionButton
        label={pendiente ? "Entregar y cerrar caja" : "Cerrar caja"}
        variant="primary"
        busy={busy}
        disabled={!ev.payload || (pendiente && !ent.payload)}
        confirm={{
          title: pendiente ? "Entregar y cerrar caja" : "Cerrar caja",
          message: mensajeCierre,
          confirmText: pendiente ? "Entregar y cerrar" : "Cerrar caja",
        }}
        onPress={() => void cerrar()}
      />
    </Screen>
  );
}
