import { useAuth } from '@/admin/auth/hooks/use-auth';
import { useEmpresasUsuarioQuery } from '@/admin/auth/hooks/use-empresas-usuario-query';
import { IconTile } from '@/components/ui/design';
import { BrandGradient, cardElevationShadow, Colors } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';

export function SelectEmpresaList() {
  const { completeCompanySelection } = useAuth();
  const { data, isLoading, isError } = useEmpresasUsuarioQuery();
  const [savingId, setSavingId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];

  const list = (data ?? []).filter((r) => r.activo);

  async function onPick(id: string) {
    setSavingId(id);
    setErr(null);
    try {
      await completeCompanySelection(id);
    } catch {
      setErr('No se pudo cambiar de empresa. Intenta de nuevo.');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: c.background }]}>
      <LinearGradient
        colors={[...BrandGradient.hero]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + 20, paddingBottom: 36 }]}>
        <View style={styles.headerDecor} />
        <View style={styles.headerIcon}>
          <MaterialIcons name="storefront" size={26} color="#ffffff" />
        </View>
        <Text style={styles.headerTitle}>¿En cuál empresa vendes?</Text>
        <Text style={styles.headerSub}>Toca una opción para continuar</Text>
      </LinearGradient>

      <View
        style={[
          styles.body,
          { backgroundColor: c.background, paddingHorizontal: 20, paddingBottom: insets.bottom + 16 },
        ]}>
        {isLoading ? (
          <ActivityIndicator size="large" color={c.tint} style={{ marginTop: 32 }} />
        ) : null}
        {isError ? (
          <View style={[styles.errBox, { backgroundColor: c.error + '14', borderColor: c.error + '40' }]}>
            <MaterialIcons name="error-outline" size={18} color={c.error} />
            <Text style={[styles.errText, { color: c.error }]}>No pudimos cargar las empresas.</Text>
          </View>
        ) : null}

        {!isLoading && !isError ? (
          <FlatList
            data={list}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingTop: 20, gap: 12, paddingBottom: 24 }}
            ListHeaderComponent={
              list.length > 0 ? (
                <Text style={[styles.count, { color: c.textSecondary }]}>
                  {list.length === 1 ? '1 empresa disponible' : `${list.length} empresas disponibles`}
                </Text>
              ) : undefined
            }
            renderItem={({ item }) => {
              const selected = savingId === item.id;
              return (
                <Pressable
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    cardElevationShadow(),
                    styles.card,
                    {
                      backgroundColor: pressed ? c.tintMuted : c.card,
                      borderColor: pressed || selected ? c.tint : c.cardBorder,
                      opacity: savingId !== null && !selected ? 0.55 : 1,
                    },
                  ]}
                  onPress={() => onPick(item.id)}
                  disabled={savingId !== null}>
                  <IconTile icon="business" size={44} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.cardTitle, { color: c.text }]} numberOfLines={2}>
                      {item.nombre}
                    </Text>
                    {item.nit ? (
                      <Text style={[styles.cardSub, { color: c.textSecondary }]}>NIT {item.nit}</Text>
                    ) : null}
                  </View>
                  {selected ? (
                    <ActivityIndicator color={c.tint} />
                  ) : (
                    <MaterialIcons name="chevron-right" size={24} color={c.textMuted} />
                  )}
                </Pressable>
              );
            }}
          />
        ) : null}
        {err ? (
          <View style={[styles.errBox, { backgroundColor: c.error + '14', borderColor: c.error + '40' }]}>
            <MaterialIcons name="error-outline" size={18} color={c.error} />
            <Text style={[styles.errText, { color: c.error }]}>{err}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  headerDecor: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    top: -70,
    right: -50,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headerSub: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 15,
    marginTop: 6,
    lineHeight: 21,
  },
  body: {
    flex: 1,
    marginTop: -18,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  count: { fontSize: 13, fontWeight: '600', marginBottom: 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 16,
    minHeight: 76,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  cardSub: {
    fontSize: 14,
  },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
  },
  errText: { flex: 1, fontSize: 15, fontWeight: '600' },
});
