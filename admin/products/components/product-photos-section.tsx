import { SectionCard } from '@/components/ui/design';
import { CameraPhotoModal } from '@/components/ui/camera-photo-modal';
import { ActionButton, Line, useThemeColors } from '@/components/ui/kit';
import { Radius, Spacing } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';

import {
  MAX_IMAGENES_PRODUCTO,
  MIN_IMAGENES_RECOMENDADAS,
  idsConPrincipal,
  idsMovido,
  type ProductoImagen,
} from '../adapters/producto-imagenes.adapter';
import { useProductoImagenesMutations, useProductoImagenesQuery } from '../hooks/use-producto-imagenes';

export const TEXTO_GUIA_FOTOS = 'Sube mínimo 3 fotos: frente, atrás y un detalle. Máximo 6.';

const mensajeDe = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Intenta nuevamente.');

/** Fotos del producto: galería, cámara (con quitar fondo), principal, orden y borrado. */
export function ProductPhotosSection({ productoId, canEdit }: { productoId: string; canEdit: boolean }) {
  const c = useThemeColors();
  const q = useProductoImagenesQuery(productoId);
  const { subir, eliminar, ordenar } = useProductoImagenesMutations(productoId);
  const [camara, setCamara] = useState(false);
  const [quitarFondo, setQuitarFondo] = useState(true);
  const [vista, setVista] = useState<ProductoImagen | null>(null);

  const imagenes = q.data ?? [];
  const lleno = imagenes.length >= MAX_IMAGENES_PRODUCTO;
  const ocupado = subir.isPending || eliminar.isPending || ordenar.isPending;

  const onCapture = (p: { base64: string }) => {
    subir.mutate(
      { base64: p.base64, quitarFondo },
      { onError: (e) => Alert.alert('No se pudo subir la foto', mensajeDe(e)) },
    );
  };

  const reordenar = (ids: string[]) => {
    ordenar.mutate(ids, {
      onSuccess: (lista) => setVista((v) => (v ? (lista.find((i) => i.id === v.id) ?? null) : null)),
      onError: (e) => Alert.alert('No se pudo cambiar el orden', mensajeDe(e)),
    });
  };

  const borrar = (img: ProductoImagen) => {
    eliminar.mutate(img.id, {
      onSuccess: () => setVista(null),
      onError: (e) => Alert.alert('No se pudo eliminar la foto', mensajeDe(e)),
    });
  };

  const posicion = vista ? imagenes.findIndex((i) => i.id === vista.id) : -1;

  return (
    <SectionCard title="Fotos" icon="photo-library">
      {q.isLoading ? (
        <ActivityIndicator color={c.tint} />
      ) : q.isError ? (
        <Line tone="error">No pudimos cargar las fotos.</Line>
      ) : imagenes.length === 0 ? (
        <Line tone="secondary">Este producto no tiene fotos.</Line>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm }}>
          {imagenes.map((img, i) => (
            <Pressable
              key={img.id}
              accessibilityRole="button"
              accessibilityLabel={`Ver foto ${i + 1}${i === 0 ? ', principal' : ''}`}
              onPress={() => setVista(img)}
              style={{
                width: 96,
                height: 96,
                borderRadius: Radius.md,
                overflow: 'hidden',
                backgroundColor: '#fff',
                borderWidth: i === 0 ? 2 : 1,
                borderColor: i === 0 ? c.tint : c.cardBorder,
              }}>
              <Image source={{ uri: img.url }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
              {i === 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    left: 4,
                    bottom: 4,
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                    borderRadius: Radius.pill,
                    backgroundColor: c.tint,
                  }}>
                  <Text style={{ color: c.onPrimary, fontSize: 10, fontWeight: '700' }}>Principal</Text>
                </View>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      )}

      {canEdit ? (
        <View style={{ gap: Spacing.sm, marginTop: Spacing.sm }}>
          <Line tone="secondary">{TEXTO_GUIA_FOTOS}</Line>
          {q.isSuccess && imagenes.length < MIN_IMAGENES_RECOMENDADAS ? (
            <Line tone="warning">
              {`Tiene ${imagenes.length} de ${MIN_IMAGENES_RECOMENDADAS} fotos recomendadas.`}
            </Line>
          ) : null}
          {subir.isPending ? (
            <Line tone="secondary">Subiendo y procesando la foto…</Line>
          ) : null}
          <ActionButton
            label={lleno ? 'Máximo 6 fotos' : 'Tomar foto'}
            icon="photo-camera"
            variant="primary"
            busy={subir.isPending}
            disabled={lleno || ocupado || !q.isSuccess}
            onPress={() => setCamara(true)}
          />
        </View>
      ) : null}

      <CameraPhotoModal
        visible={camara && canEdit}
        tint={c.tint}
        quality={0.6}
        permissionText="Necesitamos permiso de cámara para tomar las fotos del producto."
        onClose={() => setCamara(false)}
        onCapture={onCapture}
        footer={
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'rgba(0,0,0,0.55)',
              borderRadius: 12,
              paddingHorizontal: 14,
              paddingVertical: 8,
            }}>
            <Text style={{ color: '#fff', fontWeight: '600' }}>Quitar fondo</Text>
            <Switch accessibilityLabel="Quitar fondo" value={quitarFondo} onValueChange={setQuitarFondo} />
          </View>
        }
      />

      <Modal visible={!!vista} animationType="fade" transparent onRequestClose={() => setVista(null)}>
        {vista ? (
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', padding: Spacing.lg, justifyContent: 'center' }}>
            <Image
              source={{ uri: vista.url }}
              style={{ width: '100%', aspectRatio: 1, borderRadius: Radius.md, backgroundColor: '#fff' }}
              contentFit="contain"
            />
            <Text style={{ color: '#fff', textAlign: 'center', marginTop: Spacing.sm }}>
              {`Foto ${posicion + 1} de ${imagenes.length}${posicion === 0 ? ' · Principal' : ''}${
                vista.fondoRemovido ? ' · Sin fondo' : ''
              }`}
            </Text>
            {canEdit ? (
              <View style={{ gap: Spacing.sm, marginTop: Spacing.md }}>
                <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <ActionButton
                      label="Mover a la izquierda"
                      icon="chevron-left"
                      compact
                      disabled={posicion <= 0 || ocupado}
                      onPress={() => reordenar(idsMovido(imagenes, vista.id, -1))}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <ActionButton
                      label="Mover a la derecha"
                      icon="chevron-right"
                      compact
                      disabled={posicion < 0 || posicion >= imagenes.length - 1 || ocupado}
                      onPress={() => reordenar(idsMovido(imagenes, vista.id, 1))}
                    />
                  </View>
                </View>
                <ActionButton
                  label="Hacer principal"
                  icon="star"
                  disabled={posicion === 0 || ocupado}
                  busy={ordenar.isPending}
                  onPress={() => reordenar(idsConPrincipal(imagenes, vista.id))}
                />
                <ActionButton
                  label="Eliminar foto"
                  icon="delete-outline"
                  variant="danger"
                  busy={eliminar.isPending}
                  disabled={ocupado}
                  confirm={{
                    title: 'Eliminar foto',
                    message: '¿Seguro que quieres eliminar esta foto del producto?',
                    confirmText: 'Eliminar',
                  }}
                  onPress={() => borrar(vista)}
                />
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar foto"
              onPress={() => setVista(null)}
              style={{ alignSelf: 'center', marginTop: Spacing.md, padding: Spacing.sm, flexDirection: 'row', gap: 6 }}>
              <MaterialIcons name="close" size={20} color="#fff" />
              <Text style={{ color: '#fff', fontWeight: '700' }}>Cerrar</Text>
            </Pressable>
          </View>
        ) : null}
      </Modal>
    </SectionCard>
  );
}
