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
  ESTADO_SEPARADO_FILTROS,
  SEPARADOS_PAGE_SIZE,
} from "./adapters";
import { SeparadoRow } from "./components/separado-row";
import { useSeparadosQuery } from "./hooks";

export function SeparadosListScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [estado, setEstado] = useState("pendiente");
  const [page, setPage] = useState(1);
  const q = useSeparadosQuery(estado, page);
  const items = q.data?.separados ?? [];

  return (
    <Screen>
      <Title subtitle="Productos apartados con anticipo y abonos.">
        Separados
      </Title>
      {canAccess(user, "ventas", "separados:crear") && (
        <HeaderAction
          label="Nuevo separado"
          icon="add"
          onPress={() => router.push("/(app)/separados/nuevo" as Href)}
        />
      )}
      <Chips
        options={ESTADO_SEPARADO_FILTROS}
        value={estado}
        onChange={(v) => {
          setEstado(v);
          setPage(1);
        }}
      />
      <QueryState
        isLoading={q.isLoading}
        error={q.error}
        onRetry={() => void q.refetch()}
      />
      {!q.isLoading && !q.error && items.length === 0 ? (
        <EmptyState icon="bookmark-border" title="No hay separados." />
      ) : null}
      {items.map((s) => (
        <SeparadoRow
          key={s.id}
          separado={s}
          onPress={() => router.push(`/(app)/separados/${s.id}` as Href)}
        />
      ))}
      {(q.data?.total ?? 0) > SEPARADOS_PAGE_SIZE && (
        <Pager
          page={page}
          pageSize={SEPARADOS_PAGE_SIZE}
          total={q.data?.total ?? 0}
          onChange={setPage}
        />
      )}
    </Screen>
  );
}
