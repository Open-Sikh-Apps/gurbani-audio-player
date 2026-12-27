import * as Sentry from "@sentry/react-native";
import { Paths } from "expo-file-system";
import * as Updates from "expo-updates";

/** fetchUpdateAsync also surfaces as an unhandled native rejection; this is the handled copy. */
export async function reportOtaFetchFailure(error: unknown): Promise<void> {
  let otaLogs: unknown = [];
  try {
    otaLogs = await Updates.readLogEntriesAsync(60_000);
  } catch {
    // Keep the original fetch error even if the log API is missing on this binary.
  }
  Sentry.captureException(error, { extra: { otaLogs } });
}

let saveFailureReported = false;

/** Once per process: when storage is broken every later save fails too and would flood Sentry. */
export function reportSaveFailure(store: string, error: unknown): void {
  if (saveFailureReported) {
    return;
  }
  saveFailureReported = true;
  let freeBytes: number | null = null;
  try {
    // Tells a full disk apart from files iOS still has locked.
    freeBytes = Paths.availableDiskSpace;
  } catch {
    // Still report the save failure without it.
  }
  Sentry.captureException(error, { extra: { store, freeBytes } });
}
