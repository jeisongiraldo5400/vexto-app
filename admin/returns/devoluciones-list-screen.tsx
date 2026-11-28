import { useAuthStore } from "@/admin/auth/store/auth-store";
import { HeaderAction } from "@/components/ui/header-action";
import { EmptyState } from "@/components/ui/design";
import {
  ActionButton,
  Chips,
  Pager,
  QueryState,
  Screen,
  Title,
} from "@/components/ui/kit";
import { canAccess } from "@/core/permissions";
import { type Href, useRouter } from "expo-router";
import { useState } from "react";

import {
  DEVOLUCIONES_PAGE_SIZE,
  TIPO_DEVOLUCION_FILTROS,
} from "./adapters";
import { DevolucionRow } from "./components/devolucion-row";
import { useDevolucionesQuery } from "./hooks";

export function DevolucionesListScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [tipo, setTipo] = useState("");
  const [page, setPage] = useState(1);
  const q = useDevolucionesQuery(tipo, page);
  const items = q.data?.devoluciones ?? [];

  return (
    <Screen>
      <Title subtitle="Devoluciones de clientes y a proveedores.">
        Devoluciones
      </Title>
      {canAccess(user, "ventas", "devoluciones:crear") && (
        <HeaderAction
          label="Nueva devolución"
          icon="add"
          onPress={() => router.push("/(app)/devoluciones/nueva" as Href)}
        />
      )}
      <Chips
        options={TIPO_DEVOLUCION_FILTROS}
        value={tipo}
        onChange={(v) => {
          setTipo(v);
          setPage(1);
        }}
      />
      <QueryState
        isLoading={q.isLoading}
        error={q.error}
        onRetry={() => void q.refetch()}
      />
      {!q.isLoading && !q.error && items.length === 0 ? (
        <EmptyState icon="assignment-return" title="No hay devoluciones." />
      ) : null}
      {items.map((d) => (
        <DevolucionRow
          key={d.id}
          devolucion={d}
          onPress={() => router.push(`/(app)/devoluciones/${d.id}` as Href)}
        />
      ))}
      {(q.data?.total ?? 0) > DEVOLUCIONES_PAGE_SIZE && (
        <Pager
          page={page}
          pageSize={DEVOLUCIONES_PAGE_SIZE}
          total={q.data?.total ?? 0}
          onChange={setPage}
        />
      )}
    </Screen>
  );
}
