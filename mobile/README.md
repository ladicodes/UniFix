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
- **Colours:** `src/theme.ts` copies the website's.

Anything added to `../frontend/src/lib` must work without a browser page: no `document`, and no `react-router`.

## The APK

GitHub builds one every time the app or the shared code changes: Actions → **mobile** → the newest run → `UniFix.apk` at the bottom. You can also press "Run workflow" there.

It's signed with the public test key, which is fine for trying it on your own phones. The Play Store needs a private key, which must never be put in this repository.

## What isn't real yet

Everyone and everything in it is made up, like on the website. Accounts stay on the phone. Calls ring but reach nobody.
