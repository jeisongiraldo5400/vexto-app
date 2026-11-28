import { EmptyState } from "@/components/ui/design";
import { Chips, Pager, QueryState, Screen, Title } from "@/components/ui/kit";
import { type Href, useRouter } from "expo-router";
import { useState } from "react";

import { CREDITOS_PAGE_SIZE, ESTADO_CREDITO_FILTROS } from "./adapters";
import { CreditoRow } from "./components/credito-row";
import { useCreditosQuery } from "./hooks";

export function CreditosListScreen() {
  const router = useRouter();
  const [estado, setEstado] = useState("pendiente");
  const [page, setPage] = useState(1);
  const q = useCreditosQuery(estado, page);
  const items = q.data?.creditos ?? [];

  return (
    <Screen>
      <Title subtitle="Ventas a crédito y saldos por cobrar.">Créditos</Title>
      <Chips
        options={ESTADO_CREDITO_FILTROS}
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
        <EmptyState icon="credit-card-off" title="No hay créditos." />
      ) : null}
      {items.map((c) => (
        <CreditoRow
          key={c.id}
          credito={c}
          onPress={() => router.push(`/(app)/creditos/${c.id}` as Href)}
        />
      ))}
      {(q.data?.total ?? 0) > CREDITOS_PAGE_SIZE && (
        <Pager
          page={page}
          pageSize={CREDITOS_PAGE_SIZE}
          total={q.data?.total ?? 0}
          onChange={setPage}
        />
      )}
    </Screen>
  );
}
