import { NuevoClienteModal } from '@/admin/sales/components/nuevo-cliente-modal';
import { esMetodoPagoCredito } from '@/admin/sales/constants/metodos-pago';
import { useClientesBusquedaQuery } from '@/admin/sales/hooks/use-clientes-busqueda-query';
import { Badge, IconTile, type IconName } from '@/components/ui/design';
import { Colors, Radius, Spacing, TouchTarget, cardElevationShadow } from '@/constants/theme';
import type { Cliente, MetodoPago } from '@/core/types';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export type ModoClienteVenta = 'ninguno' | 'existente' | 'nuevo';

function nombreCliente(c: Cliente): string {
  return c.razonSocial?.trim() || [c.nombre, c.apellido ?? ''].filter(Boolean).join(' ').trim();
}

function etiquetaCliente(c: Cliente): string {
  return `${nombreCliente(c)} · ${c.tipoDocumento} ${c.numeroDocumento}`;
}

function iniciales(c: Cliente): string {
  const partes = nombreCliente(c).split(/\s+/).filter(Boolean);
  return (partes[0]?.[0] ?? '?').toUpperCase() + (partes[1]?.[0] ?? '').toUpperCase();
}

type Props = {
  modo: ModoClienteVenta;
  onModo: (m: ModoClienteVenta) => void;
  cliente: Cliente | null;
  onCliente: (c: Cliente | null) => void;
  metodoPago: MetodoPago | null;
  tint: string;
  tintMuted: string;
  onPrimary: string;
};

