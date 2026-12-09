import { useAuthStore } from "@/admin/auth/store/auth-store";
import {
  Divider,
  HeroCard,
  HeroLine,
  InfoRow,
  SectionCard,
} from "@/components/ui/design";
import {
  ActionButton,
  Field,
  Line,
  QueryState,
  Screen,
} from "@/components/ui/kit";
import { formatCurrency } from "@/core/format";
import { canAccess } from "@/core/permissions";
import { useActionRunner } from "@/core/query/use-action-runner";
import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";

import {
  ESTADO_CAJA_LABEL,
  formatFechaHora,
  revisarCaja,
  type CajaSesionConResumen,
} from "./adapters";
import { etiquetaDiferencia } from "./cierre";
import { AjustarCierreForm } from "./components/ajustar-cierre-form";
import { ConfirmarCierre } from "./components/confirmar-cierre";
import { Aviso, AvisoTexto } from "./components/aviso";
import { CAJA_PRINCIPAL_LABEL } from "./components/caja-principal-badge";
import { DiferenciaBox, tonoDiferencia } from "./components/diferencia-box";
import { MovimientosCaja } from "./components/movimientos-caja";
import { ResumenCaja } from "./components/resumen-caja";
import { TicketActions } from "./components/ticket-actions";
import { CAJA_INVALIDATE, useCajaResumenQuery } from "./hooks";

/** Detalle de una sesión: arqueo (en vivo o snapshot del cierre), revisión y comprobante. */
export function CajaDetailScreen() {
  const { id, cerrada } = useLocalSearchParams<{
    id: string;
    cerrada?: string;
  }>();
  const q = useCajaResumenQuery(id);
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
  return <CajaDetail data={q.data} recienCerrada={cerrada === "1"} />;
}

