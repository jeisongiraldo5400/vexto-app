import { useSessionQueryEnabled } from "@/admin/auth/hooks/use-session-query-enabled";
import { HeaderAction } from "@/components/ui/header-action";
import { useAuthStore } from "@/admin/auth/store/auth-store";
import { ChoiceField } from "@/admin/repairs/choice-field";
import { apiFetch } from "@/core/http/api";
import { EmptyState, SectionCard } from "@/components/ui/design";
import {
  ActionButton,
  Field,
  QueryState,
  Screen,
  Title,
  useThemeColors,
} from "@/components/ui/kit";
import { newIdempotencyIntent, postIdempotent } from "@/core/http/idempotent";
import { canAccess } from "@/core/permissions";
import { toLocalYmd } from "@/core/utils/date";
import { formatMontoInput, parseMonto } from "@/core/utils/money";
import { Radius, Spacing } from "@/constants/theme";
import { MaterialIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Alert, TextInput, View, type ScrollViewInstance } from "react-native";

import { GastoCard } from "./components/gasto-card";
import { GastosPager } from "./components/gastos-pager";

type Expense = {
  id: string;
  concepto: string;
  monto: number;
  fecha: string;
  categoriaId?: string;
  metodoPagoId?: string;
  observaciones?: string;
};
export function ExpensesScreen() {
  const c = useThemeColors();
  const user = useAuthStore((s) => s.user);
  const empresa = useAuthStore((s) => s.empresaId);
  const can = (p: string) => canAccess(user, "finanzas", p);
  const sessionEnabled = useSessionQueryEnabled();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const q = useQuery({
    queryKey: ["gastos", empresa, page, search],
    queryFn: () =>
      apiFetch<{ gastos: Expense[]; total: number }>(
        `gastos?page=${page}&limit=20&busqueda=${encodeURIComponent(search)}`,
      ),
    enabled: sessionEnabled && can("gastos:ver"),
  });
  const categories = useQuery({
    queryKey: ["categorias-gasto", empresa],
    queryFn: () =>
      apiFetch<{ categorias: { id: string; nombre: string }[] }>(
        "categorias-gasto?page=1&limit=100",
      ),
    enabled: sessionEnabled && (can("gastos:crear") || can("gastos:editar")),
  });
  const methods = useQuery({
    queryKey: ["expense-methods", empresa],
    queryFn: () => apiFetch<{ id: string; nombre: string }[]>("metodos-pago"),
    enabled: sessionEnabled && (can("gastos:crear") || can("gastos:editar")),
  });
  const [editing, setEditing] = useState<Expense | null | undefined>(undefined);
  const [concept, setConcept] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState("");
  const [method, setMethod] = useState("");
  const [notes, setNotes] = useState("");
  const pending = useRef(false);
  const createIntent = useRef("");
  const scroll = useRef<ScrollViewInstance>(null);
  const [busy, setBusy] = useState(false);
  const open = (e: Expense | null) => {
    if (!e) createIntent.current = newIdempotencyIntent();
    setEditing(e);
    setConcept(e?.concepto ?? "");
    setAmount(e ? formatMontoInput(Number(e.monto)) : "");
    setDate(e?.fecha?.slice(0, 10) ?? toLocalYmd());
    setCategory(e?.categoriaId ?? "");
    setMethod(e?.metodoPagoId ?? "");
    setNotes(e?.observaciones ?? "");
    // El formulario se muestra arriba de la lista: llevarlo a la vista.
    scroll.current?.scrollTo({ y: 0, animated: true });
  };
  const run = async (fn: () => Promise<unknown>) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await fn();
      const { data } = await q.refetch();
      setEditing(undefined);
      // Si se borró el último ítem de la página, volver a la anterior.
      if (page > 1 && data && data.gastos.length === 0) setPage(page - 1);
    } catch (e) {
      Alert.alert(
        "No se pudo guardar",
        e instanceof Error ? e.message : "Reintenta",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const guardar = () => {
    const monto = parseMonto(amount);
    if (
      !concept.trim() ||
      !Number.isFinite(monto) ||
      monto <= 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      Alert.alert("Revisa concepto, monto y fecha");
      return;
    }
    const body = {
      concepto: concept.trim(),
      monto,
      fecha: date,
      categoriaId: category || undefined,
      metodoPagoId: method || undefined,
      observaciones: notes || undefined,
    };
    void run(() =>
      editing
        ? apiFetch(`gastos/${editing.id}`, {
            method: "PUT",
            body,
          })
        : postIdempotent("gastos", body, createIntent.current),
    );
  };
  const eliminar = (e: Expense) =>
    Alert.alert("Eliminar gasto", e.concepto, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () =>
          void run(() => apiFetch(`gastos/${e.id}`, { method: "DELETE" })),
      },
    ]);
  const categoriaNombre = (id?: string) =>
    categories.data?.categorias.find((x) => x.id === id)?.nombre;
  const metodoNombre = (id?: string) =>
    methods.data?.find((x) => x.id === id)?.nombre;
  const lista = q.data?.gastos ?? [];

  return (
    <Screen scrollRef={scroll}>
      <Title subtitle="Registra y consulta los gastos de la empresa.">
        Gastos
      </Title>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.sm,
          minHeight: 48,
          paddingHorizontal: 14,
          borderRadius: Radius.md,
          borderWidth: 1,
          borderColor: c.inputBorder,
          backgroundColor: c.inputBackground,
        }}
      >
        <MaterialIcons name="search" size={20} color={c.textMuted} />
        <TextInput
          placeholder="Buscar"
          accessibilityLabel="Buscar"
          placeholderTextColor={c.textMuted}
          value={search}
          onChangeText={(v) => {
            setSearch(v);
            setPage(1);
          }}
          style={{ flex: 1, color: c.text, fontSize: 16, paddingVertical: 12 }}
        />
      </View>
      {can("gastos:crear") && (
        <HeaderAction label="Nuevo gasto" onPress={() => !busy && open(null)} />
      )}
      {editing !== undefined &&
        can(editing ? "gastos:editar" : "gastos:crear") && (
          <SectionCard
            title={`${editing ? "Editar" : "Nuevo"} gasto`}
            icon={editing ? "edit" : "add-circle-outline"}
          >
            <Field label="Concepto" value={concept} onChange={setConcept} />
            <Field
              label="Monto"
              kind="money"
              value={amount}
              onChange={setAmount}
            />
            <Field label="Fecha AAAA-MM-DD" value={date} onChange={setDate} />
            <ChoiceField
              label="Categoría"
              value={category}
              onChange={setCategory}
              options={categories.data?.categorias ?? []}
            />
            <ChoiceField
              label="Método de pago"
              value={method}
              onChange={setMethod}
              options={methods.data ?? []}
            />
            <Field
              label="Observaciones"
              value={notes}
              onChange={setNotes}
              multiline
            />
            <ActionButton
              label="Guardar"
              variant="primary"
              onPress={guardar}
              disabled={busy}
            />
            <ActionButton
              label="Cancelar"
              onPress={() => setEditing(undefined)}
              disabled={busy}
            />
          </SectionCard>
        )}
      <QueryState
        isLoading={q.isLoading}
        error={q.isError ? q.error : null}
        onRetry={() => void q.refetch()}
      />
      {q.isSuccess && lista.length === 0 ? (
        <EmptyState
          icon="receipt-long"
          title="No hay gastos"
          subtitle={search ? "Prueba con otra búsqueda." : undefined}
        />
      ) : null}
      {lista.map((e) => (
        <GastoCard
          key={e.id}
          concepto={e.concepto}
          monto={Number(e.monto)}
          fecha={e.fecha?.slice(0, 10)}
          categoria={categoriaNombre(e.categoriaId)}
          metodo={metodoNombre(e.metodoPagoId)}
          observaciones={e.observaciones}
          busy={busy}
          onEditar={can("gastos:editar") ? () => open(e) : undefined}
          onEliminar={can("gastos:eliminar") ? () => eliminar(e) : undefined}
        />
      ))}
      <GastosPager
        page={page}
        hasNext={page * 20 < (q.data?.total ?? 0)}
        busy={busy}
        onChange={setPage}
      />
    </Screen>
  );
}
