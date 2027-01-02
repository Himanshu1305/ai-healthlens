# ReadMyReport for Android

A separate React + Capacitor app with its own screens. It uses the website's accounts and its
own server addresses, `/api/app/*` (see `lib/app-api/route.ts`).

- `npm run content` copies the homepage topics from the website after their text changes.
- `npm run build` builds the screens; `npm run android` also updates the Android project (Node 24+).
- `node tests/browser.mjs` walks through every screen with a pretend server; `tests/phone.mjs` does it on Android.
- Push to the `android-app` branch and GitHub builds "ReadMyReport Test" and tests it (`.github/workflows/android.yml`).

Privacy rules the code keeps: the session is in the encrypted Android Keystore vault; no backup; no
logs; photos lose their hidden data and their temporary copy; results are never written to the phone.
The Play upload key is never in this repo (`android/keystore.properties` is ignored).
