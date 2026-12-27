import { createMMKV } from "react-native-mmkv";
import type { StateStorage } from "zustand/middleware";

import { reportSaveFailure } from "@/crash/report";

function stateStorageFrom(mmkv: ReturnType<typeof createMMKV>): StateStorage {
  return {
    setItem: (name, value) => {
      // Zustand has already updated memory; throwing here only aborts the caller
      // (it used to stop download restore on launch).
      try {
        mmkv.set(name, value);
      } catch (error) {
        reportSaveFailure(name, error);
      }
    },
    getItem: (name) => mmkv.getString(name) ?? null,
    removeItem: (name) => {
      mmkv.remove(name);
    },
  };
}

// Separate ids so clearing downloads/history cannot wipe preferences or the catalogue cache.
const preferencesMmkv = createMMKV({ id: "preferences" });
export const mmkvStateStorage = stateStorageFrom(preferencesMmkv);

function probeSettingsStorage(): boolean {
  try {
    preferencesMmkv.set("writeProbe", true);
    return true;
  } catch (error) {
    reportSaveFailure("preferences", error);
    return false;
  }
}

// Probe at import, right before the stores hydrate: iOS can start us while files are
// still locked, and a later probe could pass even though hydrate read nothing.
export const settingsStorageWorks = probeSettingsStorage();

export const catalogueMmkv = createMMKV({ id: "catalogue" });
export const playbackMmkv = createMMKV({ id: "playback" });
export const playbackStateStorage = stateStorageFrom(playbackMmkv);

const bookmarksMmkv = createMMKV({ id: "bookmarks" });
export const bookmarksStateStorage = stateStorageFrom(bookmarksMmkv);

const libraryMmkv = createMMKV({ id: "library" });
export const libraryStateStorage = stateStorageFrom(libraryMmkv);

const downloadsMmkv = createMMKV({ id: "downloads" });
export const downloadsStateStorage = stateStorageFrom(downloadsMmkv);

const historyMmkv = createMMKV({ id: "history" });
export const historyStateStorage = stateStorageFrom(historyMmkv);
