import { canAccess } from "@/core/permissions";
import { useAuthStore } from "@/admin/auth/store/auth-store";
import { BarcodeScannerModal } from "@/admin/sales/components/barcode-scanner-modal";
import { fetchRepairs } from "@/admin/repairs/adapters";
import { useRepairsQuery } from "@/admin/repairs/hooks";
import { EmptyState, ListCard } from "@/components/ui/design";
import { ActionButton, Pager } from "@/components/ui/kit";
import { Colors, Radius, Spacing, TouchTarget } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useTabBarSpace } from "@/hooks/use-tab-bar-space";
import { MaterialIcons } from "@expo/vector-icons";
import { type Href, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { priorityLabel, statusLabel, statusTone } from "./components/repair-status";

/** Tamaño de página de `GET reparaciones`. */
const PAGE_SIZE = 50;

export function RepairsListScreen() {
  const scheme = useColorScheme();
  const c = Colors[scheme ?? "light"];
  const router = useRouter();
  const bottom = useTabBarSpace();
  const user = useAuthStore((s) => s.user);
  const [mine, setMine] = useState(true);
  const [page, setPage] = useState(1);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const q = useRepairsQuery(mine, page, debouncedSearch);
  const [matches, setMatches] = useState<{ id: string; orderNumber: string }[]>(
    [],
  );
  const items = q.data?.items ?? [];
  const total = q.data?.total ?? 0;
  const open = (id: string) => router.push(`/(app)/reparacion/${id}` as Href);

  // Carga y error se muestran dentro de la lista: el buscador no se desmonta
  // y conserva el foco mientras se escribe.
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: c.background }}
      contentContainerStyle={{
        padding: Spacing.lg,
        paddingBottom: bottom,
        gap: Spacing.md,
      }}
    >
      <View>
        <Text
          style={{
            fontSize: 26,
            fontWeight: "800",
            letterSpacing: -0.7,
            color: c.text,
          }}
        >
          Mis reparaciones
        </Text>
        <Text style={{ color: c.textSecondary, marginTop: 4 }}>
          Órdenes asignadas y pendientes de atención.
        </Text>
      </View>
      {canAccess(user, "reparaciones", "reparaciones:crear") && (
        <ActionButton
          variant="primary"
          label="Recibir equipo"
          onPress={() => router.push("/(app)/reparacion/nueva" as Href)}
        />
      )}
      <View style={{ gap: Spacing.sm }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            minHeight: 50,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: c.inputBorder,
            backgroundColor: c.inputBackground,
            borderRadius: Radius.md,
          }}
        >
          <MaterialIcons name="search" size={20} color={c.textMuted} />
          <TextInput
            value={search}
            onChangeText={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Buscar por número"
            placeholderTextColor={c.textMuted}
            autoCapitalize="characters"
            returnKeyType="search"
            style={{ flex: 1, color: c.text, fontSize: 16, paddingVertical: 10 }}
          />
          {search ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              hitSlop={8}
              onPress={() => {
                setSearch("");
                setPage(1);
              }}
            >
              <MaterialIcons name="close" size={20} color={c.textMuted} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Escanear IMEI / orden"
          onPress={() => setScannerOpen(true)}
          style={({ pressed }) => ({
            minHeight: 48,
            flexDirection: "row",
            gap: 8,
            paddingHorizontal: 12,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: Radius.md,
            backgroundColor: pressed ? c.tintMuted : c.card,
            borderWidth: 1.5,
            borderColor: c.tint,
          })}
        >
          <MaterialIcons name="qr-code-scanner" size={20} color={c.tint} />
          <Text style={{ color: c.tint, fontSize: 15, fontWeight: "700" }}>
            Escanear IMEI / orden
          </Text>
        </Pressable>
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          minHeight: 32,
        }}
      >
        <Text style={{ color: c.textSecondary, fontSize: 13, fontWeight: "600" }}>
          {q.data ? `${total} ${total === 1 ? "orden" : "órdenes"}` : ""}
        </Text>
        {canAccess(user, "reparaciones", "reparaciones:ver-todas") && (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              setMine(!mine);
              setPage(1);
            }}
            style={{ flexDirection: "row", alignItems: "center", gap: 4, minHeight: TouchTarget }}
          >
            <MaterialIcons name={mine ? "groups" : "person"} size={18} color={c.tint} />
            <Text style={{ color: c.tint, fontWeight: "700" }}>
              {mine ? "Ver todas las órdenes" : "Ver mis órdenes"}
            </Text>
          </Pressable>
        )}
      </View>
      {matches.length > 0 ? (
        <View style={{ gap: Spacing.sm }}>
          <Text style={{ color: c.textSecondary, fontSize: 13, fontWeight: "700" }}>
            Coincidencias del escaneo
          </Text>
          {matches.map((m) => (
            <ListCard
              key={m.id}
              icon="qr-code"
              tone="info"
              title={`Abrir ${m.orderNumber}`}
              onPress={() => open(m.id)}
            />
          ))}
        </View>
      ) : null}
      {q.isError ? (
        <View style={{ gap: Spacing.sm }}>
          <EmptyState icon="cloud-off" title="No pudimos cargar las órdenes" />
          <Text style={{ color: c.error, textAlign: "center" }}>{q.error.message}</Text>
          <ActionButton label="Reintentar" onPress={() => void q.refetch()} />
        </View>
      ) : null}
      {q.isFetching ? (
        <ActivityIndicator color={c.tint} style={{ marginVertical: 8 }} />
      ) : null}
      {!q.isLoading && !q.isError && items.length === 0 ? (
        <EmptyState
          icon="build-circle"
          title="No tienes órdenes asignadas."
          subtitle={search ? "Prueba con otro número o escanea el código." : undefined}
        />
      ) : null}
      {items.map((item) => (
        <ListCard
          key={item.id}
          icon="build"
          tone={statusTone(item.status)}
          title={item.orderNumber}
          subtitle={item.reportedIssue ?? "Sin problema reportado"}
          meta={`Prioridad ${priorityLabel(item.priority).toLowerCase()}`}
          badge={statusLabel(item.status)}
          badgeTone={statusTone(item.status)}
          onPress={() => open(item.id)}
        />
      ))}
      {total > PAGE_SIZE ? (
        <Pager page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      ) : null}
      <BarcodeScannerModal
        visible={scannerOpen}
        tint={c.tint}
        feedback={feedback}
        onClose={() => setScannerOpen(false)}
        onClearFeedback={() => setFeedback(null)}
        onCode={async (code) => {
          setSearch(code);
          const remote = await fetchRepairs(code, 1, mine).catch(() => {
            setFeedback("No se pudo consultar. Revisa la conexión o permisos.");
            return null;
          });
          // El error de red ya se informó: no lo tapes con "no encontrada".
          if (!remote) return;
          if (remote.items.length > 1) {
            setMatches(remote.items);
            setScannerOpen(false);
            return;
          }
          const match = remote?.items?.[0];
          if (match) {
            setScannerOpen(false);
            router.push(`/(app)/reparacion/${match.id}` as Href);
            return;
          }
          setFeedback("No se encontró una orden con ese código");
        }}
      />
    </ScrollView>
  );
}