/** Control segmentado de una opción del modo de cliente. */
function Segmento({
  label,
  icon,
  active,
  disabled,
  onPress,
  tint,
}: {
  label: string;
  icon: IconName;
  active: boolean;
  disabled?: boolean;
  onPress: () => void;
  tint: string;
}) {
  const c = Colors[useColorScheme() ?? 'light'];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.segment,
        active && [styles.segmentActive, { backgroundColor: c.card, borderColor: c.cardBorder }],
        disabled && { opacity: 0.4 },
      ]}>
      <MaterialIcons name={icon} size={16} color={active ? tint : c.textSecondary} />
      <Text
        style={[styles.segmentText, { color: active ? c.text : c.textSecondary, fontWeight: active ? '700' : '600' }]}
        numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ClienteVentaSection({
  modo,
  onModo,
  cliente,
  onCliente,
  metodoPago,
  tint,
  tintMuted,
  onPrimary,
}: Props) {
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];
  const credito = esMetodoPagoCredito(metodoPago?.codigo);

  const [busqueda, setBusqueda] = useState('');
  const debounced = useDebouncedValue(busqueda, 400);
  const clientesQ = useClientesBusquedaQuery(debounced, { minChars: 2 });
  const resultados = clientesQ.data?.clientes ?? [];

  const [nuevoOpen, setNuevoOpen] = useState(false);

  function setModo(next: ModoClienteVenta) {
    if (next === 'ninguno') onCliente(null);
    onModo(next);
    if (next !== 'existente') setBusqueda('');
  }

  return (
    <View style={[cardElevationShadow(), styles.card, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
      <View style={styles.header}>
        <IconTile icon="person-outline" size={32} />
        <Text style={[styles.sectionTitle, { color: c.text }]}>
          Cliente{credito ? ' (requerido para crédito)' : ''}
        </Text>
        {!credito ? <Badge label="Opcional" tone="neutral" /> : null}
      </View>

      <View style={[styles.segmented, { backgroundColor: c.background, borderColor: c.borderSubtle }]}>
        <Segmento
          label="Sin cliente"
          icon="person-off"
          active={modo === 'ninguno'}
          disabled={credito}
          onPress={() => setModo('ninguno')}
          tint={tint}
        />
        <Segmento
          label="Existente"
          icon="person-search"
          active={modo === 'existente'}
          onPress={() => setModo('existente')}
          tint={tint}
        />
        <Segmento
          label="Nuevo"
          icon="person-add"
          active={modo === 'nuevo'}
          onPress={() => {
            onCliente(null);
            setModo('nuevo');
            setNuevoOpen(true);
          }}
          tint={tint}
        />
      </View>

      {modo === 'existente' && !cliente ? (
        <View style={{ gap: Spacing.sm }}>
          <View style={[styles.searchBox, { backgroundColor: c.inputBackground, borderColor: c.inputBorder }]}>
            <MaterialIcons name="search" size={20} color={c.textMuted} />
            <TextInput
              style={[styles.search, { color: c.text }]}
              value={busqueda}
              onChangeText={setBusqueda}
              placeholder="Buscar cliente…"
              placeholderTextColor={c.textMuted}
              accessibilityLabel="Buscar cliente por nombre o documento"
              autoCorrect={false}
            />
            {clientesQ.isFetching ? <ActivityIndicator size="small" color={tint} /> : null}
          </View>
          <Text style={[styles.hint, { color: c.textMuted }]}>Nombre o documento (mínimo 2 caracteres)</Text>
          {resultados.length > 0 ? (
            <View style={[styles.results, { borderColor: c.borderSubtle }]}>
              {resultados.map((item, i) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.rowPick,
                    {
                      backgroundColor: pressed ? tintMuted : c.card,
                      borderTopColor: c.borderSubtle,
                      borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth,
                    },
                  ]}
                  onPress={() => onCliente(item)}>
                  <MaterialIcons name="person" size={18} color={c.textSecondary} />
                  <Text style={[styles.rowTitle, { color: c.text }]} numberOfLines={1}>
                    {etiquetaCliente(item)}
                  </Text>
                  <MaterialIcons name="add-circle-outline" size={20} color={tint} />
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {modo === 'nuevo' && !cliente ? (
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.linkNuevo,
            { borderColor: tint, backgroundColor: pressed ? tintMuted : 'transparent' },
          ]}
          onPress={() => setNuevoOpen(true)}>
          <MaterialIcons name="person-add" size={18} color={tint} />
          <Text style={[styles.linkNuevoText, { color: tint }]}>Abrir formulario de nuevo cliente</Text>
        </Pressable>
      ) : null}

      {cliente ? (
        <View style={[styles.resumen, { backgroundColor: tintMuted, borderColor: tint + '55' }]}>
          <View style={[styles.avatar, { backgroundColor: tint }]}>
            <Text style={[styles.avatarText, { color: onPrimary }]}>{iniciales(cliente)}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.resumenLabel, { color: c.textSecondary }]}>Cliente en la venta</Text>
            <Text style={[styles.resumenVal, { color: c.text }]} numberOfLines={2}>
              {etiquetaCliente(cliente)}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quitar cliente"
            onPress={() => onCliente(null)}
            hitSlop={8}
            style={styles.quitar}>
            <Text style={[styles.quitarText, { color: c.error }]}>Quitar cliente</Text>
          </Pressable>
        </View>
      ) : null}

      <NuevoClienteModal
        visible={nuevoOpen}
        tint={tint}
        onPrimary={onPrimary}
        onClose={() => setNuevoOpen(false)}
        onCreated={(cl) => {
          onCliente(cl);
          onModo('existente');
          setNuevoOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionTitle: { flex: 1, fontSize: 16, fontWeight: '700' },
  segmented: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: Radius.sm + 1,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 4,
  },
  segmentActive: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentText: { fontSize: 13, flexShrink: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    minHeight: TouchTarget + 4,
  },
  search: { flex: 1, fontSize: 15, paddingVertical: 10 },
  hint: { fontSize: 12, marginTop: -2 },
  results: { borderWidth: 1, borderRadius: Radius.md, overflow: 'hidden' },
  rowPick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: TouchTarget + 4,
    paddingHorizontal: 12,
  },
  rowTitle: { flex: 1, fontSize: 14, fontWeight: '600' },
  linkNuevo: {
    flexDirection: 'row',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    minHeight: TouchTarget + 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkNuevoText: { fontSize: 15, fontWeight: '700' },
  resumen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
  },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 15, fontWeight: '800' },
  resumenLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  resumenVal: { fontSize: 14, fontWeight: '700' },
  quitar: { paddingVertical: 6 },
  quitarText: { fontSize: 13, fontWeight: '700' },
});
