# Preview app

A separate app for testing an OTA the way a store user gets it, before anyone else does. It installs next to the store app and has its own bookmarks, settings and downloads.

| | Dev | Preview | Store |
|---|---|---|---|
| `APP_VARIANT` | `development` | `preview` | `production` or unset |
| App id | `….gurbaniaudioplayer.dev` | `….gurbaniaudioplayer.preview` | `….gurbaniaudioplayer` |
| Home-screen label | Dev: Gurbani audio player | Preview: Gurbani audio player | Gurbani audio player |
| Link scheme | `gurbaniaudioplayer-dev` | `gurbaniaudioplayer-preview` | `gurbaniaudioplayer` |
| OTA channel | none (Metro) | `preview` | `production` |

The names and ids live in `app-variants.ts`, used by both `app.config.ts` and `scripts/publish-update.ts`. `eas.json` sets `APP_VARIANT` for each build profile, and a build stops if the two disagree. Shared `https://` links always open the store app.

---

## One-time setup

All of these files stay on this Mac. Git ignores them.

1. **Firebase:** `google-services-preview.json` and `GoogleService-Info-preview.plist` in the project folder, both for `com.opensikhapps.gurbaniaudioplayer.preview`.
2. **Apple:** an **Ad Hoc** profile for the same id, saved as `credentials/ios/preview.mobileprovision`. Use the distribution certificate already in `credentials.json` and include every test device. Leave **Offline Support** off: those profiles last only 7 days, and the app stops opening when its profile expires.

Check the Apple files without building:

```bash
npm run build:ios:preview -- --check
```

3. **Cloudflare:** log in with `npx wrangler login`. Publishing needs it. If `ota:publish` seems to hang at the start, run `npx wrangler --version` and accept the install.

## Build and install

```bash
npm run build:android:preview   # build-android-preview.apk
npm run build:ios:preview       # build-ios-preview.ipa
```

The iOS command points `credentials.json` at the preview profile while it builds, then restores it. Do not run a store iOS build at the same time.

Install on Android with `adb install build-android-preview.apk`. For the iPad, connect it over USB, open **Xcode → Window → Devices and Simulators**, and drag the `.ipa` onto **Installed Apps**.

Older preview APKs used the store app's id. Uninstall them; the new app starts empty.

## Test an OTA

The installed app must be **older** than the update, so build before merging what you want to test.

1. Build the preview app from `dev` and install it.
2. Finish the wizard, save a bookmark and start a download.
3. Merge the changes into `dev` and pull it. Keep the working tree clean.
4. Publish to the preview app only:

   ```bash
   npm run ota:publish:preview
   ```

5. With audio paused and no downloads running, close the app fully and open it again. On Android use **Force stop** in the system's app settings: swiping the app away can leave it running, and then it does not look for updates. **Settings → Check for update** also works.
6. Check that the change is there, and the bookmark, settings and finished downloads survived. Updating cancels unfinished downloads; check that you can start them again.

If it passes, merge `dev` into `main`. From a clean `main`, publish to store users:

```bash
OTA_CHANNEL=production OTA_PLATFORMS=android,ios npm run ota:publish
```

### If publishing stops with "native fingerprint changed"

The first publish on each channel after this setup is expected to stop, because `eas.json` changed. Read the list it prints. If it shows only `eas.json`, `app-variants.ts`, `.gitignore` and `.easignore` (plus the app config, on `preview`), run the same command again with `OTA_ALLOW_NATIVE_CHANGE=1` in front. If it shows anything else, such as a package or a patch, that change needs a new build instead.
