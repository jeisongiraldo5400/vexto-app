import { secureKv as SecureStore } from "@/core/storage/secure-kv";
import { create } from "zustand";

const clave = (empresaId: string) => `vexto_inventario_almacen_${empresaId}`;

type InventarioState = {
  /** Último almacén elegido por empresa (también se guarda en el dispositivo). */
  almacenPorEmpresa: Record<string, string>;
  cargadas: Record<string, boolean>;
  cargar: (empresaId: string) => Promise<void>;
  elegir: (empresaId: string, almacenId: string) => void;
};

export const useInventarioStore = create<InventarioState>((set, get) => ({
  almacenPorEmpresa: {},
  cargadas: {},
  cargar: async (empresaId) => {
    if (get().cargadas[empresaId]) return;
    let guardado: string | null = null;
    try {
      guardado = await SecureStore.getItemAsync(clave(empresaId));
    } catch {
      // Sin almacenamiento disponible: se usa el primer almacén.
    }
    set((s) => ({
      cargadas: { ...s.cargadas, [empresaId]: true },
      almacenPorEmpresa:
        guardado && !s.almacenPorEmpresa[empresaId]
          ? { ...s.almacenPorEmpresa, [empresaId]: guardado }
          : s.almacenPorEmpresa,
    }));
  },
  elegir: (empresaId, almacenId) => {
    set((s) => ({
      almacenPorEmpresa: { ...s.almacenPorEmpresa, [empresaId]: almacenId },
    }));
    SecureStore.setItemAsync(clave(empresaId), almacenId).catch(() => {});
  },
}));
