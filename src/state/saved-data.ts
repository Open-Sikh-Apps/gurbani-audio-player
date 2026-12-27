import { settingsStorageWorks } from "@/state/mmkv";
import { usePreferencesStore } from "@/state/preferences-store";

/**
 * True when "wizard not done" cannot be trusted because settings storage is broken.
 * If settings were still readable (e.g. disk only just filled up), the app opens normally.
 */
export function isSavedDataUnreadable(): boolean {
  return (
    !settingsStorageWorks && !usePreferencesStore.getState().hasCompletedWizard
  );
}
