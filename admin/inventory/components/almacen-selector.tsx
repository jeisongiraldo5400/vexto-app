import { Chips, Line, QueryState } from "@/components/ui/kit";
import type { Almacen } from "@/core/types";

/** Elige almacén solo si hay varios; con uno, lo muestra. */
export function AlmacenSelector({
  label = "Almacén",
  almacenes,
  value,
  onChange,
  isLoading,
  error,
  onRetry,
  excluir,
}: {
  label?: string;
  almacenes: Almacen[];
  value: string | null;
  onChange: (id: string) => void;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  excluir?: string | null;
}) {
  const opciones = almacenes.filter((a) => a.id !== excluir);
  if (isLoading || error)
    return <QueryState isLoading={isLoading} error={error} onRetry={onRetry} />;
  if (opciones.length === 0)
    return <Line tone="secondary">No hay almacenes activos.</Line>;
  const actual = opciones.find((a) => a.id === value);
  if (opciones.length === 1)
    return <Line tone="secondary">{`${label}: ${opciones[0].nombre}`}</Line>;
  return (
    <>
      <Line tone="secondary">{`${label}: ${actual?.nombre ?? "Selecciona"}`}</Line>
      <Chips
        options={opciones.map((a) => ({ value: a.id, label: a.nombre }))}
        value={value ?? ""}
        onChange={onChange}
      />
    </>
  );
}
