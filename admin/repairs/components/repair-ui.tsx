import type { RepairDetail, RepairResources } from "@/admin/repairs/adapters";
import type { RepairRun } from "@/admin/repairs/hooks";
import { MontoInput } from "@/components/ui/monto-input";
import { Colors, Radius } from "@/constants/theme";
import { createContext, useContext, type ReactNode } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";

export type Can = (permission: string, module?: string) => boolean;
type Confirm = { title: string; message: string };

/** Estado compartido por las secciones del detalle de reparación. */
export type RepairDetailCtx = {
  id: string;
  c: (typeof Colors)[keyof typeof Colors];
  can: Can;
  busy: boolean;
  run: RepairRun;
};
const Ctx = createContext<RepairDetailCtx | null>(null);
export const RepairDetailProvider = Ctx.Provider;
export function useRepairDetailCtx() {
  const value = useContext(Ctx);
  if (!value) throw new Error("RepairDetailProvider ausente");
  return value;
}

/** Props comunes de las secciones que dependen de la orden cargada. */
export type SectionProps = {
  order: RepairDetail;
  closed: boolean;
  resources?: RepairResources;
};

export function RText({
  children,
  tone = "text",
  bold = false,
}: {
  children: string;
  tone?: "text" | "secondary" | "error" | "success";
  bold?: boolean;
}) {
  const { c } = useRepairDetailCtx();
  const color = {
    text: c.text,
    secondary: c.textSecondary,
    error: c.error,
    success: c.success,
  }[tone];
  return (
    <Text
      style={{
        color,
        fontSize: 15,
        lineHeight: 21,
        fontWeight: bold ? "700" : "400",
      }}
    >
      {children}
    </Text>
  );
}

/** Subtítulo pequeño dentro de una sección (p. ej. "Nuevo pago"). */
export function RSubheading({ children }: { children: string }) {
  const { c } = useRepairDetailCtx();
  return (
    <Text
      style={{
        color: c.textSecondary,
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 0.6,
        textTransform: "uppercase",
        marginTop: 4,
      }}
    >
      {children}
    </Text>
  );
}

/** Bloque agrupado (fila de una lista dentro de una sección). */
export function RItem({ children }: { children: ReactNode }) {
  const { c } = useRepairDetailCtx();
  return (
    <View
      style={{
        gap: 8,
        padding: 12,
        borderRadius: Radius.md,
        backgroundColor: c.background,
        borderWidth: 1,
        borderColor: c.borderSubtle,
      }}
    >
      {children}
    </View>
  );
}

export function RField({
  label,
  value,
  onChange,
  kind = "text",
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  kind?: "text" | "money" | "int";
  multiline?: boolean;
}) {
  const { c } = useRepairDetailCtx();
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
      <Text
        style={{ color: c.textSecondary, fontSize: 13, fontWeight: "600" }}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {label}
      </Text>
      {kind === "text" ? (
        <TextInput {...props} multiline={multiline} />
      ) : (
        <MontoInput {...props} integer={kind === "int"} />
      )}
    </View>
  );
}

/** Botón de acción: pasa por `run` (bloqueo + invalidación) y confirma si se pide. */
export function RButton({
  label,
  action,
  disabled = false,
  confirm,
  variant = "outline",
}: {
  label: string;
  action: () => Promise<unknown>;
  disabled?: boolean;
  confirm?: Confirm;
  variant?: "primary" | "outline" | "danger";
}) {
  const { c, busy, run } = useRepairDetailCtx();
  const off = busy || disabled;
  const fg =
    variant === "primary" ? c.onPrimary : variant === "danger" ? c.error : c.tint;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={off}
      onPress={() =>
        confirm
          ? Alert.alert(confirm.title, confirm.message, [
              { text: "Cancelar", style: "cancel" },
              {
                text: "Confirmar",
                style: "destructive",
                onPress: () => void run(action),
              },
            ])
          : void run(action)
      }
      style={({ pressed }) => ({
        minHeight: 48,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 16,
        borderRadius: Radius.md,
        borderWidth: variant === "primary" ? 0 : 1.5,
        borderColor: variant === "danger" ? c.error : c.tint,
        backgroundColor:
          variant === "primary" ? c.tint : pressed ? c.tintMuted : "transparent",
        opacity: off ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      <Text style={{ color: fg, fontWeight: "700", fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}
