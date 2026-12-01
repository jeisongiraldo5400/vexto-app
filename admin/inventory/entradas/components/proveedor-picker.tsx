import { ListCard } from "@/components/ui/design";
import { ActionButton, Line, QueryState } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import { useState } from "react";
import { View } from "react-native";

import { SearchInput } from "../../components/search-input";
import { filtrarProveedores, type Proveedor } from "../adapters";
import { useProveedoresQuery } from "../hooks";

/** Cuántos proveedores se muestran a la vez; con más, se pide escribir para filtrar. */
const VISIBLES = 8;

/** Proveedor opcional: lista con buscador (nombre, NIT o teléfono). */
export function ProveedorPicker({
  value,
  onChange,
  permitido,
}: {
  value: Proveedor | null;
  onChange: (p: Proveedor | null) => void;
  /** `proveedores:ver`; sin él la entrada queda sin proveedor. */
  permitido: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const q = useProveedoresQuery(permitido && abierto);

  if (!permitido)
    return <Line tone="secondary">Sin permiso para ver proveedores: la entrada queda sin proveedor.</Line>;

  if (value)
    return (
      <View style={{ gap: Spacing.sm }}>
        <ListCard
          icon="local-shipping"
          title={value.nombre}
          subtitle={[value.nit ? `NIT ${value.nit}` : null, value.telefono].filter(Boolean).join(" · ") || undefined}
          badge="Proveedor"
          badgeTone="success"
        />
        <View style={{ flexDirection: "row", gap: Spacing.sm }}>
          <ActionButton compact icon="swap-horiz" label="Cambiar proveedor" onPress={() => { onChange(null); setAbierto(true); }} />
          <ActionButton compact variant="ghost" icon="close" label="Quitar proveedor" onPress={() => onChange(null)} />
        </View>
      </View>
    );

  if (!abierto)
    return (
      <ListCard
        icon="local-shipping"
        tone="neutral"
        title="Sin proveedor"
        subtitle="Opcional. Toca para elegir quién entrega la mercancía."
        label="Elegir proveedor"
        onPress={() => setAbierto(true)}
      />
    );

  const todos = q.data ?? [];
  const coincidencias = filtrarProveedores(todos, texto);
  return (
    <View style={{ gap: Spacing.sm }}>
      <SearchInput placeholder="Buscar proveedor (nombre o NIT)" value={texto} onChange={setTexto} />
      <QueryState
        isLoading={q.isLoading}
        error={q.error}
        onRetry={() => void q.refetch()}
        empty={
          !q.isLoading &&
          coincidencias.length === 0 &&
          (todos.length === 0 ? "No hay proveedores activos." : "No se encontraron proveedores.")
        }
      />
      {coincidencias.slice(0, VISIBLES).map((p) => (
        <ListCard
          key={p.id}
          icon="local-shipping"
          title={p.nombre}
          subtitle={[p.nit ? `NIT ${p.nit}` : null, p.telefono].filter(Boolean).join(" · ") || undefined}
          label={`Elegir proveedor ${p.nombre}`}
          onPress={() => {
            onChange(p);
            setAbierto(false);
            setTexto("");
          }}
        />
      ))}
      {coincidencias.length > VISIBLES ? (
        <Line tone="secondary">{`Mostrando ${VISIBLES} de ${coincidencias.length}. Escribe para filtrar.`}</Line>
      ) : null}
      <ActionButton compact variant="ghost" label="Continuar sin proveedor" onPress={() => setAbierto(false)} />
    </View>
  );
}
