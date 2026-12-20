# Split It

An offline bill and expense splitter for Android, built with Expo (SDK 58), Expo Router and SQLite key-value storage.

- **Quick split:** bill + tip ÷ people, optional round-up, share the result.
- **Groups:** members, expenses split equally (among everyone or a subset) or by exact amounts, running balances, minimum-transfer settle-up, "Mark paid" payments, and a text summary you can share.
- No account, no network, no permissions. All data stays on the device.

## Project layout
```
src/app/                 screens (Expo Router)
  index.tsx              home: Quick split + groups
  quick.tsx              quick split calculator
  group/edit.tsx         create/edit/delete a group
  group/[id]/index.tsx   expenses / balances / settle up
  group/[id]/expense.tsx add/edit/delete an expense
src/lib/money.ts         pure money logic (integer cents) + tests
src/lib/store.tsx        app state, persisted with expo-sqlite/kv-store
src/components/ui.tsx    shared UI primitives (light + dark)
docs/index.html          privacy policy (host it, see step 2)
store-listing/           Play listing text, icon 512, feature graphic
```

## Develop
```sh
npm install
npx expo start         # scan the QR code with the Expo Go app on your Android phone
npm test               # money/settlement unit tests
npm run typecheck && npx expo lint
```

## Ship to Google Play

1. **Expo account + build**
   ```sh
   npx eas-cli@latest login
   npx eas-cli@latest init            # links the project, writes projectId into app.json
   npx eas-cli@latest build -p android --profile production
   ```
   EAS creates and stores the upload keystore for you, and outputs a signed `.aab`.
   `android.package` is `com.russeltepino.splitit`. **It can never change after the first upload**, so edit it in `app.json` now if you want a different one.

2. **Privacy policy URL:** replace `YOUR_CONTACT_EMAIL` in `docs/index.html`, then host it. For example, push this repo to GitHub and turn on Pages from the `/docs` folder.

3. **Play Console → Create app:** name "Split It: Bill & Expense Splitter", App, Free. Fill in *App content* and the *Store listing* from `store-listing/listing.md`.

4. **Closed testing** (required for new personal accounts): Testing → Closed testing → create a track, add an email list of **at least 12 testers**, upload the `.aab`, and roll out. Testers must opt in through the link and **stay opted in for 14 consecutive days**.
   After the first manual upload you can submit later builds from the CLI with `npx eas-cli@latest submit -p android` (this needs a Google service account key; see the Expo docs).

5. **Production:** after 14 days, Dashboard → *Apply for production*, answer the questionnaire about your test, then promote the release.

Each new upload needs a higher `versionCode`. EAS increments it automatically (`autoIncrement` + remote version source).
