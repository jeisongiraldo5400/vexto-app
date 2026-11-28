import { canAccess } from "@/core/permissions";
import { useDashboardQuery } from "@/admin/home/hooks/use-dashboard-query";
import {
  PeriodoRow,
  ProductoRow,
  StatTile,
} from "@/admin/home/components/dashboard-rows";
import { CajaHomeCard } from "@/admin/home/components/caja-home-card";
import { HomeHeader, HomeSectionTitle, saludo } from "@/admin/home/components/home-header";
import { OperatorHome } from "@/admin/home/components/operator-home";
import { QuickActionsGrid, quickActionsFor } from "@/admin/home/components/quick-actions";
import { EmptyState, HeroCard, HeroLine, IconTile, SectionCard } from "@/components/ui/design";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { formatCurrency, formatNumber } from "@/core/format";
import { ApiError } from "@/core/http/api";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTabBarSpace } from "@/hooks/use-tab-bar-space";
import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router/react-navigation";
import { useCallback, useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/admin/auth/hooks/use-auth";

export default function InicioScreen() {
  const insets = useSafeAreaInsets();
  const bottomSpace = useTabBarSpace();
  const scheme = useColorScheme();
  const c = Colors[scheme ?? "light"];
  const { user } = useAuth();
  const reportesHabilitado = canAccess(
    user,
    "reportes",
    "reportes:ver",
    "dashboard:ver",
  );
  const reparacionesHabilitado = canAccess(
    user,
    "reparaciones",
    "reparaciones:ver",
  );
  const acciones = useMemo(() => quickActionsFor(user), [user]);

  const { data, isLoading, isError, error, refetch, isFetching } =
    useDashboardQuery(reportesHabilitado);

  useFocusEffect(
    useCallback(() => {
      if (reportesHabilitado) void refetch();
    }, [refetch, reportesHabilitado]),
  );

  const onRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const errMsg = isError
    ? error instanceof ApiError && error.status === 403
      ? 'Sin permiso para ver el dashboard. Solicita el permiso "dashboard:ver" o "reportes:ver".'
      : error instanceof ApiError &&
          (error.status === 400 || error.status === 500)
        ? error.message && error.message !== "Error"
          ? `No se pudo cargar el resumen. ${error.message}`
          : "No se pudo cargar el resumen. Reintenta o contacta al administrador."
        : error instanceof Error
          ? error.message
          : "No se pudo cargar el resumen."
    : null;

  if (!reportesHabilitado) {
    return (
      <OperatorHome
        c={c}
        user={user}
        reparacionesHabilitado={reparacionesHabilitado}
      />
    );
  }

  const contentStyle = [
    styles.scroll,
    { paddingTop: insets.top + Spacing.md, paddingBottom: bottomSpace },
  ];
  const refresh = (
    <RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor={c.tint} progressViewOffset={insets.top} />
  );

  if (isLoading) {
    return (
      <View
        style={[
          styles.center,
          { backgroundColor: c.background, paddingTop: insets.top },
        ]}
      >
        <ActivityIndicator size="large" color={c.tint} />
        <Text style={[styles.loadingText, { color: c.textSecondary }]}>
          Cargando resumen…
        </Text>
      </View>
    );
  }

  if (errMsg) {
    return (
      <ScrollView
        style={{ backgroundColor: c.background }}
        contentContainerStyle={contentStyle}
        refreshControl={refresh}
      >
        <HomeHeader user={user} eyebrow={saludo()} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reintentar cargar el resumen"
          onPress={onRefresh}
          style={({ pressed }) => [
            styles.errCard,
            { backgroundColor: pressed ? c.tintMuted : c.card, borderColor: c.cardBorder },
          ]}
        >
          <IconTile icon="cloud-off" tone="error" size={52} />
          <Text style={[styles.errText, { color: c.text }]}>{errMsg}</Text>
          <View style={[styles.retryPill, { backgroundColor: c.tintMuted }]}>
            <MaterialIcons name="refresh" size={16} color={c.tint} />
            <Text style={[styles.errHint, { color: c.tint }]}>
              Toca para reintentar
            </Text>
          </View>
        </Pressable>
        {acciones.length > 0 ? (
          <>
            <HomeSectionTitle>Accesos rápidos</HomeSectionTitle>
            <QuickActionsGrid actions={acciones} />
          </>
        ) : null}
      </ScrollView>
    );
  }

  const d = data!;
  const masVendidos = d.productosMasVendidos ?? [];
  const periodoOrdenado = [...(d.ventasPorPeriodo ?? [])].sort((a, b) =>
    b.fecha.localeCompare(a.fecha),
  );
  const maxPeriodo = periodoOrdenado.reduce((m, p) => Math.max(m, p.montoTotal), 0);
  const totalPeriodo = periodoOrdenado.reduce((s, p) => s + p.montoTotal, 0);

  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={contentStyle}
      showsVerticalScrollIndicator={false}
      refreshControl={refresh}
    >
      <HomeHeader user={user} eyebrow={saludo()} />

      <HeroCard
        eyebrow="Resumen de hoy"
        title="Ventas de hoy"
        amount={formatCurrency(d.ventasHoy)}
        badge={isFetching ? "Actualizando…" : undefined}
      >
        <HeroLine icon="payments">{`Pagos recibidos hoy · ${formatCurrency(d.pagosHoy)}`}</HeroLine>
        <HeroLine icon="date-range">{`Esta semana · ${formatCurrency(d.ventasSemana)}`}</HeroLine>
      </HeroCard>

      <CajaHomeCard />

      <HomeSectionTitle>Indicadores</HomeSectionTitle>
      <View style={styles.statRow}>
        <StatTile icon="calendar-month" label="Este mes" value={formatCurrency(d.ventasMes)} />
        <StatTile
          icon="account-balance-wallet"
          tone="success"
          label="Pagos hoy"
          value={formatCurrency(d.pagosHoy)}
        />
      </View>
      <View style={styles.statRow}>
        <StatTile
          icon="warning-amber"
          tone={d.productosBajoStock > 0 ? "warning" : "neutral"}
          label="Bajo stock"
          value={formatNumber(d.productosBajoStock)}
          hint="productos"
        />
        <StatTile icon="people" tone="info" label="Clientes" value={formatNumber(d.totalClientes)} hint="registrados" />
      </View>

      {acciones.length > 0 ? (
        <>
          <HomeSectionTitle>Accesos rápidos</HomeSectionTitle>
          <QuickActionsGrid actions={acciones} />
        </>
      ) : null}

      {masVendidos.length > 0 ? (
        <SectionCard title="Top productos del mes" icon="emoji-events">
          <View>
            {masVendidos.map((p, i) => (
              <ProductoRow
                key={p.productoId}
                item={p}
                rank={i + 1}
                last={i === masVendidos.length - 1}
              />
            ))}
          </View>
        </SectionCard>
      ) : null}

      {periodoOrdenado.length > 0 ? (
        <SectionCard
          title="Últimos 7 días"
          icon="bar-chart"
          right={
            <Text style={{ color: c.textSecondary, fontSize: 13, fontWeight: "700" }}>
              {formatCurrency(totalPeriodo)}
            </Text>
          }
        >
          <View>
            {periodoOrdenado.map((p, i) => (
              <PeriodoRow
                key={p.fecha}
                item={p}
                max={maxPeriodo}
                last={i === periodoOrdenado.length - 1}
              />
            ))}
          </View>
        </SectionCard>
      ) : null}

      {masVendidos.length === 0 && periodoOrdenado.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
          <EmptyState
            icon="insights"
            title="Aún no hay ventas registradas para mostrar."
            subtitle="Cuando registres ventas verás aquí los productos más vendidos y la tendencia de la semana."
          />
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: Spacing.lg, gap: Spacing.md },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    padding: 24,
  },
  loadingText: { fontSize: 16, marginTop: 8 },
  errCard: {
    alignItems: "center",
    gap: 10,
    padding: Spacing.xl,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginTop: Spacing.sm,
  },
  errText: {
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 22,
  },
  errHint: { fontSize: 14, fontWeight: "700", textAlign: "center" },
  retryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
  },
  statRow: { flexDirection: "row", gap: Spacing.md },
  emptyCard: { borderRadius: Radius.lg, borderWidth: 1, paddingHorizontal: Spacing.lg },
});
