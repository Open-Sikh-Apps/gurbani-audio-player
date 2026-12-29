import { settingsStorageWorks } from "@/state/mmkv";

/**
 * True when saving failed at launch. Blocks the app even if old settings still loaded:
 * a listener's place in the paath would be lost without them knowing.
 */
export function isSavedDataUnreadable(): boolean {
  return !settingsStorageWorks;
}
