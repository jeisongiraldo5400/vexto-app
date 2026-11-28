import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";

/** Selector con buscador en un modal (cliente, equipo, técnico, método…). */
export function ChoiceField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { id: string; nombre: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const c = Colors[useColorScheme() ?? "light"];
  const insets = useSafeAreaInsets();
  const selected = options.find((o) => o.id === value);
  const visibles = options.filter((o) =>
    o.nombre.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          minHeight: 48,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          borderWidth: 1,
          borderColor: c.inputBorder,
          backgroundColor: pressed ? c.tintMuted : c.inputBackground,
          paddingHorizontal: 14,
          paddingVertical: 12,
          borderRadius: Radius.md,
        })}
      >
        <Text
          style={{
            flex: 1,
            color: selected ? c.text : c.textSecondary,
            fontSize: 16,
            fontWeight: selected ? "600" : "400",
          }}
          numberOfLines={1}
        >
          {label}: {selected?.nombre ?? "Seleccionar"}
        </Text>
        <MaterialIcons name="expand-more" size={22} color={c.textMuted} />
      </Pressable>
      <Modal
        visible={open}
        onRequestClose={() => setOpen(false)}
        animationType="slide"
      >
        <View
          style={{
            flex: 1,
            backgroundColor: c.background,
            paddingHorizontal: Spacing.lg,
            paddingTop: insets.top + Spacing.lg,
            paddingBottom: insets.bottom + Spacing.md,
            gap: Spacing.md,
          }}
        >
          <Text
            style={{
              color: c.text,
              fontSize: 24,
              fontWeight: "800",
              letterSpacing: -0.5,
            }}
          >
            {label}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              minHeight: 48,
              paddingHorizontal: 12,
              borderWidth: 1,
              borderColor: c.inputBorder,
              backgroundColor: c.inputBackground,
              borderRadius: Radius.md,
            }}
          >
            <MaterialIcons name="search" size={20} color={c.textMuted} />
            <TextInput
              placeholder="Buscar"
              placeholderTextColor={c.textMuted}
              value={search}
              onChangeText={setSearch}
              style={{ flex: 1, color: c.text, fontSize: 16, paddingVertical: 10 }}
            />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 6 }}
          >
            {visibles.length === 0 ? (
              <Text style={{ color: c.textSecondary, textAlign: "center", marginTop: 24 }}>
                Sin resultados.
              </Text>
            ) : null}
            {visibles.map((o) => {
              const active = o.id === value;
              return (
                <Pressable
                  key={o.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    onChange(o.id);
                    setOpen(false);
                  }}
                  style={({ pressed }) => ({
                    minHeight: 52,
                    flexDirection: "row",
                    alignItems: "center",
                    paddingHorizontal: 16,
                    borderRadius: Radius.md,
                    borderWidth: 1,
                    borderColor: active ? c.tint : c.cardBorder,
                    backgroundColor: active || pressed ? c.tintMuted : c.card,
                  })}
                >
                  <Text
                    style={{
                      flex: 1,
                      color: c.text,
                      fontSize: 16,
                      fontWeight: active ? "700" : "500",
                    }}
                  >
                    {o.nombre}
                  </Text>
                  {active ? (
                    <MaterialIcons name="check" size={20} color={c.tint} />
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            onPress={() => setOpen(false)}
            style={{
              minHeight: 50,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: Radius.md,
              borderWidth: 1.5,
              borderColor: c.tint,
            }}
          >
            <Text style={{ color: c.tint, fontWeight: "700", fontSize: 16 }}>Cerrar</Text>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}
