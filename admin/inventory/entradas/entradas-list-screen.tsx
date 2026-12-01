import { EmptyState } from "@/components/ui/design";
import { HeaderAction } from "@/components/ui/header-action";
import { Chips, Line, Pager, QueryState, Screen, Title } from "@/components/ui/kit";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { type Href, useRouter } from "expo-router";
import { useState } from "react";

import { SearchInput } from "../components/search-input";
import { ENTRADAS_PAGE_SIZE, ESTADO_FILTROS, type EstadoEntrada } from "./adapters";
import { EntradaCard } from "./components/entrada-card";
import { useEntradasPermisos, useEntradasQuery } from "./hooks";

export const PLACEHOLDER_BUSQUEDA_ENTRADAS = "Número, factura o proveedor";

/** Entradas de mercancía registradas, con búsqueda y filtro de estado. */
export function EntradasListScreen() {
  const router = useRouter();
  const permisos = useEntradasPermisos();
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<"" | EstadoEntrada>("");
  const [pagina, setPagina] = useState(1);
  const busqueda = useDebouncedValue(texto, 350);
  const q = useEntradasQuery({ busqueda: busqueda.trim(), estado }, pagina);
  const items = q.data?.entradas ?? [];
  const total = q.data?.total ?? 0;

  if (!permisos.ver)
    return (
      <Screen>
        <Title>Entradas</Title>
        <Line tone="secondary">No tienes permiso para ver el inventario (inventario:ver).</Line>
      </Screen>
    );

  return (
    <Screen>
      {permisos.crear ? (
        <HeaderAction
          label="Nueva entrada"
          icon="add"
          onPress={() => router.push("/(app)/inventario/entradas/nueva" as Href)}
        />
      ) : null}
      <SearchInput
        placeholder={PLACEHOLDER_BUSQUEDA_ENTRADAS}
        value={texto}
        onChange={(v) => {
          setTexto(v);
          setPagina(1);
        }}
      />
      <Chips
        options={ESTADO_FILTROS}
        value={estado}
        onChange={(v) => {
          setEstado(v);
          setPagina(1);
        }}
      />
      <QueryState isLoading={q.isLoading} error={q.error} onRetry={() => void q.refetch()} />
      {!q.isLoading && !q.error && items.length === 0 ? (
        <EmptyState
          icon={busqueda.trim() ? "search-off" : "move-to-inbox"}
          title={busqueda.trim() || estado ? "No se encontraron entradas." : "Aún no hay entradas registradas."}
          subtitle={permisos.crear && !busqueda.trim() && !estado ? "Registra la mercancía que llega con el botón +." : undefined}
        />
      ) : null}
      {items.map((e) => (
        <EntradaCard
          key={e.id}
          entrada={e}
          onPress={() => router.push(`/(app)/inventario/entradas/${e.id}` as Href)}
        />
      ))}
      {total > ENTRADAS_PAGE_SIZE ? (
        <Pager page={pagina} pageSize={ENTRADAS_PAGE_SIZE} total={total} onChange={setPagina} />
      ) : null}
    </Screen>
  );
}
