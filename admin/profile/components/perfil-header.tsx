import { useThemeColors } from "@/components/ui/kit";
import { Radius, Spacing, cardElevationShadow } from "@/constants/theme";
import { MaterialIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";

/** Iniciales para el avatar: primera letra del nombre y del primer apellido (o del correo). */
export function iniciales(
  nombre: string | null | undefined,
  email: string,
): string {
  const partes = (nombre ?? "").trim().split(/\s+/).filter(Boolean);
  if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (email[0] ?? "?").toUpperCase();
}

/** Encabezado del perfil con el color de la marca: avatar con iniciales, nombre, correo y rol. */
export function PerfilHeader({
  nombre,
  email,
  rol,
}: {
  nombre: string | null;
  email: string;
  rol?: string;
}) {
  const c = useThemeColors();
  return (
    <View
      style={[
        cardElevationShadow(),
        {
          backgroundColor: c.tint,
          borderRadius: Radius.xl,
          padding: Spacing.xl,
          alignItems: "center",
          gap: Spacing.sm,
        },
      ]}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={{
          width: 84,
          height: 84,
          borderRadius: 42,
          backgroundColor: "rgba(255,255,255,0.2)",
          borderWidth: 2,
          borderColor: "rgba(255,255,255,0.45)",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: Spacing.xs,
        }}
      >
        <Text
          style={{
            color: c.onPrimary,
            fontSize: 30,
            fontWeight: "800",
            letterSpacing: 0.5,
          }}
        >
          {iniciales(nombre, email)}
        </Text>
      </View>
      <Text
        style={{
          color: c.onPrimary,
          fontSize: 22,
          fontWeight: "800",
          letterSpacing: -0.4,
          textAlign: "center",
        }}
      >
        {nombre || "Sin nombre"}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <MaterialIcons
          name="mail-outline"
          size={16}
          color={c.onPrimary}
          style={{ opacity: 0.85 }}
        />
        <Text style={{ color: c.onPrimary, opacity: 0.92, fontSize: 14 }}>
          {email}
        </Text>
      </View>
      {rol ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            marginTop: Spacing.xs,
            backgroundColor: "rgba(255,255,255,0.2)",
            borderRadius: Radius.pill,
            paddingHorizontal: 12,
            paddingVertical: 5,
          }}
        >
          <MaterialIcons name="verified-user" size={14} color={c.onPrimary} />
          <Text style={{ color: c.onPrimary, fontSize: 13, fontWeight: "700" }}>
            {rol}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
