import { useThemeColors } from "@/components/ui/kit";
import { Radius, TouchTarget } from "@/constants/theme";
import { MaterialIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

/** Botón redondeado del paginador. */
function PagerButton({
  label,
  icon,
  iconAfter = false,
  onPress,
  disabled,
}: {
  label: string;
  icon: "chevron-left" | "chevron-right";
  iconAfter?: boolean;
  onPress: () => void;
  disabled: boolean;
}) {
  const c = useThemeColors();
  const iconEl = <MaterialIcons name={icon} size={18} color={c.tint} />;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: TouchTarget,
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
        paddingHorizontal: 14,
        borderRadius: Radius.pill,
        borderWidth: 1,
        borderColor: c.cardBorder,
        backgroundColor: c.card,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {iconAfter ? null : iconEl}
      <Text style={{ color: c.tint, fontWeight: "600" }}>{label}</Text>
      {iconAfter ? iconEl : null}
    </Pressable>
  );
}

/** Paginador de gastos: "Anterior" y "Siguiente" solo cuando hay página a la cual ir. */
export function GastosPager({
  page,
  hasNext,
  busy,
  onChange,
}: {
  page: number;
  hasNext: boolean;
  busy: boolean;
  onChange: (p: number) => void;
}) {
  const c = useThemeColors();
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        minHeight: TouchTarget,
      }}
    >
      {page > 1 ? (
        <PagerButton
          label="Anterior"
          icon="chevron-left"
          onPress={() => onChange(page - 1)}
          disabled={busy}
        />
      ) : (
        <View />
      )}
      <Text
        style={{ color: c.textSecondary, fontSize: 13 }}
      >{`Página ${page}`}</Text>
      {hasNext ? (
        <PagerButton
          label="Siguiente"
          icon="chevron-right"
          iconAfter
          onPress={() => onChange(page + 1)}
          disabled={busy}
        />
      ) : (
        <View />
      )}
    </View>
  );
}
