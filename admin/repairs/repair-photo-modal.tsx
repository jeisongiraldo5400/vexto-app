import { CameraPhotoModal, type CapturedPhoto } from "@/components/ui/camera-photo-modal";

type Props = {
  visible: boolean;
  tint: string;
  onClose: () => void;
  onCapture: (payload: CapturedPhoto) => void;
};

/** Cámara para evidencias de la reparación. */
export function RepairPhotoModal(props: Props) {
  return (
    <CameraPhotoModal
      {...props}
      quality={0.3}
      permissionText="Necesitamos permiso de cámara para evidencias."
    />
  );
}
