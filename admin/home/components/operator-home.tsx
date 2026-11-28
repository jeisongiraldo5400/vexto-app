import type { AuthUser } from "@/core/types";
import { CajaHomeCard } from "@/admin/home/components/caja-home-card";
import { HomeHeader, HomeSectionTitle } from "@/admin/home/components/home-header";
import { quickActionsFor } from "@/admin/home/components/quick-actions";
import { EmptyState, ListCard } from "@/components/ui/design";
import { BrandGradient, Colors, Radius, Spacing } from "@/constants/theme";
import { useTabBarSpace } from "@/hooks/use-tab-bar-space";
import { MaterialIcons } from "@expo/vector-icons";
import { type Href, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  c: (typeof Colors)[keyof typeof Colors];
  user: AuthUser | null;
  /** Se conserva por compatibilidad; los accesos se calculan con los permisos del usuario. */
  reparacionesHabilitado: boolean;
};

/** Inicio sin permiso de reportes: estado de caja y accesos rápidos a las herramientas habilitadas. */
export function OperatorHome({ c, user }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const acciones = quickActionsFor(user);
  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={{
        paddingHorizontal: Spacing.lg,
        paddingTop: insets.top + Spacing.md,
        paddingBottom: bottomSpace,
        gap: Spacing.md,
      }}
      showsVerticalScrollIndicator={false}
    >
      <HomeHeader user={user} eyebrow="Bienvenido de nuevo" />

      <LinearGradient
        colors={[...BrandGradient.hero]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: Radius.xl, padding: Spacing.xl, overflow: "hidden" }}
      >
        <View
          style={{
            position: "absolute",
            width: 160,
            height: 160,
            borderRadius: 80,
            right: -40,
            top: -50,
            backgroundColor: "rgba(255,255,255,0.08)",
          }}
        />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <MaterialIcons name="bolt" size={16} color="rgba(255,255,255,0.85)" />
          <Text
            style={{
              color: "rgba(255,255,255,0.85)",
              fontSize: 12,
              fontWeight: "800",
              letterSpacing: 0.8,
              textTransform: "uppercase",
            }}
          >
            Tu jornada
          </Text>
        </View>
        <Text style={{ color: "#ffffff", fontSize: 22, fontWeight: "800", marginTop: 8, letterSpacing: -0.4 }}>
          Continúa con tu operación
        </Text>
        <Text style={{ color: "rgba(255,255,255,0.82)", marginTop: 6, fontSize: 14, lineHeight: 20 }}>
          Accede a las herramientas habilitadas para tu empresa.
        </Text>
      </LinearGradient>

      <CajaHomeCard />

      {acciones.length > 0 ? (
        <>
          <HomeSectionTitle>Accesos rápidos</HomeSectionTitle>
          {acciones.map((a) => (
            <ListCard
              key={a.key}
              icon={a.icon}
              tone={a.tone}
              title={a.label}
              subtitle={a.hint}
              onPress={() => router.push(a.href as Href)}
            />
          ))}
        </>
      ) : (
        <View style={{ backgroundColor: c.card, borderColor: c.cardBorder, borderWidth: 1, borderRadius: Radius.lg }}>
          <EmptyState
            icon="lock-outline"
            title="Sin herramientas habilitadas"
            subtitle="Pide a un administrador que te asigne permisos para empezar."
          />
        </View>
      )}
    </ScrollView>
  );
}
