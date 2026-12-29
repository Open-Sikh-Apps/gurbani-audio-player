/**
 * The three installable apps. Separate ids let dev and preview sit next to the
 * store app. Shared by app.config.ts and scripts/publish-update.ts, because an OTA
 * replaces Constants.expoConfig and must carry the same scheme and ids as the binary.
 */
export type AppVariant = "development" | "preview" | "production";

type VariantConfig = {
  name: string;
  scheme: string;
  /** Android package and iOS bundle identifier. */
  appId: string;
  androidGoogleServicesFile: string;
  iosGoogleServicesFile: string;
};

const STORE_ID = "com.opensikhapps.gurbaniaudioplayer";

export const VARIANTS: Record<AppVariant, VariantConfig> = {
  development: {
    name: "Gurbani audio player (dev)",
    scheme: "gurbaniaudioplayer-dev",
    appId: `${STORE_ID}.dev`,
    androidGoogleServicesFile: "./google-services-dev.json",
    iosGoogleServicesFile: "./GoogleService-Info-dev.plist",
  },
  preview: {
    name: "Gurbani audio player (preview)",
    scheme: "gurbaniaudioplayer-preview",
    appId: `${STORE_ID}.preview`,
    androidGoogleServicesFile: "./google-services-preview.json",
    iosGoogleServicesFile: "./GoogleService-Info-preview.plist",
  },
  production: {
    name: "Gurbani audio player",
    scheme: "gurbaniaudioplayer",
    appId: STORE_ID,
    androidGoogleServicesFile: "./google-services.json",
    iosGoogleServicesFile: "./GoogleService-Info.plist",
  },
};

/** Unset means the store app, so a plain `expo` command never picks up a test id. */
export function appVariant(value = process.env.APP_VARIANT): AppVariant {
  if (!value) {
    return "production";
  }
  if (value === "development" || value === "preview" || value === "production") {
    return value;
  }
  throw new Error(`APP_VARIANT "${value}" is not development, preview or production`);
}
