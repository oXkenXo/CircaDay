/**
 * Polyfill localStorage untuk environment jsdom pada Node.js >= 25/26,
 * di mana globalThis.localStorage tanpa --localstorage-file bernilai undefined
 * dan menyebabkan Zustand persist gagal saat modul store diimpor.
 */
if (typeof window !== "undefined") {
  let hasWorkingStorage = false;
  try {
    hasWorkingStorage =
      typeof globalThis.localStorage?.setItem === "function" &&
      typeof window.localStorage?.setItem === "function";
  } catch {
    hasWorkingStorage = false;
  }

  if (!hasWorkingStorage) {
    const store = new Map<string, string>();
    const memoryStorage: Storage = {
      get length() {
        return store.size;
      },
      clear() {
        store.clear();
      },
      getItem(key: string) {
        return store.get(String(key)) ?? null;
      },
      key(index: number) {
        return Array.from(store.keys())[index] ?? null;
      },
      removeItem(key: string) {
        store.delete(String(key));
      },
      setItem(key: string, value: string) {
        store.set(String(key), String(value));
      },
    };

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      writable: true,
      value: memoryStorage,
    });
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      writable: true,
      value: memoryStorage,
    });
  }
}
