# UniFix mobile

The Android and iPhone app, made with Expo 58 and React Native.

```sh
npm install
npx expo start          # then scan the code with Expo Go on your phone
npx expo start --web    # a quick look in the browser
npm run typecheck
```

## How it fits with the website

- **Shared:** jobs, chats, alerts, calls, streets, prices and wording come from `../frontend/src/lib`. `@/lib/jobs` is looked for in `src/` here first, then there. See `metro.config.js`. Change a rule once and both follow.
- **Not shared:** screens. The app's are in `src/app`, one file for each, with their parts in `src/parts`.
- **Pictures:** `python3 scripts/pictures.py` turns the website's pictures into the app's. Run it after making new ones there.
- **Sounds:** `python3 scripts/sounds.py` makes them in `assets/sounds`. Android keeps the first notification sound a channel is given, so a new one needs a new channel name in `src/lib/notify.ts`.
- **Map:** MapLibre with OpenFreeMap tiles, in a web view (`src/parts/city*.ts*`). No key needed. Its pins come from `python3 scripts/pins.py`. Places and people are in `../frontend/src/lib/lagos.ts`.
- **Colours:** `src/theme.ts` copies the website's.

Anything added to `../frontend/src/lib` must work without a browser page: no `document`, and no `react-router`.

## The APK

GitHub builds one every time the app or the shared code changes: Actions → **mobile** → the newest run → `UniFix.apk` at the bottom. You can also press "Run workflow" there.

GitHub gives each APK its own build number (`versionCode`). If you build one yourself, set a higher number first. With the same number, phones that had the old APK show old pictures in the wrong places.

It's signed with the public test key, which is fine for trying it on your own phones. The Play Store needs a private key, which must never be put in this repository.

## Updates without a new APK

Installed apps fetch new versions themselves. They look when they're opened and download quietly. The new version is there the next time the app opens, or when someone comes back after half an hour away. Nobody is asked anything.

- **From your computer:** `npx eas-cli login` once, then `npm run update -- --message "What changed"`.
- **From GitHub:** every push to `main` sends one, once the repository has a secret called `EXPO_TOKEN` (make it at expo.dev → Account settings → Access tokens).

This covers everything in `src/`, the shared code and the pictures. A new APK is needed only when something native changes: a package with native code, a permission, the icon, or the Expo version. When that happens, raise `version` in `app.json`. Updates only go to apps with the same version, so an old APK never gets code it can't run.

## What isn't real yet

Everyone and everything in it is made up, like on the website. Accounts stay on the phone. Calls ring but reach nobody.
