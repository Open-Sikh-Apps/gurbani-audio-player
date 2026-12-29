import { ExpoConfig, ConfigContext } from "expo/config";
// Expo loads this as CJS; tsx lets it import TypeScript modules.
import "tsx/cjs";

import { VARIANTS, appVariant } from "./app-variants";
import { shouldUseMockCatalogue } from "./src/catalogue/mock-catalogue-flag";
import { SPLASH_IMAGE_WIDTH } from "./src/splash/constants";
import { palette } from "./src/theme/colors";

export default ({ config }: ConfigContext): ExpoConfig => {
  const easProfile = process.env.EAS_BUILD_PROFILE;
  // Self-hosted OTA folder is baked into the binary. Preview APKs stay on
  // `preview`; only the Play AAB (`eas.json` production) uses `production`.
  const otaChannel = easProfile === "production" ? "production" : "preview";

  const variant = appVariant();
  const app = VARIANTS[variant];

  if (easProfile === "preview" || easProfile === "production") {
    // eas.json production extends preview, and a shell APP_VARIANT wins over eas.json env.
    if (variant !== easProfile) {
      throw new Error(
        `EAS profile "${easProfile}" is building APP_VARIANT "${variant}". Unset APP_VARIANT in the shell and check eas.json env.`,
      );
    }
    if (shouldUseMockCatalogue()) {
      throw new Error(
        `EAS profile "${easProfile}" cannot set EXPO_PUBLIC_USE_MOCK_CATALOGUE. Unset it so the binary fetches Pages.`,
      );
    }
    if (
      !process.env.EXPO_PUBLIC_CATALOGUE_BASE_URL?.trim() ||
      !process.env.EXPO_PUBLIC_MEDIA_BASE_URL?.trim()
    ) {
      throw new Error(
        `EAS profile "${easProfile}" needs EXPO_PUBLIC_CATALOGUE_BASE_URL and EXPO_PUBLIC_MEDIA_BASE_URL (eas.json env).`,
      );
    }
  }

  return {
    // Spread app.json so EAS/plugins can mutate the object; this file only fills name/slug fallbacks.
    ...config,
    icon: "./assets/icon-light.png",
    name: app.name,
    // The home-screen label comes from these files, not `name`. The marker goes first
    // there because the end of the label is cut off.
    locales:
      variant === "preview"
        ? {
            en: "./src/i18n/native-metadata/preview/en.json",
            pa: "./src/i18n/native-metadata/preview/pa.json",
          }
        : config.locales,
    slug: config.slug ?? "gurbani-audio-player",
    scheme: app.scheme,
    updates: {
      ...config.updates,
      requestHeaders: {
        ...config.updates?.requestHeaders,
        "expo-channel-name": otaChannel,
      },
    },
    plugins: (config.plugins ?? []).map((plugin) => {
      if (Array.isArray(plugin) && plugin[0] === "expo-splash-screen") {
        return [
          "expo-splash-screen",
          {
            image: "./assets/icon-light.png",
            backgroundColor: palette.light.bg,
            imageWidth: SPLASH_IMAGE_WIDTH,
            dark: {
              image: "./assets/icon-dark.png",
              backgroundColor: palette.dark.bg,
            },
          },
        ];
      }
      return plugin;
    }),
    android: {
      ...config.android,
      package: app.appId,
      googleServicesFile: app.androidGoogleServicesFile,
      // Foreground is inset to the 66% adaptive safe zone so the launcher mask does not crop the art.
      adaptiveIcon: {
        foregroundImage: "./assets/android-icon-foreground.png",
        backgroundColor: palette.light.bg,
      },
      // Shared https links belong to the store app; preview only has its own scheme.
      ...(variant === "preview"
        ? {}
        : {
            intentFilters: [
              {
                action: "VIEW",
                autoVerify: true,
                data: [
                  {
                    scheme: "https",
                    host: variant === "development" ? "gurbaniaudioplayer-dev.opensikhapps.com" : "gurbaniaudioplayer.opensikhapps.com",
                    pathPrefix: "/a",
                  },
                ],
                category: ["BROWSABLE", "DEFAULT"],
              },
            ],
          }),
    },
    ios: (() => {
      const { associatedDomains: storeAssociatedDomains, ...iosRest } =
        config.ios ?? {};
      return {
        ...iosRest,
        bundleIdentifier: app.appId,
        googleServicesFile: app.iosGoogleServicesFile,
        usesIcloudStorage: false,
        // Personal Team / .dev and the preview Ad Hoc profile cannot sign Associated Domains. Omit
        // the key entirely — `undefined` does not override app.json.
        ...(variant !== "production"
          ? {}
          : {
            associatedDomains: storeAssociatedDomains ?? [
              "applinks:gurbaniaudioplayer.opensikhapps.com",
            ],
          }),
      };
    })(),
  };
};
