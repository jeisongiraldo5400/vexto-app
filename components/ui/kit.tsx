/**
 * Piezas visuales compartidas por las pantallas de gestión (clientes, separados,
 * créditos, pagos, devoluciones, perfil). Mantienen el estilo de gastos/reparaciones.
 */
import { MontoInput } from "@/components/ui/monto-input";
import {
  Colors,
  Radius,
  Spacing,
  TouchTarget,
  cardElevationShadow,
  type ThemeColors,
} from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTabBarSpace } from "@/hooks/use-tab-bar-space";
import { MaterialIcons } from "@expo/vector-icons";
import type { ComponentProps, ReactElement, ReactNode, Ref } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type RefreshControlProps,
  type ScrollViewInstance,
  type TextInputProps,
} from "react-native";

export function useThemeColors(): ThemeColors {
  return Colors[useColorScheme() ?? "light"];
}

export function Screen({
  children,
  scrollRef,
  refreshControl,
}: {
  children: ReactNode;
  scrollRef?: Ref<ScrollViewInstance>;
  /** `<RefreshControl>` para deslizar hacia abajo y recargar. */
  refreshControl?: ReactElement<RefreshControlProps>;
}) {
  const c = useThemeColors();
  const tabBarSpace = useTabBarSpace();
  return (
    <ScrollView
      ref={scrollRef}
      refreshControl={refreshControl}
      keyboardShouldPersistTaps="handled"
      // Respeta el encabezado y las zonas seguras (iOS) y sube el contenido sobre el teclado.
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      style={{ backgroundColor: c.background }}
      contentContainerStyle={{
        padding: Spacing.lg,
        // Que lo último no quede bajo la barra de pestañas flotante.
        paddingBottom: tabBarSpace + 8,
        gap: Spacing.md,
      }}
    >
      {children}
    </ScrollView>
  );
}

export function Title({
  children,
  subtitle,
}: {
  children: string;
  subtitle?: string;
}) {
  const c = useThemeColors();
  return (
    <View style={{ gap: 4, marginBottom: 2 }}>
      <Text
        accessibilityRole="header"
        style={{
          color: c.text,
          fontSize: 24,
          fontWeight: "800",
          letterSpacing: -0.6,
        }}
      >
        {children}
      </Text>
      {subtitle ? (
        <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 20 }}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function Heading({ children }: { children: string }) {
  const c = useThemeColors();
  return (
    <Text
      accessibilityRole="header"
      style={{
        color: c.textSecondary,
        fontSize: 13,
        fontWeight: "700",
        letterSpacing: 0.6,
        textTransform: "uppercase",
        marginTop: 12,
        marginLeft: 4,
      }}
    >
      {children}
    </Text>
  );
}

export function Line({
  children,
  tone = "text",
  bold = false,
}: {
  children: string;
  tone?: "text" | "secondary" | "error" | "success" | "warning";
  bold?: boolean;
}) {
  const c = useThemeColors();
  const color = {
    text: c.text,
    secondary: c.textSecondary,
    error: c.error,
    success: c.success,
    warning: c.warning,
  }[tone];
  return (
    <Text style={{ color, fontWeight: bold ? "700" : "400", fontSize: 15, lineHeight: 21 }}>
      {children}
    </Text>
  );
}

/** Tarjeta; si recibe `onPress` se comporta como fila navegable. */
export function Card({
  children,
  onPress,
  label,
}: {
  children: ReactNode;
  onPress?: () => void;
  label?: string;
}) {
  const c = useThemeColors();
  const base = {
    minHeight: TouchTarget,
    borderColor: c.cardBorder,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: 4,
  };
  if (!onPress)
    return (
      <View style={[cardElevationShadow(), base, { backgroundColor: c.card }]}>
        {children}
      </View>
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        cardElevationShadow(),
        base,
        { backgroundColor: pressed ? c.tintMuted : c.card, paddingRight: Spacing.lg + 18 },
      ]}
    >
      {children}
      {/* Indica que la tarjeta abre un detalle. */}
      <Text
        style={{
          position: "absolute",
          right: Spacing.md,
          top: 0,
          bottom: 0,
          textAlignVertical: "center",
          lineHeight: undefined,
          fontSize: 26,
          color: c.textMuted,
          alignSelf: "center",
        }}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        ›
      </Text>
    </Pressable>
  );
}

type Confirm = { title: string; message: string; confirmText?: string };

/**
 * Botón de acción. Con `confirm` pide confirmación (acciones destructivas o de
 * dinero) antes de ejecutar `onPress`.
 */
