# Beaver

Shared expenses for couples, settled every month. Android phone and tablet, in English and French.

Built with Expo (React Native), TypeScript and Firebase on its free Spark plan.

## What it does

- **Month**: one net transfer between two people, with every expense behind it.
- **Fixed bills** (rent, electricity...) split by salary and copied from month to month. Everything else is 50/50 by default.
- **To settle**: expenses with no date yet, and purchases repaid in instalments that can be finished early.
- **My month**: where each salary goes, plus private savings.
- **Offline**: changes are kept on the device and sent once the connection is back.
- **My account**: language, four colour palettes, name, password, bug reports, account deletion.

## Try it locally

Needs Node 22.18+ and Java 17+. No Firebase account required: it runs on the emulator with made-up data.

```sh
npm install
npm run demo        # http://localhost:8081
npm run demo:wifi   # also reachable from devices on the same Wi-Fi
```

Sign in as `alex@demo.fr` or `camille@demo.fr`, password `beaver`. Data resets on every start.

## Set up Firebase

1. Create a project on https://console.firebase.google.com and stay on the **Spark** plan.
2. **Authentication**: enable Email/Password.
3. **Firestore Database**: create it in production mode. The region is permanent (`europe-west9` is Paris).
4. **Project settings > Your apps**: add an **Android** app with the package name `fr.beaver.depenses`, then put `google-services.json` next to this README. Git ignores it.
5. Publish the security rules:
   ```sh
   npx firebase-tools@14 login
   npx firebase-tools@14 deploy --only firestore:rules --project PROJECT_ID
   ```

Bug reports sent from the app land in the `bugs` collection, readable only from the Firebase console.

## Download

- **Latest version**: [beaver.apk](https://github.com/Akkuun/Beaver/releases/latest/download/beaver.apk)
- **Latest build from `master`**: [beaver.apk](https://github.com/Akkuun/Beaver/releases/download/latest-build/beaver.apk), possibly unstable

Open the file on Android and allow installation from this source when asked.

## Automatic builds

[GitHub Actions](.github/workflows/android.yml) runs on every commit to `master` and every `vX.Y.Z` tag. It tests the project, builds the APK and attaches it to the run and to [Releases](https://github.com/Akkuun/Beaver/releases). It needs three repository secrets (**Settings > Secrets and variables > Actions**):

| Secret | Value |
| --- | --- |
| `GOOGLE_SERVICES_JSON` | Full contents of `google-services.json` |
| `KEYSTORE_BASE64` | Contents of `KEYSTORE_BASE64.txt` |
| `KEYSTORE_PASSWORD` | Contents of `KEYSTORE_PASSWORD.txt` |

`scripts/signing-key.sh` creates the last two in `~/beaver-signing`. Run it once and back that folder up: without this key, installed apps can no longer be updated.

## Report a bug

Use **My account > Report a bug** in the app, or [open an issue](https://github.com/Akkuun/Beaver/issues/new/choose). Issues are public: leave out names and amounts.

## Release a version

Versions follow [semantic versioning](https://semver.org) and are released from `master`, each with a `vX.Y.Z` tag.

1. Describe the changes under `Unreleased` in [CHANGELOG.md](CHANGELOG.md) and commit them.
2. Run `npm run release -- patch` (or `minor`, `major`, or an exact version such as `1.0.0`). It updates the version everywhere, dates the changelog, commits and tags. It does not push.
3. `git push --follow-tags`. GitHub builds the APK and publishes the release.

## Development

| Command | Purpose |
| --- | --- |
| `npm test` | Money calculations and translations |
| `npm run test:rules` | Firestore security rules (Java) |
| `npm run typecheck` | TypeScript |

- `src/calc.ts`: all the money logic, in whole cents.
- `src/i18n.ts`: every text. English is the reference; TypeScript fails if a French key is missing.
- `src/firebase.native.ts` is the Android version, `src/firebase.ts` the browser demo. Both must export the same names.
- `firestore.rules`: what protects the data. The keys inside the APK are not secret.
