# Working on Beaver

Built with Expo (React Native), TypeScript and Firebase on its free Spark plan.

## Try it locally

Needs Node 22.18+ and Java 17+. No Firebase account required: it runs on the emulator with made-up data.

```sh
npm install
npm run demo        # http://localhost:8081
npm run demo:wifi   # also reachable from devices on the same Wi-Fi
```

Sign in as `alex@demo.fr` or `camille@demo.fr`, password `beaver`. Data resets on every start.

## Development

| Command | Purpose |
| --- | --- |
| `npm test` | Money calculations and translations |
| `npm run test:rules` | Firestore security rules (Java) |
| `npm run typecheck` | TypeScript |
| `npm run scenery` | Rebuilds the scenery images after a change in `src/places.ts` |

- `src/calc.ts`: all the money logic, in whole cents.
- `src/i18n.ts`: every text. English is the reference; TypeScript fails if a French key is missing.
- `src/firebase.native.ts` is the Android version, `src/firebase.ts` the browser demo. Both must export the same names.
- `plugins/quick-add.js`: the Android home screen widget and the icon shortcut, written into the native project by `expo prebuild`. The widget only draws `widget.json`, prepared by `widgetData` in `src/calc.ts` each time the app is open, so it cannot see an expense your partner adds until you open Beaver.
- `firestore.rules`: what protects the data. The keys inside the APK are not secret.

## Set up Firebase

1. Create a project on https://console.firebase.google.com and stay on the **Spark** plan.
2. **Authentication**: enable Email/Password and Google.
3. **Firestore Database**: create it in production mode. The region is permanent (`europe-west9` is Paris).
4. **Project settings > Your apps**: add an **Android** app with the package name `fr.beaver.depenses`, then put `google-services.json` at the root of the project. Git ignores it.
5. For Google sign-in, add the SHA-1 of your signing key to that Android app, download `google-services.json` again, and put your **Web client ID** in `src/firebase.native.ts`.
6. Publish the security rules:
   ```sh
   npx firebase-tools@14 login
   npx firebase-tools@14 deploy --only firestore:rules --project PROJECT_ID
   ```

Bug reports and ideas are GitHub issues: the app only opens the prefilled form.

## Automatic builds

[GitHub Actions](.github/workflows/android.yml) runs on every commit to `master` and every `vX.Y.Z` tag. It tests the project, builds the APK and attaches it to the run and to [Releases](https://github.com/Akkuun/Beaver/releases). It needs three repository secrets (**Settings > Secrets and variables > Actions**):

| Secret | Value |
| --- | --- |
| `GOOGLE_SERVICES_JSON` | Full contents of `google-services.json` |
| `KEYSTORE_BASE64` | Contents of `KEYSTORE_BASE64.txt` |
| `KEYSTORE_PASSWORD` | Contents of `KEYSTORE_PASSWORD.txt` |

`scripts/signing-key.sh` creates the last two in `~/beaver-signing`. Run it once and back that folder up: without this key, installed apps can no longer be updated.

## Release a version

Versions follow [semantic versioning](https://semver.org) and are released from `master`, each with a `vX.Y.Z` tag.

1. Describe the changes under `Unreleased` in [CHANGELOG.md](CHANGELOG.md) and commit them.
2. Run `npm run release -- patch` (or `minor`, `major`, or an exact version such as `1.0.0`). It updates the version everywhere, dates the changelog, commits and tags. It does not push.
3. `git push --follow-tags`. GitHub builds the APK and publishes the release.