export function ActionButton({
  label,
  onPress,
  disabled = false,
  busy = false,
  confirm,
  variant = "outline",
  icon,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  confirm?: Confirm;
  /**
   * primary: acción principal (sólido). outline: secundaria (fondo suave, sin borde).
   * danger: destructiva (fondo rojo suave). ghost: solo texto (acciones menores).
   */
  variant?: "outline" | "primary" | "danger" | "ghost";
  icon?: ComponentProps<typeof MaterialIcons>["name"];
  /** Más bajo, para filas de acciones dentro de tarjetas. */
  compact?: boolean;
}) {
  const c = useThemeColors();
  const off = disabled || busy;
  const color =
    variant === "primary" ? c.onPrimary : variant === "danger" ? c.error : c.tint;
  const fondo = {
    primary: c.tint,
    outline: c.tintMuted,
    danger: c.error + "1A",
    ghost: "transparent",
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={off}
      onPress={() =>
        confirm
          ? Alert.alert(confirm.title, confirm.message, [
              { text: "Cancelar", style: "cancel" },
              {
                text: confirm.confirmText ?? "Confirmar",
                style: "destructive",
                onPress,
              },
            ])
          : onPress()
      }
      style={({ pressed }) => ({
        minHeight: compact ? 38 : 46,
        flexDirection: "row",
        gap: 6,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: compact ? 12 : 16,
        borderRadius: compact ? Radius.pill : Radius.md,
        backgroundColor: fondo,
        opacity: off ? 0.45 : pressed ? 0.75 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon ? <MaterialIcons name={icon} size={compact ? 17 : 19} color={color} /> : null}
          <Text style={{ color, fontWeight: "600", fontSize: compact ? 14 : 15 }}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChange,
  kind = "text",
  multiline = false,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  kind?: "text" | "money" | "int";
  multiline?: boolean;
} & Pick<
  TextInputProps,
  "keyboardType" | "autoCapitalize" | "secureTextEntry" | "editable"
>) {
  const c = useThemeColors();
  const props = {
    accessibilityLabel: label,
    placeholder: label,
    placeholderTextColor: c.textMuted,
    value,
    onChangeText: onChange,
    style: {
      minHeight: 48,
      color: c.text,
      fontSize: 16,
      borderWidth: 1,
      borderColor: c.inputBorder,
      backgroundColor: c.inputBackground,
      borderRadius: Radius.md,
      paddingHorizontal: 14,
      paddingVertical: 12,
      ...(multiline ? { minHeight: 88, textAlignVertical: "top" as const } : {}),
    },
  };
  return (
    <View style={{ gap: 6 }}>
      {/* Etiqueta visible: el texto de ejemplo desaparece al escribir. */}
      <Text
        style={{ color: c.textSecondary, fontSize: 13, fontWeight: "600" }}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {label}
      </Text>
      {kind === "text" ? (
        <TextInput {...props} {...rest} multiline={multiline} />
      ) : (
        <MontoInput {...props} integer={kind === "int"} />
      )}
    </View>
  );
}

/** Fila de opciones exclusivas (filtros de estado, tipo de documento…). */
export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const c = useThemeColors();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value || "all"}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={{
              minHeight: 36,
              justifyContent: "center",
              paddingHorizontal: 12,
              borderRadius: Radius.pill,
              borderWidth: 1,
              borderColor: active ? c.tint : c.cardBorder,
              backgroundColor: active ? c.tintMuted : c.card,
            }}
          >
            <Text style={{ color: c.text, fontWeight: active ? "700" : "500" }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Estado de carga/error/vacío de una consulta de lista o detalle. */
export function QueryState({
  isLoading,
  error,
  onRetry,
  empty,
}: {
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  empty?: string | false;
}) {
  const c = useThemeColors();
  if (error)
    return (
      <View
        style={{
          gap: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.md,
          backgroundColor: c.error + "14",
          borderWidth: 1,
          borderColor: c.error + "40",
        }}
      >
        <Text style={{ color: c.error, fontWeight: "600" }}>{error.message}</Text>
        <ActionButton label="Reintentar" onPress={onRetry} />
      </View>
    );
  if (isLoading) return <ActivityIndicator color={c.tint} style={{ marginVertical: 12 }} />;
  if (empty)
    return (
      <Text style={{ color: c.textSecondary, textAlign: "center", paddingVertical: Spacing.lg }}>
        {empty}
      </Text>
    );
  return null;
}

export function Pager({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (p: number) => void;
}) {
  const c = useThemeColors();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <Pressable
        accessibilityRole="button"
        disabled={page <= 1}
        onPress={() => onChange(page - 1)}
        style={{
          minHeight: TouchTarget,
          justifyContent: "center",
          paddingHorizontal: 16,
          borderRadius: Radius.pill,
          borderWidth: 1,
          borderColor: c.cardBorder,
          backgroundColor: c.card,
          opacity: page <= 1 ? 0.4 : 1,
        }}
      >
        <Text style={{ color: c.tint, fontWeight: "600" }}>Anterior</Text>
      </Pressable>
      <Text style={{ color: c.textSecondary, fontSize: 13 }}>{`Página ${page} de ${pages}`}</Text>
      <Pressable
        accessibilityRole="button"
        disabled={page >= pages}
        onPress={() => onChange(page + 1)}
        style={{
          minHeight: TouchTarget,
          justifyContent: "center",
          paddingHorizontal: 16,
          borderRadius: Radius.pill,
          borderWidth: 1,
          borderColor: c.cardBorder,
          backgroundColor: c.card,
          opacity: page >= pages ? 0.4 : 1,
        }}
      >
        <Text style={{ color: c.tint, fontWeight: "600" }}>Siguiente</Text>
      </Pressable>
    </View>
  );
}
