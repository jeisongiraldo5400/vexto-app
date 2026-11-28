import { useAuthStore } from "@/admin/auth/store/auth-store";
import { HeaderAction } from "@/components/ui/header-action";
import { EmptyState } from "@/components/ui/design";
import {
  ActionButton,
  Field,
  Pager,
  QueryState,
  Screen,
  Title,
} from "@/components/ui/kit";
import { canAccess } from "@/core/permissions";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { type Href, useRouter } from "expo-router";
import { useState } from "react";

import { CLIENTES_PAGE_SIZE } from "./adapters";
import { ClienteRow } from "./components/cliente-row";
import { useClientesQuery } from "./hooks";

export function ClientesListScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const can = (p: string) => canAccess(user, "clientes", p);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 300);
  const q = useClientesQuery(debounced, page);
  const items = q.data?.clientes ?? [];

  return (
    <Screen>
      <Title subtitle="Directorio de clientes de la empresa.">Clientes</Title>
      <Field
        label="Buscar por nombre o documento"
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
      />
      {can("clientes:crear") && (
        <HeaderAction
          label="Nuevo cliente"
          icon="person-add-alt-1"
          onPress={() => router.push("/(app)/clientes/nuevo" as Href)}
        />
      )}
      <QueryState
        isLoading={q.isLoading}
        error={q.error}
        onRetry={() => void q.refetch()}
      />
      {!q.isLoading && !q.error && items.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No hay clientes."
          subtitle={search.trim() ? "Prueba con otro nombre o documento." : undefined}
        />
      ) : null}
      {items.map((cl) => (
        <ClienteRow
          key={cl.id}
          cliente={cl}
          onPress={
            can("clientes:editar")
              ? () => router.push(`/(app)/clientes/${cl.id}` as Href)
              : undefined
          }
        />
      ))}
      {(q.data?.total ?? 0) > CLIENTES_PAGE_SIZE && (
        <Pager
          page={page}
          pageSize={CLIENTES_PAGE_SIZE}
          total={q.data?.total ?? 0}
          onChange={setPage}
        />
      )}
    </Screen>
  );
}
