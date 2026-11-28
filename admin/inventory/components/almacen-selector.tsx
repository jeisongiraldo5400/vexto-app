import { Chips, QueryState, useThemeColors } from "@/components/ui/kit";
import { Spacing } from "@/constants/theme";
import type { Almacen } from "@/core/types";
import { MaterialIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";

function Etiqueta({ children }: { children: string }) {
  const c = useThemeColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <MaterialIcons name="warehouse" size={16} color={c.textSecondary} />
      <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: "600" }}>{children}</Text>
    </View>
  );
}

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
  if (opciones.length === 0) return <Etiqueta>No hay almacenes activos.</Etiqueta>;
  const actual = opciones.find((a) => a.id === value);
  if (opciones.length === 1) return <Etiqueta>{`${label}: ${opciones[0].nombre}`}</Etiqueta>;
  return (
    <View style={{ gap: Spacing.sm }}>
      <Etiqueta>{`${label}: ${actual?.nombre ?? "Selecciona"}`}</Etiqueta>
      <Chips
        options={opciones.map((a) => ({ value: a.id, label: a.nombre }))}
        value={value ?? ""}
        onChange={onChange}
      />
    </View>
  );
}
