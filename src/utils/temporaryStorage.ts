/**
 * Object Name : temporaryStorage.ts
 * Description : Keeps settings in memory where the browser refuses to store them
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Private windows and apps that embed the game can block localStorage. Language,
 * theme, sound and progress then last as long as the game stays open instead of
 * being forgotten at once. Imported first by every module that reads on start.
 */
type StorageName = "localStorage" | "sessionStorage";

export function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, String(value)),
    removeItem: (key) => void values.delete(key),
    clear: () => values.clear(),
  };
}

/** A full storage is still worth reading; an empty one that refuses writes is not. */
export function isUsable(read: () => Storage | null | undefined): boolean {
  try {
    const storage = read();
    if (!storage) return false;
    try {
      storage.setItem("__fw_test__", "1");
      storage.removeItem("__fw_test__");
      return true;
    } catch {
      return storage.length > 0;
    }
  } catch {
    return false;
  }
}

function replaceIfBlocked(name: StorageName): void {
  if (isUsable(() => window[name])) return;
  try {
    Object.defineProperty(window, name, { configurable: true, value: memoryStorage() });
  } catch {
    // Every caller also survives without storage.
  }
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  replaceIfBlocked("localStorage");
  replaceIfBlocked("sessionStorage");
}
