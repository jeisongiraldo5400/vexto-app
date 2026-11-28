import type { PhotoState } from "@/admin/repairs/hooks";
import { SectionCard } from "@/components/ui/design";
import { Radius } from "@/constants/theme";
import { MaterialIcons } from "@expo/vector-icons";
import { Image, Pressable, Switch, Text, View } from "react-native";
import {
  RText,
  useRepairDetailCtx,
  type SectionProps,
} from "./repair-ui";
import { miscLabel } from "./repair-status";

/** Evidencias: captura (con visibilidad) y visualización de fotos. */
export function PhotosSection({
  order: o,
  closed,
  photos,
}: Omit<SectionProps, "resources"> & { photos: PhotoState }) {
  const { c, can, busy } = useRepairDetailCtx();
  const fotos = o.fotos ?? [];
  const editable = can("reparaciones:editar") && !closed;
  return (
    <SectionCard title="Evidencias" icon="photo-library">
      {fotos.length === 0 && !editable ? (
        <RText tone="secondary">Sin fotos registradas.</RText>
      ) : null}
      {editable && (
        <>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              minHeight: 44,
            }}
          >
            <RText>Publicar foto para cliente</RText>
            <Switch
              accessibilityLabel="Publicar foto para cliente"
              value={photos.publicPhoto}
              onValueChange={photos.setPublicPhoto}
              trackColor={{ true: c.tint, false: c.border }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => photos.setCamera(true)}
            style={{
              minHeight: 48,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              borderRadius: Radius.md,
              borderWidth: 1.5,
              borderStyle: "dashed",
              borderColor: c.tint,
              opacity: busy ? 0.5 : 1,
            }}
          >
            <MaterialIcons name="photo-camera" size={20} color={c.tint} />
            <Text style={{ color: c.tint, fontWeight: "700", fontSize: 15 }}>Tomar foto</Text>
          </Pressable>
        </>
      )}
      {fotos.map((f) => (
        <View key={f.id}>
          {/* Lectura: no pasa por run() para no invalidar queries. */}
          <Pressable
            accessibilityRole="button"
            disabled={photos.photoLoading !== null}
            onPress={() => photos.viewPhoto(f.id)}
            style={{
              minHeight: 48,
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingHorizontal: 14,
              borderWidth: 1,
              borderColor: c.cardBorder,
              backgroundColor: c.background,
              borderRadius: Radius.md,
              opacity: photos.photoLoading !== null ? 0.5 : 1,
            }}
          >
            <MaterialIcons name="image" size={20} color={c.tint} />
            <Text style={{ flex: 1, color: c.text, fontWeight: "600" }}>
              {photos.photoLoading === f.id
                ? "Cargando foto…"
                : "Ver foto · " + miscLabel(f.visibility)}
            </Text>
            <MaterialIcons name="chevron-right" size={20} color={c.textMuted} />
          </Pressable>
        </View>
      ))}
      {photos.image && (
        <Image
          source={{ uri: photos.image }}
          style={{ height: 300, borderRadius: Radius.md, resizeMode: "contain" }}
        />
      )}
    </SectionCard>
  );
}
