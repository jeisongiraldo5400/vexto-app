import * as SecureStore from 'expo-secure-store';

/** Almacenamiento seguro clave/valor (Keychain / Keystore en el teléfono). */
export const secureKv = {
  getItemAsync: (key: string) => SecureStore.getItemAsync(key),
  setItemAsync: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  deleteItemAsync: (key: string) => SecureStore.deleteItemAsync(key),
};
