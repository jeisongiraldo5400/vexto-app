import { useAuthStore } from "@/admin/auth/store/auth-store";
import { EmptyState } from "@/components/ui/design";
import { Chips, Line, QueryState, Screen, useThemeColors } from "@/components/ui/kit";
import { canOpenPath } from "@/core/permissions";
import { useMemo, useState } from "react";
import { RefreshControl } from "react-native";

import {
  hayMovimientos,
  PERIODO_OPCIONES,
  rangoPeriodo,
  type BalanceGeneral,
  type PeriodoBalance,
} from "./adapters";
import { BalanceHero } from "./components/balance-hero";
import { BalanceSection } from "./components/balance-section";
import { CarteraSection } from "./components/cartera-section";
import { DineroSection } from "./components/dinero-section";
import { EstadisticasSection } from "./components/estadisticas-section";
import { FlujoSection } from "./components/flujo-section";
import { InventarioSection } from "./components/inventario-section";
import { KpiGrid } from "./components/kpi-grid";
import { ResultadosSection } from "./components/resultados-section";
import { useBalanceGeneralQuery } from "./hooks";

export function BalanceScreen() {
  const c = useThemeColors();
  const user = useAuthStore((s) => s.user);
  // Solo administradores con reportes:ver (misma regla que la ruta y el backend).
  const permitido = canOpenPath(user, "/balance");
  const [periodo, setPeriodo] = useState<PeriodoBalance>("mes");
  const rango = useMemo(() => rangoPeriodo(periodo), [periodo]);
  const q = useBalanceGeneralQuery(rango, permitido);

  if (!permitido)
    return (
      <Screen>
        <Line tone="secondary">Solo un administrador puede ver el balance general.</Line>
      </Screen>
    );

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={q.isRefetching}
          onRefresh={() => void q.refetch()}
          tintColor={c.tint}
        />
      }
    >
      <Chips options={PERIODO_OPCIONES} value={periodo} onChange={setPeriodo} />
      {q.data ? (
        <BalanceContent balance={q.data} />
      ) : (
        <QueryState isLoading={q.isLoading} error={q.error} onRetry={() => void q.refetch()} />
      )}
    </Screen>
  );
}

function BalanceContent({ balance }: { balance: BalanceGeneral }) {
  const movimientos = hayMovimientos(balance);
  return (
    <>
      <BalanceHero balance={balance} />
      <KpiGrid balance={balance} />
      {movimientos ? null : (
        <EmptyState
          icon="insights"
          title="Sin movimientos en este periodo"
          subtitle="No hay ventas, gastos ni pagos en las fechas elegidas. Cartera e inventario sí se muestran al día de hoy."
        />
      )}
      <DineroSection balance={balance} />
      <ResultadosSection balance={balance} />
      <FlujoSection balance={balance} />
      <CarteraSection balance={balance} />
      <InventarioSection balance={balance} />
      <BalanceSection balance={balance} />
      {movimientos ? <EstadisticasSection balance={balance} /> : null}
    </>
  );
}
