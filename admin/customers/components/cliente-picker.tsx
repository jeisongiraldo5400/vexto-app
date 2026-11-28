import { useClientesBusquedaQuery } from "@/admin/sales/hooks/use-clientes-busqueda-query";
import { IconTile, ListCard } from "@/components/ui/design";
import { ActionButton, Field, Line, QueryState } from "@/components/ui/kit";
import type { Cliente } from "@/core/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useState } from "react";
import { View } from "react-native";

import { nombreCliente } from "../adapters";

/** Selección de cliente por búsqueda (mínimo 2 caracteres). */
export function ClientePicker({
  value,
  onChange,
}: {
  value: Cliente | null;
  onChange: (c: Cliente | null) => void;
}) {
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search, 300);
  const q = useClientesBusquedaQuery(debounced);

  if (value)
    return (
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <IconTile
            icon={value.tipoDocumento === "NIT" ? "business" : "person"}
            tone="success"
            size={42}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <Line bold>{nombreCliente(value)}</Line>
            <Line tone="secondary">{`${value.tipoDocumento} ${value.numeroDocumento}`}</Line>
          </View>
        </View>
        <ActionButton label="Cambiar cliente" onPress={() => onChange(null)} />
      </View>
    );

  const results = q.data?.clientes ?? [];
  return (
    <>
      <Field
        label="Buscar cliente (nombre o documento)"
        value={search}
        onChange={setSearch}
      />
      {debounced.trim().length >= 2 && (
        <QueryState
          isLoading={q.isLoading}
          error={q.error}
          onRetry={() => void q.refetch()}
          empty={!q.isLoading && results.length === 0 && "Sin resultados."}
        />
      )}
      {results.slice(0, 8).map((cl) => (
        <ListCard
          key={cl.id}
          label={nombreCliente(cl)}
          icon={cl.tipoDocumento === "NIT" ? "business" : "person"}
          title={nombreCliente(cl)}
          subtitle={`${cl.tipoDocumento} ${cl.numeroDocumento}`}
          onPress={() => {
            onChange(cl);
            setSearch("");
          }}
        />
      ))}
    </>
  );
}