function CajaDetail({
  data: { sesion: s, resumen },
  recienCerrada,
}: {
  data: CajaSesionConResumen;
  recienCerrada: boolean;
}) {
  const router = useRouter();
  const user = useAuthStore((st) => st.user);
  const can = (p: string) => canAccess(user, "caja", p);
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);
  const [observaciones, setObservaciones] = useState("");
  const [ajustando, setAjustando] = useState(false);
  const propia = s.usuarioId === user?.id;
  const abierta = s.estado === "ABIERTA";
  const forzado = !!s.cerradaPor && s.cerradaPor !== s.usuarioId;
  // Cerrar la caja de otro cajero exige además `caja:ver` (cierre forzado).
  // La caja general no se cierra: guarda el efectivo del negocio.
  const puedeCerrar =
    abierta &&
    !s.esPrincipal &&
    can("caja:cerrar") &&
    (propia || can("caja:ver"));

  const esperado = s.efectivoEsperado ?? resumen.efectivo.esperado;

  return (
    <Screen>
      {recienCerrada && !abierta ? (
        <Aviso
          tone={s.diferencia != null ? tonoDiferencia(s.diferencia) : "success"}
          icon="check-circle"
          title="Caja cerrada correctamente"
        >
          {s.diferencia != null ? (
            <Line bold>{etiquetaDiferencia(s.diferencia)}</Line>
          ) : null}
          <AvisoTexto>
            Comparte o imprime el comprobante para entregar el turno.
          </AvisoTexto>
        </Aviso>
      ) : null}

      <HeroCard
        eyebrow={s.usuarioNombre ?? "Cajero"}
        badge={[
          ESTADO_CAJA_LABEL[s.estado] ?? s.estado,
          ...(s.esPrincipal ? [CAJA_PRINCIPAL_LABEL] : []),
        ]}
        title={abierta ? "Efectivo esperado (en vivo)" : "Efectivo contado"}
        amount={formatCurrency(
          abierta ? resumen.efectivo.esperado : (s.efectivoContado ?? 0),
        )}
      >
        <HeroLine icon="schedule">{`Apertura: ${formatFechaHora(s.abiertaAt)}`}</HeroLine>
        {s.cerradaAt ? (
          <HeroLine icon="lock">{`Cierre: ${formatFechaHora(s.cerradaAt)}`}</HeroLine>
        ) : null}
        {forzado ? (
          <HeroLine icon="gpp-maybe">{`Cierre forzado por ${s.cerradaPorNombre ?? "otro usuario"}`}</HeroLine>
        ) : null}
        {s.sucursalNombre ? (
          <HeroLine icon="business">{`Sucursal: ${s.sucursalNombre}`}</HeroLine>
        ) : null}
        {s.almacenNombre ? (
          <HeroLine icon="store">{`Almacén: ${s.almacenNombre}`}</HeroLine>
        ) : null}
        <HeroLine icon="savings">{`Base inicial: ${formatCurrency(s.baseInicial)}`}</HeroLine>
        {s.observacionesApertura ? (
          <HeroLine icon="notes">{`Observaciones de apertura: ${s.observacionesApertura}`}</HeroLine>
        ) : null}
      </HeroCard>

      {!abierta ? (
        <>
          <SectionCard title="Arqueo de cierre" icon="fact-check">
            <InfoRow
              label="Efectivo esperado"
              value={formatCurrency(esperado)}
            />
            <InfoRow
              label="Efectivo contado"
              value={formatCurrency(s.efectivoContado ?? 0)}
            />
            {s.diferencia != null ? (
              <DiferenciaBox diferencia={s.diferencia} />
            ) : null}
            {s.observacionesCierre ? (
              <Line tone="secondary">{`Observaciones: ${s.observacionesCierre}`}</Line>
            ) : null}
          </SectionCard>
          {s.ajustadaAt ? (
            <Aviso tone="warning" icon="edit" title="Cierre ajustado">
              <AvisoTexto>
                {`Cierre ajustado por ${s.ajustadaPorNombre ?? "el sistema"} el ${formatFechaHora(s.ajustadaAt)} · Contado original: ${formatCurrency(s.efectivoContadoOriginal ?? 0)}${s.motivoAjuste ? ` · Motivo: ${s.motivoAjuste}` : ""}`}
              </AvisoTexto>
            </Aviso>
          ) : null}
          {s.denominaciones?.length ? (
            <SectionCard title="Denominaciones contadas" icon="toll">
              {s.denominaciones.map((d) => (
                <InfoRow
                  key={d.valor}
                  label={`${formatCurrency(d.valor)} × ${d.cantidad}`}
                  value={formatCurrency(d.valor * d.cantidad)}
                />
              ))}
            </SectionCard>
          ) : null}
        </>
      ) : (
        <Aviso tone="info" icon="sync" title="Arqueo en vivo">
          <AvisoTexto>Caja abierta: el arqueo se calcula en vivo.</AvisoTexto>
        </Aviso>
      )}

      {s.estado === "REVISADA" ? (
        <Aviso
          tone="success"
          icon="verified"
          title={`Revisada por ${s.revisadaPorNombre ?? "—"} · ${formatFechaHora(s.revisadaAt)}`}
        >
          {s.observacionesRevision ? (
            <AvisoTexto>{s.observacionesRevision}</AvisoTexto>
          ) : null}
        </Aviso>
      ) : null}

      <ResumenCaja resumen={resumen} />
      <MovimientosCaja
        movimientos={resumen.movimientos}
        egresos={resumen.egresos}
      />

      {!abierta ? (
        <SectionCard title="Comprobante" icon="receipt-long">
          <TicketActions sesion={s} resumen={resumen} />
        </SectionCard>
      ) : null}

      {!abierta && s.estado !== "POR_CONFIRMAR" && can("caja:aprobar") ? (
        <SectionCard title="Ajuste del cierre" icon="tune">
          {ajustando ? (
            <AjustarCierreForm
              sesion={s}
              esperado={esperado}
              onDone={() => setAjustando(false)}
            />
          ) : (
            <ActionButton
              label="Ajustar cierre"
              onPress={() => setAjustando(true)}
            />
          )}
        </SectionCard>
      ) : null}

      {s.estado === "POR_CONFIRMAR" && can("caja:aprobar") ? (
        <ConfirmarCierre sesion={s} onListo={() => router.back()} />
      ) : null}

      {s.estado === "CERRADA" && can("caja:aprobar") ? (
        <SectionCard title="Revisión" icon="verified">
          <Field
            label="Observaciones de la revisión (opcional)"
            value={observaciones}
            onChange={setObservaciones}
            multiline
          />
          <Divider />
          <ActionButton
            label="Marcar como revisada"
            variant="primary"
            busy={busy}
            disabled={observaciones.trim().length > 1000}
            confirm={{
              title: "Marcar como revisada",
              message:
                "Confirmas que revisaste este cierre de caja. ¿Continuar?",
              confirmText: "Marcar revisada",
            }}
            onPress={() => void run(() => revisarCaja(s.id, observaciones))}
          />
        </SectionCard>
      ) : null}

      {puedeCerrar ? (
        <ActionButton
          label={propia ? "Cerrar caja" : "Forzar cierre de esta caja"}
          variant={propia ? "primary" : "danger"}
          onPress={() => router.push(`/(app)/caja/cerrar?id=${s.id}` as Href)}
        />
      ) : null}
    </Screen>
  );
}
