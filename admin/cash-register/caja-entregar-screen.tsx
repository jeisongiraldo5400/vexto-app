import { HeroCard, HeroLine, SectionCard } from "@/components/ui/design";
import {
  ActionButton,
  Line,
  QueryState,
  Screen,
  Title,
} from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { useActionRunner } from "@/core/query/use-action-runner";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Alert } from "react-native";

import { type CajaResumen, type CajaSesion } from "./adapters";
import { Aviso, AvisoTexto } from "./components/aviso";
import { CAJA_PRINCIPAL_LABEL } from "./components/caja-principal-badge";
import { DestinosEntrega } from "./components/destinos-entrega";
import { EntregaFields } from "./components/entrega-fields";
import { destinosEntrega, nombreCaja } from "./entrega";
import {
  CAJA_INVALIDATE,
  useCajaActualQuery,
  useCajaGeneralQuery,
  useCajasAbiertasQuery,
  useEntregaForm,
} from "./hooks";

/**
 * Entrega de efectivo de la caja abierta del usuario a otra caja abierta. Con
 * `?origen=general`, el administrador pasa dinero desde la caja general.
 */
export function CajaEntregarScreen() {
  const { origen } = useLocalSearchParams<{ origen?: string }>();
  if (origen === "general") return <EntregarDesdeGeneral />;
  return <EntregarDesdeMiCaja />;
}

function EntregarDesdeGeneral() {
  const q = useCajaGeneralQuery();
  if (!q.data?.principal)
    return (
      <Screen>
        <Title>Pasar a otra caja</Title>
        <QueryState
          isLoading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
        />
        {q.data ? (
          <Aviso tone="info" icon="lock" title="La caja general no está abierta" />
        ) : null}
      </Screen>
    );
  return (
    <EntregarEfectivo sesion={q.data.principal.sesion} resumen={q.data.principal.resumen} />
  );
}

function EntregarDesdeMiCaja() {
  const q = useCajaActualQuery();
  if (!q.data)
    return (
      <Screen>
        <QueryState
          isLoading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
        />
      </Screen>
    );
  const { sesion, resumen } = q.data;
  if (!sesion || !resumen)
    return (
      <Screen>
        <Title>Entregar efectivo</Title>
        <Aviso tone="info" icon="lock" title="No tienes una caja abierta">
          <AvisoTexto>Abre tu caja para poder entregar efectivo.</AvisoTexto>
        </Aviso>
      </Screen>
    );
  return <EntregarEfectivo sesion={sesion} resumen={resumen} />;
}

function EntregarEfectivo({
  sesion,
  resumen,
}: {
  sesion: CajaSesion;
  resumen: CajaResumen;
}) {
  const router = useRouter();
  const esperado = resumen.efectivo.esperado;
  const abiertas = useCajasAbiertasQuery();
  const destinos = destinosEntrega(abiertas.data ?? [], sesion.id);
  const form = useEntregaForm(sesion.id, esperado, destinos);
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);
  const ev = form.evaluacion;
  const destino = nombreCaja(form.destino);
  const hayDestinos = abiertas.isSuccess && destinos.length > 0;

  const entregar = async () => {
    let hecha = false;
    const ok = await run(async () => {
      hecha = (await form.submit()) !== null;
    });
    if (!ok || !hecha) return;
    router.back();
    Alert.alert(
      "Efectivo entregado",
      `Entregaste ${formatCurrency(ev.monto)} a la caja de ${destino}.`,
    );
  };

  return (
    <Screen>
      <Title subtitle="El efectivo sale de tu caja y entra a la caja que elijas.">
        Entregar efectivo
      </Title>
      <HeroCard
        eyebrow={
          sesion.esPrincipal
            ? "Caja general"
            : `Tu caja · ${sesion.usuarioNombre ?? "Caja abierta"}`
        }
        badge={sesion.esPrincipal ? CAJA_PRINCIPAL_LABEL : undefined}
        title={sesion.esPrincipal ? "Efectivo en la caja general" : "Efectivo en tu caja"}
        amount={formatCurrency(esperado)}
      >
        <HeroLine icon="info-outline">
          Se registra como retiro en tu caja e ingreso en la que recibe.
        </HeroLine>
      </HeroCard>

      <SectionCard title="Caja que recibe" icon="swap-horiz">
        <DestinosEntrega
          destinos={destinos}
          value={form.destinoId}
          onChange={form.setDestinoId}
          isLoading={abiertas.isLoading}
          error={abiertas.error}
          onRetry={() => void abiertas.refetch()}
        />
      </SectionCard>

      {hayDestinos ? (
        <>
          <SectionCard title="Efectivo a entregar" icon="payments">
            <EntregaFields form={form} />
            {ev.payload ? (
              <Line tone="secondary">
                {`Tu caja quedará con ${formatCurrency(esperado - ev.monto)}.`}
              </Line>
            ) : null}
          </SectionCard>
          <ActionButton
            label="Entregar efectivo"
            variant="primary"
            icon="swap-horiz"
            busy={busy}
            disabled={!ev.payload}
            confirm={{
              title: "Entregar efectivo",
              message: `¿Entregar ${formatCurrency(Number.isFinite(ev.monto) ? ev.monto : 0)} a la caja de ${destino}?`,
              confirmText: "Entregar",
            }}
            onPress={() => void entregar()}
          />
        </>
      ) : abiertas.isSuccess ? (
        <ActionButton
          label="Actualizar cajas abiertas"
          icon="refresh"
          busy={abiertas.isFetching}
          onPress={() => void abiertas.refetch()}
        />
      ) : null}
    </Screen>
  );
}
