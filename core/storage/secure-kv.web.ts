/**
 * Versión web (solo para revisar la app en el navegador durante el desarrollo): no hay
 * Keychain, así que se usa `localStorage`. En el teléfono se usa `secure-kv.ts`.
 */
export const secureKv = {
  getItemAsync: async (key: string) => globalThis.localStorage?.getItem(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    globalThis.localStorage?.setItem(key, value);
  },
  deleteItemAsync: async (key: string) => {
    globalThis.localStorage?.removeItem(key);
  },
};
