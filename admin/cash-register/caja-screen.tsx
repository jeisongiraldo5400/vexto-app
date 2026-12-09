import { useAuthStore } from "@/admin/auth/store/auth-store";
import { BalanceResumenCard } from "@/admin/balance/components/balance-resumen-card";
import { HeroCard, HeroLine } from "@/components/ui/design";
import { ActionButton, QueryState, Screen, Title } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { formatCurrency } from "@/core/format";
import { canAccess } from "@/core/permissions";
import { useActionRunner } from "@/core/query/use-action-runner";
import { type Href, useRouter } from "expo-router";
import { View } from "react-native";

import {
  anularEgresoCaja,
  anularMovimientoCaja,
  formatFechaHora,
  type CajaEgreso,
} from "./adapters";
import { AbrirCajaForm } from "./components/abrir-caja-form";
import { AlertasCaja } from "./components/alertas-caja";
import { Aviso, AvisoTexto } from "./components/aviso";
import { CAJA_PRINCIPAL_LABEL } from "./components/caja-principal-badge";
import { MovimientoForm } from "./components/movimiento-form";
import { MovimientosCaja } from "./components/movimientos-caja";
import { ResumenCaja } from "./components/resumen-caja";
import { CorteXAction } from "./components/ticket-actions";
import {
  CAJA_INVALIDATE,
  puedeEntregarEfectivo,
  useCajaActualQuery,
  useCierresPorConfirmarQuery,
} from "./hooks";
import { esAdministrador } from "@/admin/sales-history/adapters";
import { mensajeErrorAnularEgreso } from "./movimiento";

/** Anula un gasto o compra de la caja con un mensaje claro si el backend lo rechaza. */
async function anularEgreso(e: CajaEgreso) {
  try {
    await anularEgresoCaja(e.tipo, e.id);
  } catch (err) {
    const mensaje = mensajeErrorAnularEgreso(err, e.tipo);
    throw mensaje ? new Error(mensaje) : err;
  }
}

