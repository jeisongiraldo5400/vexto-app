import { ListCard, type IconName } from "@/components/ui/design";
import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing, primaryGlowShadow } from "@/constants/theme";
import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type FabAction = { key: string; icon: IconName; title: string; subtitle?: string; onPress: () => void };

/**
 * Botón flotante (abajo a la derecha) que abre una hoja con las acciones secundarias de la
 * pantalla, para que el contenido principal quede arriba.
 */
export function ActionsFab({
  actions,
  label = "Acciones",
  bottom,
}: {
  actions: FabAction[];
  label?: string;
  /** Distancia al borde inferior; por defecto la zona segura + 20. */
  bottom?: number;
}) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  if (actions.length === 0) return null;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          primaryGlowShadow(),
          {
            position: "absolute",
            right: Spacing.lg,
            bottom: bottom ?? insets.bottom + 20,
            height: 56,
            paddingHorizontal: 20,
            borderRadius: Radius.pill,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            backgroundColor: c.tint,
            opacity: pressed ? 0.9 : 1,
          },
        ]}
      >
        <MaterialIcons name="add" size={24} color={c.onPrimary} />
        <Text style={{ color: c.onPrimary, fontWeight: "800", fontSize: 15 }}>{label}</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar acciones"
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: "rgba(15,23,42,0.45)", justifyContent: "flex-end" }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: c.background,
              borderTopLeftRadius: Radius.xl,
              borderTopRightRadius: Radius.xl,
              padding: Spacing.lg,
              paddingBottom: insets.bottom + Spacing.lg,
              gap: Spacing.sm + 2,
            }}
          >
            <View
              style={{ alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: c.border, marginBottom: 4 }}
            />
            <Text style={{ color: c.text, fontSize: 17, fontWeight: "800", marginBottom: 4 }}>{label}</Text>
            {actions.map((a) => (
              <ListCard
                key={a.key}
                icon={a.icon}
                title={a.title}
                subtitle={a.subtitle}
                onPress={() => {
                  setOpen(false);
                  a.onPress();
                }}
              />
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
