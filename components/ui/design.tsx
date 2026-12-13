/**
 * Piezas de diseño de alto nivel (resumen, secciones, filas de lista, insignias). Úsalas en
 * las pantallas de detalle y listados para que toda la app tenga el mismo aspecto.
 */
import { Colors, Radius, Spacing, TouchTarget, cardElevationShadow } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

export type IconName = ComponentProps<typeof MaterialIcons>['name'];
export type Tone = 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'brand';

function useC() {
  return Colors[useColorScheme() ?? 'light'];
}

/** Color de cada tono (texto/icono) y su fondo suave. */
export function useTone(tone: Tone): { fg: string; bg: string } {
  const c = useC();
  const fg = {
    success: c.success,
    warning: c.warning,
    error: c.error,
    info: '#2563EB',
    neutral: c.textSecondary,
    brand: c.tint,
  }[tone];
  return { fg, bg: tone === 'brand' ? c.tintMuted : fg + '1F' };
}

/** Insignia de estado (Pagada, Anulada, Pendiente…). */
export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const t = useTone(tone);
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: t.bg,
        borderRadius: Radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 4,
      }}>
      <Text style={{ color: t.fg, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

/** Icono dentro de un cuadro redondeado de color suave. */
export function IconTile({ icon, tone = 'brand', size = 40 }: { icon: IconName; tone?: Tone; size?: number }) {
  const t = useTone(tone);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: t.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <MaterialIcons name={icon} size={Math.round(size * 0.52)} color={t.fg} />
    </View>
  );
}

/**
 * Tarjeta principal de un detalle, con el color de la marca: un dato destacado (p. ej. el
 * total), un título y datos secundarios debajo.
 */
export function HeroCard({
  eyebrow,
  title,
  amount,
  badge,
  children,
  tone = 'brand',
}: {
  eyebrow?: string;
  title: string;
  amount?: string;
  /** Una o varias insignias (p. ej. estado y "Caja principal"). */
  badge?: string | string[];
  children?: ReactNode;
  /** `error` para registros anulados. */
  tone?: 'brand' | 'error';
}) {
  const c = useC();
  const bg = tone === 'error' ? c.error : c.tint;
  const badges = (Array.isArray(badge) ? badge : [badge]).filter((b): b is string => !!b);
  return (
    <View style={[cardElevationShadow(), { backgroundColor: bg, borderRadius: Radius.xl, padding: Spacing.lg + 2, gap: 6 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        {eyebrow ? (
          <Text style={{ color: c.onPrimary, opacity: 0.8, fontSize: 13, fontWeight: '600' }}>{eyebrow}</Text>
        ) : (
          <View />
        )}
        {badges.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6, flexShrink: 1 }}>
            {badges.map((b) => (
              <View key={b} style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
                <Text style={{ color: c.onPrimary, fontSize: 12, fontWeight: '800' }}>{b}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <Text style={{ color: c.onPrimary, fontSize: 18, fontWeight: '700' }}>{title}</Text>
      {amount ? (
        <Text style={{ color: c.onPrimary, fontSize: 34, fontWeight: '800', letterSpacing: -0.8 }}>{amount}</Text>
      ) : null}
      {children ? <View style={{ gap: 4, marginTop: 4 }}>{children}</View> : null}
    </View>
  );
}

/** Línea de texto clara para usar dentro de `HeroCard`. */
export function HeroLine({ icon, children }: { icon?: IconName; children: string }) {
  const c = useC();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {icon ? <MaterialIcons name={icon} size={15} color={c.onPrimary} style={{ opacity: 0.85 }} /> : null}
      <Text style={{ color: c.onPrimary, opacity: 0.92, fontSize: 14 }}>{children}</Text>
    </View>
  );
}

/** Tarjeta con título e icono para agrupar información. */
export function SectionCard({
  title,
  icon,
  right,
  children,
}: {
  title: string;
  icon?: IconName;
  right?: ReactNode;
  children: ReactNode;
}) {
  const c = useC();
  return (
    <View
      style={[
        cardElevationShadow(),
        {
          backgroundColor: c.card,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: c.cardBorder,
          padding: Spacing.lg,
          gap: Spacing.md,
        },
      ]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {icon ? <IconTile icon={icon} size={32} /> : null}
        <Text style={{ flex: 1, color: c.text, fontSize: 16, fontWeight: '700' }}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

/** Fila "etiqueta ........ valor". */
export function InfoRow({
  label,
  value,
  bold = false,
  tone,
  big = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
  tone?: Tone;
  big?: boolean;
}) {
  const c = useC();
  const t = useTone(tone ?? 'neutral');
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
      <Text style={{ color: c.textSecondary, fontSize: big ? 16 : 14, fontWeight: bold ? '700' : '500' }}>{label}</Text>
      <Text
        style={{
          flexShrink: 1,
          textAlign: 'right',
          color: tone ? t.fg : c.text,
          fontSize: big ? 20 : 15,
          fontWeight: bold || big ? '800' : '600',
        }}>
        {value}
      </Text>
    </View>
  );
}

export function Divider() {
  const c = useC();
  return <View style={{ height: 1, backgroundColor: c.borderSubtle }} />;
}

/**
 * Fila de un listado como tarjeta: icono, título, subtítulo, monto a la derecha e insignia.
 * Con `onPress` se puede tocar para abrir el detalle.
 */
export function ListCard({
  icon,
  tone = 'brand',
  title,
  subtitle,
  meta,
  amount,
  badge,
  badgeTone,
  extraBadge,
  onPress,
  label,
  selected,
  leading,
}: {
  icon?: IconName;
  tone?: Tone;
  title: string;
  subtitle?: string;
  meta?: string;
  amount?: string;
  badge?: string;
  badgeTone?: Tone;
  /** Segundo estado bajo el primero (p. ej. "Devuelta" junto a "Pagada"). */
  extraBadge?: { label: string; tone: Tone };
  onPress?: () => void;
  label?: string;
  /** Opción seleccionable: muestra un radio en lugar de la flecha de detalle. */
  selected?: boolean;
  /** Reemplaza el ícono (p. ej. la foto del producto). */
  leading?: ReactNode;
}) {
  const selectable = selected !== undefined;
  const c = useC();
  const body = (
    <>
      {leading ?? (icon ? <IconTile icon={icon} tone={tone} size={42} /> : null)}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ color: c.textSecondary, fontSize: 13 }} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
        {meta ? (
          <Text style={{ color: c.textMuted, fontSize: 12 }} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 6 }}>
        {amount ? <Text style={{ color: c.text, fontSize: 16, fontWeight: '800' }}>{amount}</Text> : null}
        {badge ? <Badge label={badge} tone={badgeTone} /> : null}
        {extraBadge ? <Badge label={extraBadge.label} tone={extraBadge.tone} /> : null}
      </View>
      {selectable ? (
        <MaterialIcons
          name={selected ? 'radio-button-checked' : 'radio-button-unchecked'}
          size={22}
          color={selected ? c.tint : c.textMuted}
        />
      ) : onPress ? (
        <MaterialIcons name="chevron-right" size={22} color={c.textMuted} />
      ) : null}
    </>
  );
  const style = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    minHeight: TouchTarget + 20,
    padding: Spacing.md + 2,
    borderRadius: Radius.lg,
    borderWidth: selected ? 2 : 1,
    borderColor: selected ? c.tint : c.cardBorder,
  };
  if (!onPress) return <View style={[cardElevationShadow(), style, { backgroundColor: c.card }]}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={selectable ? { selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => [cardElevationShadow(), style, { backgroundColor: pressed ? c.tintMuted : c.card }]}>
      {body}
    </Pressable>
  );
}

/** Estado vacío con icono. */
export function EmptyState({ icon, title, subtitle }: { icon: IconName; title: string; subtitle?: string }) {
  const c = useC();
  return (
    <View style={{ alignItems: 'center', paddingVertical: Spacing.xl, gap: 8 }}>
      <IconTile icon={icon} tone="neutral" size={56} />
      <Text style={{ color: c.text, fontSize: 16, fontWeight: '700', textAlign: 'center' }}>{title}</Text>
      {subtitle ? <Text style={{ color: c.textSecondary, fontSize: 14, textAlign: 'center' }}>{subtitle}</Text> : null}
    </View>
  );
}
