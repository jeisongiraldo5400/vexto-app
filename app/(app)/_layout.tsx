import { canOpenPath } from "@/core/permissions";
import { useCapabilitiesSync } from "@/core/session/use-capabilities-sync";
import { useAuthStore } from "@/admin/auth/store/auth-store";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Redirect, Stack, usePathname } from "expo-router";
import { ActivityIndicator, View } from "react-native";

export default function AppGroupLayout() {
  useCapabilitiesSync();
  const scheme = useColorScheme();
  const c = Colors[scheme ?? "light"];
  const path = usePathname();
  const empresaId = useAuthStore((s) => s.empresaId);
  const isReady = useAuthStore((s) => s.isReady);
  const user = useAuthStore((s) => s.user);
  const needsCompanyPick = useAuthStore((s) => s.needsCompanyPick);

  if (!isReady) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: c.background,
        }}
      >
        <ActivityIndicator size="large" color={c.tint} />
      </View>
    );
  }

  if (!user || needsCompanyPick) {
    return <Redirect href="/" />;
  }

  const denied = !canOpenPath(user, path);
  if (denied) return <Redirect href="/(app)/(tabs)/inicio" />;

  return (
    <Stack
      key={empresaId}
      screenOptions={{
        headerShown: false,
        // Solo la flecha: sin el nombre de la pantalla anterior (salía "(tabs)").
        headerBackButtonDisplayMode: "minimal",
        headerTintColor: c.tint,
        // Encabezado sólido: en iOS 26 el de vidrio dejaba el contenido por debajo y el
        // título ilegible.
        headerTransparent: false,
        // Mismo fondo que la pantalla: encabezado limpio, sin franja ni borde.
        headerStyle: { backgroundColor: c.background },
        headerTitleStyle: { color: c.text, fontWeight: "700", fontSize: 17 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ title: "Inicio" }} />
      <Stack.Screen
        name="inventario/index"
        options={{ headerShown: true, title: "Inventario" }}
      />
      <Stack.Screen
        name="inventario/movimiento"
        options={{ headerShown: true, title: "Movimiento de inventario" }}
      />
      <Stack.Screen
        name="inventario/historial"
        options={{ headerShown: true, title: "Historial de movimientos" }}
      />
      <Stack.Screen
        name="inventario/entradas/index"
        options={{ headerShown: true, title: "Entradas de mercancía" }}
      />
      <Stack.Screen
        name="inventario/entradas/nueva"
        options={{ headerShown: true, title: "Nueva entrada" }}
      />
      <Stack.Screen
        name="inventario/entradas/[id]"
        options={{ headerShown: true, title: "Entrada" }}
      />
      <Stack.Screen
        name="reparacion/nueva"
        options={{ headerShown: true, title: "Recibir equipo" }}
      />
      <Stack.Screen
        name="gastos"
        options={{ headerShown: true, title: "Gastos" }}
      />
      <Stack.Screen
        name="reparacion/[id]"
        options={{ headerShown: true, title: "Reparación" }}
      />
      <Stack.Screen
        name="clientes/index"
        options={{ headerShown: true, title: "Clientes" }}
      />
      <Stack.Screen
        name="clientes/nuevo"
        options={{ headerShown: true, title: "Nuevo cliente" }}
      />
      <Stack.Screen
        name="clientes/[id]"
        options={{ headerShown: true, title: "Editar cliente" }}
      />
      <Stack.Screen
        name="separados/index"
        options={{ headerShown: true, title: "Separados" }}
      />
      <Stack.Screen
        name="separados/nuevo"
        options={{ headerShown: true, title: "Nuevo separado" }}
      />
      <Stack.Screen
        name="separados/[id]"
        options={{ headerShown: true, title: "Separado" }}
      />
      <Stack.Screen
        name="creditos/index"
        options={{ headerShown: true, title: "Créditos" }}
      />
      <Stack.Screen
        name="creditos/[id]"
        options={{ headerShown: true, title: "Crédito" }}
      />
      <Stack.Screen
        name="ventas/index"
        options={{ headerShown: true, title: "Historial de ventas" }}
      />
      <Stack.Screen
        name="ventas/[id]"
        options={{ headerShown: true, title: "Venta" }}
      />
      <Stack.Screen
        name="pagos/index"
        options={{ headerShown: true, title: "Pagos" }}
      />
      <Stack.Screen
        name="pagos/nuevo"
        options={{ headerShown: true, title: "Registrar pago" }}
      />
      <Stack.Screen
        name="devoluciones/index"
        options={{ headerShown: true, title: "Devoluciones" }}
      />
      <Stack.Screen
        name="devoluciones/nueva"
        options={{ headerShown: true, title: "Nueva devolución" }}
      />
      <Stack.Screen
        name="devoluciones/[id]"
        options={{ headerShown: true, title: "Devolución" }}
      />
      <Stack.Screen
        name="caja/index"
        options={{ headerShown: true, title: "Caja" }}
      />
      <Stack.Screen
        name="caja/cerrar"
        options={{ headerShown: true, title: "Cerrar caja" }}
      />
      <Stack.Screen
        name="caja/entregar"
        options={{ headerShown: true, title: "Entregar efectivo" }}
      />
      <Stack.Screen
        name="caja/general"
        options={{ headerShown: true, title: "Caja general" }}
      />
      <Stack.Screen
        name="caja/por-confirmar"
        options={{ headerShown: true, title: "Cierres por confirmar" }}
      />
      <Stack.Screen
        name="caja/historial"
        options={{ headerShown: true, title: "Historial de cajas" }}
      />
      <Stack.Screen
        name="caja/[id]"
        options={{ headerShown: true, title: "Detalle de caja" }}
      />
      <Stack.Screen
        name="balance"
        options={{ headerShown: true, title: "Balance general" }}
      />
      <Stack.Screen
        name="perfil"
        options={{ headerShown: true, title: "Mi perfil" }}
      />
      <Stack.Screen
        name="chat-venta"
        options={{ headerShown: true, title: "Venta por chat" }}
      />
    </Stack>
  );
}