/** Caja del usuario: apertura si no tiene sesión; arqueo en vivo y movimientos si la tiene. */
export function CajaScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const can = (p: string) => canAccess(user, "caja", p);
  const q = useCajaActualQuery();
  const { busy, run } = useActionRunner(CAJA_INVALIDATE);
  const admin = esAdministrador(user);
  const pendientes = useCierresPorConfirmarQuery().data?.sesiones.length ?? 0;
  const historial = (
    <>
      {admin ? (
        <View style={{ flexDirection: "row", gap: Spacing.sm }}>
          <View style={{ flex: 1 }}>
            <ActionButton
              label="Caja general"
              icon="account-balance"
              onPress={() => router.push("/(app)/caja/general" as Href)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <ActionButton
              label={pendientes ? `Por confirmar (${pendientes})` : "Por confirmar"}
              icon="fact-check"
              variant={pendientes ? "primary" : "outline"}
              onPress={() => router.push("/(app)/caja/por-confirmar" as Href)}
            />
          </View>
        </View>
      ) : null}
      <ActionButton
        label="Historial de cajas"
        onPress={() => router.push("/(app)/caja/historial" as Href)}
      />
    </>
  );

  if (!q.data)
    return (
      <Screen>
        <Title subtitle="Apertura, arqueo y cierre de tu turno.">Caja</Title>
        <AlertasCaja />
        <BalanceResumenCard />
        <QueryState
          isLoading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
        />
        {historial}
      </Screen>
    );

  const { sesion, resumen, cierrePendiente } = q.data;
  if (cierrePendiente)
    return (
      <Screen>
        <Title subtitle="Tu cierre está esperando al administrador.">Caja</Title>
        <Aviso tone="info" icon="hourglass-top" title="Cierre por confirmar">
          <AvisoTexto>
            {`Contaste ${formatCurrency(cierrePendiente.sesion.efectivoContado ?? 0)}. Cuando el administrador lo confirme podrás abrir una caja nueva; si lo rechaza, tu caja vuelve a abrirse.`}
          </AvisoTexto>
        </Aviso>
        {historial}
      </Screen>
    );
  if (!sesion || !resumen)
    return (
      <Screen>
        <Title subtitle="No tienes una caja abierta.">Caja</Title>
        <AlertasCaja />
        <BalanceResumenCard />
        {can("caja:abrir") ? (
          <AbrirCajaForm />
        ) : (
          <Aviso tone="warning" icon="lock" title="Sin permiso de apertura">
            <AvisoTexto>
              Tu usuario no tiene permiso para abrir caja. Pide a un
              administrador que te lo asigne.
            </AvisoTexto>
          </Aviso>
        )}
        {historial}
      </Screen>
    );

  return (
    <Screen>
      <Title subtitle="Arqueo en vivo de tu turno.">Caja</Title>
      {sesion.motivoRechazo ? (
        <Aviso
          tone="warning"
          icon="report"
          title={`${sesion.rechazadaPorNombre ?? "El administrador"} rechazó tu cierre`}
        >
          <AvisoTexto>{`${sesion.motivoRechazo}. Revisa el efectivo y ciérrala de nuevo.`}</AvisoTexto>
        </Aviso>
      ) : null}
      <AlertasCaja />
      <BalanceResumenCard />
      <HeroCard
        eyebrow={`Caja abierta · ${sesion.usuarioNombre ?? "Tu caja"}`}
        badge={sesion.esPrincipal ? ["Abierta", CAJA_PRINCIPAL_LABEL] : "Abierta"}
        title="Efectivo esperado en el cajón"
        amount={formatCurrency(resumen.efectivo.esperado)}
      >
        <HeroLine icon="schedule">{`Apertura: ${formatFechaHora(sesion.abiertaAt)}`}</HeroLine>
        {sesion.almacenNombre ? (
          <HeroLine icon="store">{`Almacén: ${sesion.almacenNombre}`}</HeroLine>
        ) : null}
        {sesion.sucursalNombre ? (
          <HeroLine icon="business">{`Sucursal: ${sesion.sucursalNombre}`}</HeroLine>
        ) : null}
        {sesion.observacionesApertura ? (
          <HeroLine icon="notes">{`Observaciones: ${sesion.observacionesApertura}`}</HeroLine>
        ) : null}
      </HeroCard>
      <View style={{ flexDirection: "row", gap: Spacing.sm }}>
        <View style={{ flex: 1 }}>
          <ActionButton
            label="Actualizar arqueo"
            busy={q.isFetching}
            onPress={() => void q.refetch()}
          />
        </View>
        <View style={{ flex: 1 }}>
          <CorteXAction sesion={sesion} resumen={resumen} />
        </View>
      </View>
      <ResumenCaja resumen={resumen} />
      <MovimientosCaja
        movimientos={resumen.movimientos}
        egresos={resumen.egresos}
        usuarioId={user?.id}
        busy={busy}
        onAnular={
          can("caja:movimientos")
            ? (m) => void run(() => anularMovimientoCaja(m.id))
            : undefined
        }
        // La caja actual siempre es la abierta del usuario.
        onAnularEgreso={
          can("caja:movimientos")
            ? (e) => void run(() => anularEgreso(e))
            : undefined
        }
      />
      {can("caja:movimientos") ? <MovimientoForm /> : null}
      {puedeEntregarEfectivo(user) ? (
        <ActionButton
          label="Entregar efectivo"
          icon="swap-horiz"
          onPress={() => router.push("/(app)/caja/entregar" as Href)}
        />
      ) : null}
      {can("caja:cerrar") ? (
        <ActionButton
          label="Cerrar caja"
          variant="primary"
          onPress={() =>
            router.push(`/(app)/caja/cerrar?id=${sesion.id}` as Href)
          }
        />
      ) : null}
      {historial}
    </Screen>
  );
}
