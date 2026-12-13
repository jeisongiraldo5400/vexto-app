import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState, type ReactNode } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export type CapturedPhoto = { base64: string; uri: string };

type Props = {
  visible: boolean;
  tint: string;
  onClose: () => void;
  onCapture: (payload: CapturedPhoto) => void;
  /** Texto cuando falta el permiso de cámara. */
  permissionText?: string;
  /** Calidad JPEG de `takePictureAsync` (0 a 1). */
  quality?: number;
  /** Controles extra sobre los botones (p. ej. un interruptor). */
  footer?: ReactNode;
};

/** Cámara a pantalla completa que entrega la foto en base64 (JPEG). */
export function CameraPhotoModal({
  visible,
  tint,
  onClose,
  onCapture,
  permissionText = "Necesitamos permiso de cámara para tomar la foto.",
  quality = 0.3,
  footer,
}: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [busy, setBusy] = useState(false);
  const granted = Platform.OS !== "web" && !!permission?.granted;

  const take = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const photo = await cameraRef.current?.takePictureAsync({
        quality,
        base64: true,
      });
      if (photo?.uri && photo.base64) {
        onCapture({ base64: photo.base64, uri: photo.uri });
        onClose();
      }
    } catch (e) {
      Alert.alert(
        "No se pudo tomar la foto",
        e instanceof Error ? e.message : "Intenta nuevamente",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "#000" }}>
        {granted ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
          />
        ) : (
          <View style={styles.center}>
            <Text style={styles.text}>
              {Platform.OS === "web"
                ? "La cámara no está disponible en web."
                : permissionText}
            </Text>
            {Platform.OS !== "web" ? (
              <Pressable
                style={[styles.btn, { backgroundColor: tint }]}
                onPress={() => void requestPermission()}
              >
                <Text style={styles.btnText}>Permitir cámara</Text>
              </Pressable>
            ) : null}
          </View>
        )}
        <View style={styles.bar}>
          {footer}
          {granted ? (
            <Pressable
              accessibilityRole="button"
              style={[styles.btn, { backgroundColor: tint }]}
              onPress={() => void take()}
            >
              <Text style={styles.btnText}>
                {busy ? "Guardando…" : "Tomar foto"}
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            style={styles.close}
            onPress={onClose}
          >
            <Text style={styles.btnText}>Cerrar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  text: { color: "#fff", textAlign: "center", fontSize: 16 },
  bar: { position: "absolute", bottom: 32, left: 16, right: 16, gap: 10 },
  btn: { borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700" },
  close: {
    backgroundColor: "rgba(0,0,0,0.55)",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
});
