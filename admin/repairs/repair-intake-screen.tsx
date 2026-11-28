import { NuevoClienteModal } from "@/admin/sales/components/nuevo-cliente-modal";
import { useAuthStore } from "@/admin/auth/store/auth-store";
import { ChoiceField } from "./choice-field";
import { useRepairResourcesQuery } from "./hooks";
import { apiFetch } from "@/core/http/api";
import { postIdempotent } from "@/core/http/idempotent";
import { canAccess } from "@/core/permissions";
import { SectionCard } from "@/components/ui/design";
import { ActionButton, Title } from "@/components/ui/kit";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { MaterialIcons } from "@expo/vector-icons";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useQueryClient } from "@tanstack/react-query";
import { type Href, useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

const PRIORIDADES = [
  { id: "NORMAL", nombre: "Normal" },
  { id: "HIGH", nombre: "Alta" },
  { id: "URGENT", nombre: "Urgente" },
];

export function RepairIntakeScreen() {
  const c = Colors[useColorScheme() ?? "light"];
  const user = useAuthStore((s) => s.user);
  const router = useRouter();
  const qc = useQueryClient();
  const q = useRepairResourcesQuery(
    canAccess(user, "reparaciones", "reparaciones:crear"),
  );
  const [client, setClient] = useState("");
  const [device, setDevice] = useState("");
  const [type, setType] = useState("");
  const [serial, setSerial] = useState("");
  const [issue, setIssue] = useState("");
  const [priority, setPriority] = useState("NORMAL");
  const [newClient, setNewClient] = useState(false);
  const [checklist, setChecklist] = useState(
    ["Carcasa", "Encendido", "Puertos", "Accesorios"].map((label) => ({
      label,
      result: "NOT_TESTED",
    })),
  );
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      Alert.alert(
        "No se pudo recibir",
        e instanceof Error ? e.message : "Reintenta",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const inputStyle = {
    minHeight: 48,
    color: c.text,
    fontSize: 16,
    borderWidth: 1,
    borderColor: c.inputBorder,
    backgroundColor: c.inputBackground,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  };
  if (q.isLoading)
    return (
      <View style={{ flex: 1, backgroundColor: c.background, paddingTop: 48 }}>
        <ActivityIndicator color={c.tint} size="large" />
      </View>
    );
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      style={{ backgroundColor: c.background }}
      contentContainerStyle={{ padding: Spacing.lg, gap: Spacing.md, paddingBottom: 110 }}
    >
      <Title subtitle="Registra el equipo del cliente y su estado al recibirlo.">
        Recibir equipo
      </Title>
      {q.isError && (
        <Pressable
          accessibilityRole="button"
          onPress={() => void q.refetch()}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            padding: Spacing.md,
            borderRadius: Radius.md,
            backgroundColor: c.error + "1F",
          }}
        >
          <MaterialIcons name="error-outline" size={20} color={c.error} />
          <Text style={{ color: c.error, fontWeight: "600", flex: 1 }}>
            No se cargaron catálogos. Reintentar
          </Text>
        </Pressable>
      )}
      <SectionCard
        title="Cliente y equipo"
        icon="person"
        right={
          canAccess(user, "clientes", "clientes:crear") ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setNewClient(true)}
              style={{ flexDirection: "row", alignItems: "center", gap: 2 }}
            >
              <MaterialIcons name="person-add" size={18} color={c.tint} />
              <Text style={{ color: c.tint, fontWeight: "700" }}>Nuevo cliente</Text>
            </Pressable>
          ) : undefined
        }
      >
        <ChoiceField
          label="Cliente"
          value={client}
          onChange={(v) => {
            setClient(v);
            setDevice("");
          }}
          options={q.data?.clientes ?? []}
        />
        <ChoiceField
          label="Equipo"
          value={device}
          onChange={setDevice}
          options={(q.data?.equipos ?? [])
            .filter((d) => d.customer_id === client)
            .map((d) => ({
              id: d.id,
              nombre: d.imei ?? d.serial_number ?? d.id,
            }))}
        />
        {canAccess(user, "reparaciones", "equipos:crear") && (
          <>
            <ChoiceField
              label="Tipo para equipo nuevo"
              value={type}
              onChange={setType}
              options={q.data?.tipos ?? []}
            />
            <TextInput
              placeholder="IMEI / serial"
              placeholderTextColor={c.textSecondary}
              value={serial}
              onChangeText={setSerial}
              style={inputStyle}
            />
            <Pressable
              accessibilityRole="button"
              style={{
                minHeight: 48,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                borderRadius: Radius.md,
                borderWidth: 1.5,
                borderColor: c.tint,
                opacity: busy || !client || !type ? 0.5 : 1,
              }}
              disabled={busy || !client || !type}
              onPress={() =>
                void run(async () => {
                  const d = await apiFetch<{ id: string }>("equipos", {
                    method: "POST",
                    body: {
                      customerId: client,
                      deviceTypeId: type,
                      serialNumber: serial || undefined,
                    },
                  });
                  setDevice(d.id);
                  await q.refetch();
                })
              }
            >
              <MaterialIcons name="add-circle-outline" size={18} color={c.tint} />
              <Text style={{ color: c.tint, fontWeight: "700" }}>Registrar equipo</Text>
            </Pressable>
          </>
        )}
      </SectionCard>
      <SectionCard title="Problema reportado" icon="report-problem">
        <ChoiceField
          label="Prioridad"
          value={priority}
          onChange={setPriority}
          options={PRIORIDADES}
        />
        <TextInput
          placeholder="Problema reportado"
          placeholderTextColor={c.textSecondary}
          multiline
          value={issue}
          onChangeText={setIssue}
          style={{ ...inputStyle, minHeight: 96, textAlignVertical: "top" }}
        />
      </SectionCard>
      <SectionCard title="Checklist de recepción" icon="fact-check">
        {checklist.map((item, index) => (
          <ChoiceField
            key={item.label}
            label={item.label}
            value={item.result}
            onChange={(value) =>
              setChecklist(
                checklist.map((c, i) =>
                  i === index ? { ...c, result: value } : c,
                ),
              )
            }
            options={[
              { id: "OK", nombre: "Correcto" },
              { id: "DAMAGED", nombre: "Dañado" },
              { id: "NOT_TESTED", nombre: "No probado" },
              { id: "NOT_APPLICABLE", nombre: "No aplica" },
            ]}
          />
        ))}
      </SectionCard>
      <ActionButton
        variant="primary"
        label={busy ? "Guardando…" : "Recibir equipo"}
        disabled={busy || !client || !device || !issue.trim()}
        onPress={() =>
          void run(async () => {
            const order = await postIdempotent<{ id: string }>("reparaciones", {
              customerId: client,
              deviceId: device,
              reportedIssue: issue,
              priority,
              checklist,
            });
            await qc.invalidateQueries({ queryKey: ["reparaciones"] });
            router.replace(`/(app)/reparacion/${order.id}` as Href);
          })
        }
      />
      <NuevoClienteModal
        visible={newClient}
        tint={c.tint}
        onPrimary={c.onPrimary}
        onClose={() => setNewClient(false)}
        onCreated={(client) => {
          setClient(client.id);
          setNewClient(false);
          void q.refetch();
        }}
      />
    </ScrollView>
  );
}
