import { useBuscarProductosQuery } from '@/admin/sales/hooks/use-buscar-productos-query';
import { Colors, Radius, Spacing, TouchTarget, cardElevationShadow } from '@/constants/theme';
import { formatCurrency } from '@/core/format';
import type { Producto } from '@/core/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

type Props = {
  /** Abre el selector de cantidad del producto elegido. */
  onSeleccionar: (producto: Producto) => void;
  /** Abre el escáner de código de barras. */
  onEscanear?: () => void;
};

/**
 * Agregar productos escribiendo (nombre, código o código de barras) además de escanear.
 * Los resultados vienen de la búsqueda por parecido del backend.
 */
export function ProductoBuscador({ onSeleccionar, onEscanear }: Props) {
  const scheme = useColorScheme();
  const c = Colors[scheme ?? 'light'];
  const [texto, setTexto] = useState('');
  const buscado = useDebouncedValue(texto, 250);
  const q = useBuscarProductosQuery(buscado);
  const resultados = buscado.trim().length >= 2 ? (q.data ?? []) : [];

  const elegir = (p: Producto) => {
    onSeleccionar(p);
    setTexto('');
  };

  return (
    <View style={[cardElevationShadow(), styles.panel, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
      <View style={styles.fila}>
        <View style={[styles.inputBox, { backgroundColor: c.inputBackground, borderColor: c.inputBorder }]}>
          <MaterialIcons name="search" size={20} color={c.textMuted} />
          <TextInput
            value={texto}
            onChangeText={setTexto}
            placeholder="Nombre, código o código de barras"
            placeholderTextColor={c.textMuted}
            accessibilityLabel="Buscar producto"
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            onSubmitEditing={() => {
              if (resultados.length === 1) elegir(resultados[0]);
            }}
            style={[styles.input, { color: c.text }]}
          />
          {texto ? (
            <Pressable accessibilityLabel="Borrar búsqueda" onPress={() => setTexto('')} hitSlop={10}>
              <MaterialIcons name="close" size={18} color={c.textMuted} />
            </Pressable>
          ) : null}
        </View>
        {onEscanear ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Escanear código de barras"
            onPress={onEscanear}
            style={({ pressed }) => [styles.escanear, { backgroundColor: c.tint, opacity: pressed ? 0.8 : 1 }]}>
            <MaterialIcons name="qr-code-scanner" size={20} color={c.onPrimary} />
            <Text style={[styles.escanearTexto, { color: c.onPrimary }]}>Escanear</Text>
          </Pressable>
        ) : null}
      </View>

      {buscado.trim().length >= 2 ? (
        q.isFetching && resultados.length === 0 ? (
          <ActivityIndicator style={{ marginTop: Spacing.sm }} color={c.tint} />
        ) : resultados.length === 0 ? (
          <Text style={[styles.vacio, { color: c.textSecondary, backgroundColor: c.background }]}>
            No encontré productos parecidos. Prueba con otra palabra o el código.
          </Text>
        ) : (
          <View style={[styles.lista, { borderColor: c.borderSubtle }]}>
            {resultados.map((p, i) => (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`Agregar ${p.nombre}`}
                onPress={() => elegir(p)}
                style={({ pressed }) => [
                  styles.item,
                  {
                    borderTopColor: c.borderSubtle,
                    borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth,
                    backgroundColor: pressed ? c.tintMuted : c.card,
                  },
                ]}>
                <View style={[styles.thumb, { backgroundColor: c.tintMuted }]}>
                  <MaterialIcons name="inventory-2" size={18} color={c.tint} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.nombre, { color: c.text }]} numberOfLines={2}>
                    {p.nombre}
                  </Text>
                  {p.codigo ? <Text style={[styles.codigo, { color: c.textSecondary }]}>{p.codigo}</Text> : null}
                </View>
                <Text style={[styles.precio, { color: c.tint }]}>{formatCurrency(p.precioVenta)}</Text>
                <MaterialIcons name="add-circle" size={24} color={c.tint} />
              </Pressable>
            ))}
          </View>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: Radius.lg, padding: Spacing.md, gap: Spacing.md },
  fila: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    minHeight: TouchTarget + 4,
  },
  input: { flex: 1, fontSize: 15, paddingVertical: 10 },
  escanear: {
    minHeight: TouchTarget + 4,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  escanearTexto: { fontSize: 14, fontWeight: '700' },
  vacio: { fontSize: 13, lineHeight: 18, padding: Spacing.md, borderRadius: Radius.md, overflow: 'hidden', textAlign: 'center' },
  lista: { borderWidth: 1, borderRadius: Radius.md, overflow: 'hidden' },
  thumb: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: TouchTarget + 12,
  },
  nombre: { fontSize: 15, fontWeight: '600' },
  codigo: { fontSize: 12, marginTop: 2 },
  precio: { fontSize: 15, fontWeight: '700' },
});
