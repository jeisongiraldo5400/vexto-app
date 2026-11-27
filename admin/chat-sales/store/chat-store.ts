import { estadoInicial, type EstadoChat } from '@/admin/chat-sales/flujo/flujo-venta';
import { create } from 'zustand';

type ChatStore = {
  /** Conversación de la venta guiada en curso (se conserva al cambiar de pestaña). */
  estado: EstadoChat;
  setEstado: (estado: EstadoChat) => void;
  /** Hay una consulta al servidor en curso (búsqueda, stock o la venta). */
  ocupado: boolean;
  setOcupado: (v: boolean) => void;
  /** Borra la conversación (botón "Limpiar" y cierre de sesión). */
  clearChat: () => void;
};

export const useChatStore = create<ChatStore>((set) => ({
  estado: estadoInicial(),
  setEstado: (estado) => set({ estado }),
  ocupado: false,
  setOcupado: (ocupado) => set({ ocupado }),
  clearChat: () => set({ estado: estadoInicial(), ocupado: false }),
}));
