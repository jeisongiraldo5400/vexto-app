import { ListCard } from '@/components/ui/design';
import { Radius } from '@/constants/theme';
import { Image } from 'expo-image';
import { formatCurrency } from '@/core/format';
import { memo } from 'react';

import type { ProductoCatalogo } from '../adapters/products.adapter';
import { stockEstado } from '../adapters/stock-estado';

/** "Cód. X · Barras Y" para filas y detalle. */
export function codigosDe(p: ProductoCatalogo): string {
  const partes = [p.codigo ? `Cód. ${p.codigo}` : null, p.codigoBarras ? `Barras ${p.codigoBarras}` : null];
  return partes.filter(Boolean).join(' · ') || 'Sin código';
}

/** Fila del catálogo: nombre, códigos, precio y estado del stock (si hay almacén). */
export const ProductRow = memo(function ProductRow({
  producto: p,
  disponible,
  onPress,
}: {
  producto: ProductoCatalogo;
  /** `undefined`: sin stock que mostrar (sin almacén, cargando o con error). */
  disponible?: number;
  onPress: (p: ProductoCatalogo) => void;
}) {
  const estado = disponible === undefined ? null : stockEstado(disponible, p.stockMinimo);
  const meta = [p.unidadMedida?.nombre ?? p.unidadMedida?.abreviatura, p.categoria?.nombre]
    .filter(Boolean)
    .join(' · ');
  const precio = formatCurrency(p.precioVenta);
  return (
    <ListCard
      icon="inventory-2"
      leading={
        p.imagenUrl ? (
          <Image
            source={{ uri: p.imagenUrl }}
            accessibilityLabel={`Foto de ${p.nombre}`}
            style={{ width: 42, height: 42, borderRadius: Radius.sm, backgroundColor: '#fff' }}
            contentFit="contain"
          />
        ) : undefined
      }
      tone={estado?.tone === 'error' ? 'neutral' : 'brand'}
      title={p.nombre}
      subtitle={codigosDe(p)}
      meta={meta || undefined}
      amount={precio}
      badge={estado?.label}
      badgeTone={estado?.tone}
      label={`${p.nombre}, ${precio}${estado ? `, ${estado.label}` : ''}. Ver detalle`}
      onPress={() => onPress(p)}
    />
  );
});
