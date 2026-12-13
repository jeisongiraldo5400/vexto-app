import { useAuthStore } from '@/admin/auth/store/auth-store';
import { HeroCard, HeroLine, InfoRow, SectionCard, Divider } from '@/components/ui/design';
import { Line, useThemeColors } from '@/components/ui/kit';
import { Radius, Spacing } from '@/constants/theme';
import { formatCurrency, formatNumber } from '@/core/format';
import { canAccess } from '@/core/permissions';
import { MaterialIcons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ProductoCatalogo } from '../adapters/products.adapter';
import { stockEstado } from '../adapters/stock-estado';
import { ProductPhotosSection } from './product-photos-section';

/** Ficha del producto (tocado en la lista o encontrado con el escáner). */
export function ProductDetailModal({
  producto: p,
  almacenNombre,
  disponible,
  stockNota,
  onClose,
}: {
  producto: ProductoCatalogo | null;
  almacenNombre?: string;
  /** `undefined`: stock no disponible (sin almacén, cargando o con error). */
  disponible?: number;
  stockNota: string;
  onClose: () => void;
}) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  // Foto: el backend exige `productos:editar` para subir, borrar o reordenar.
  const puedeEditarFotos = canAccess(user, 'inventario', 'productos:editar');
  const estado = p && disponible !== undefined ? stockEstado(disponible, p.stockMinimo) : null;
  return (
    <Modal visible={!!p} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {p ? (
        <View style={{ flex: 1, backgroundColor: c.background }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: Spacing.lg,
              paddingTop: Spacing.lg,
              paddingBottom: Spacing.sm,
            }}>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: '800' }}>Detalle del producto</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar detalle"
              onPress={onClose}
              hitSlop={8}
              style={{
                width: 36,
                height: 36,
                borderRadius: Radius.pill,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: c.card,
                borderWidth: 1,
                borderColor: c.cardBorder,
              }}>
              <MaterialIcons name="close" size={20} color={c.text} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={{ padding: Spacing.lg, gap: Spacing.md, paddingBottom: insets.bottom + Spacing.xl }}>
            <HeroCard eyebrow="Precio de venta" title={p.nombre} amount={formatCurrency(p.precioVenta)} badge={estado?.corto}>
              {p.codigo ? <HeroLine icon="tag">{`Código ${p.codigo}`}</HeroLine> : null}
              {p.codigoBarras ? <HeroLine icon="qr-code-2">{`Código de barras ${p.codigoBarras}`}</HeroLine> : null}
            </HeroCard>

            <ProductPhotosSection key={p.id} productoId={p.id} canEdit={puedeEditarFotos} />

            <SectionCard title="Inventario" icon="warehouse">
              {estado && disponible !== undefined ? (
                <>
                  {almacenNombre ? <InfoRow label="Almacén" value={almacenNombre} /> : null}
                  <InfoRow label="Disponible" value={`${formatNumber(disponible)} unid.`} tone={estado.tone} big />
                  <InfoRow label="Estado" value={estado.corto} tone={estado.tone} />
                  {p.stockMinimo != null && p.stockMinimo > 0 ? (
                    <InfoRow label="Stock mínimo" value={formatNumber(p.stockMinimo)} />
                  ) : null}
                </>
              ) : (
                <Line tone="secondary">{stockNota}</Line>
              )}
            </SectionCard>

            <SectionCard title="Información" icon="info-outline">
              <InfoRow label="Código" value={p.codigo || '—'} />
              <Divider />
              <InfoRow label="Código de barras" value={p.codigoBarras || '—'} />
              {p.unidadMedida ? (
                <>
                  <Divider />
                  <InfoRow label="Unidad" value={`${p.unidadMedida.nombre} (${p.unidadMedida.abreviatura})`} />
                </>
              ) : null}
              {p.categoria?.nombre ? (
                <>
                  <Divider />
                  <InfoRow label="Categoría" value={p.categoria.nombre} />
                </>
              ) : null}
              {p.descripcion ? (
                <>
                  <Divider />
                  <Line tone="secondary">{p.descripcion}</Line>
                </>
              ) : null}
            </SectionCard>
          </ScrollView>
        </View>
      ) : null}
    </Modal>
  );
}
