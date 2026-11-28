import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing } from "@/constants/theme";
import { MaterialIcons } from "@expo/vector-icons";
import { Pressable, TextInput, View } from "react-native";

/** Buscador con icono, botón para limpiar y botón opcional de escáner. */
export function SearchInput({
  placeholder,
  value,
  onChange,
  onScan,
  scanLabel = "Escanear código de barras",
}: {
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onScan?: () => void;
  scanLabel?: string;
}) {
  const c = useThemeColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm }}>
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          minHeight: 48,
          paddingLeft: 12,
          borderRadius: Radius.md,
          borderWidth: 1,
          borderColor: c.inputBorder,
          backgroundColor: c.inputBackground,
        }}
      >
        <MaterialIcons name="search" size={21} color={c.textMuted} />
        <TextInput
          accessibilityLabel={placeholder}
          placeholder={placeholder}
          placeholderTextColor={c.textMuted}
          value={value}
          onChangeText={onChange}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={{ flex: 1, minHeight: 46, paddingHorizontal: 8, fontSize: 15, color: c.text }}
        />
        {value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpiar búsqueda"
            hitSlop={8}
            onPress={() => onChange("")}
            style={{ paddingHorizontal: 10, minHeight: 46, justifyContent: "center" }}
          >
            <MaterialIcons name="cancel" size={19} color={c.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {onScan ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={scanLabel}
          onPress={onScan}
          style={({ pressed }) => ({
            width: 48,
            height: 48,
            borderRadius: Radius.md,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c.tint,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <MaterialIcons name="qr-code-scanner" size={23} color={c.onPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
}
