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

import { ESTADO_PAGO_FILTROS, PAGOS_PAGE_SIZE } from "./adapters";
import { PagoRow } from "./components/pago-row";
import { usePagosQuery } from "./hooks";

export function PagosListScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [estado, setEstado] = useState("");
  const [page, setPage] = useState(1);
  const q = usePagosQuery(estado, page);
  const items = q.data?.pagos ?? [];

  return (
    <Screen>
      <Title subtitle="Pagos y abonos registrados a ventas.">Pagos</Title>
      {canAccess(user, "pagos", "pagos:crear") && (
        <HeaderAction
          label="Registrar pago"
          icon="add"
          onPress={() => router.push("/(app)/pagos/nuevo" as Href)}
        />
      )}
      <Chips
        options={ESTADO_PAGO_FILTROS}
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
        <EmptyState icon="payments" title="No hay pagos." />
      ) : null}
      {items.map((p) => (
        <PagoRow key={p.id} pago={p} />
      ))}
      {(q.data?.total ?? 0) > PAGOS_PAGE_SIZE && (
        <Pager
          page={page}
          pageSize={PAGOS_PAGE_SIZE}
          total={q.data?.total ?? 0}
          onChange={setPage}
        />
      )}
    </Screen>
  );
}
