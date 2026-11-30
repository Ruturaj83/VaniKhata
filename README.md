# VaniKhata — Voice-first udhaar ledger

**Prototype version 1.2 · Continuous conversational voice session and audio-first transaction confirmation**

VaniKhata is a working prototype for small Indian shopkeepers. The main interaction is spoken: record credit, record a payment, ask for a customer balance, or ask for today's total. Every financial entry is read back and requires confirmation before it is saved.

## Run with Docker Compose

Prerequisite: Docker Engine and the Docker Compose plugin.

```bash
docker compose up --build
```

Open **http://localhost:3000**.

To stop the app, press `Ctrl+C` and run:

```bash
docker compose down
```

The project does not require a `.env` file, API keys, third-party AI services, a database server, or npm packages. `PORT` is the only optional environment variable; `.env.example` lists it with a placeholder value. The app starts without a `.env` file.

## Voice demo

Use a current browser with Web Speech API support (recent Chrome or Edge is recommended) and allow microphone access. Open the app at `http://localhost:3000` for local development, or use HTTPS when hosted. A plain HTTP LAN address such as `http://192.168.x.x:3000` may not be allowed to access the microphone. Tap the main microphone once to start a voice session. The session remains active across the whole conversation; tap the mic again or use **Stop** in the top-bar session indicator to end it.

The app checks for the browser's on-device speech recognition support. When available, use **Set up offline voice** to install the selected language pack; future recognition sessions use on-device processing. Browser support and available language packs vary by language and browser version. If the on-device pack is unavailable, the browser may use its online speech service. If that service returns a network error, VaniKhata displays a persistent recovery message in the selected language, offers offline setup where supported, exposes an explicit **Try online voice** option after a local-engine failure (with an audio privacy notice), and opens the typing fallback. Gujarati and Marathi offline-pack support must be verified on the target browser; do not assume the browser provides it.

**Important about the microphone error:** `network` is an error from the browser's speech recognition service, not the VaniKhata ledger server. On browsers that support `SpeechRecognition.available()`, `SpeechRecognition.install()` and `processLocally`, installing a language pack lets recognition run on-device. If the selected language is not offered by the browser for on-device speech, the prototype cannot make that remote browser service reachable by changing application code; use a working network, an available local language pack, or the typing fallback. For a guaranteed offline Gujarati/Marathi engine, the next step would be integrating and packaging a dedicated speech model, which is not bundled in this key-free prototype.

Try these example commands:

- `Ramesh bhai ne 450 ka saaman udhaar diya`
- `Sunita ben ne 200 wapas kiye`
- `Ramesh ka kitna baaki hai?`
- `Aaj kitna udhaar baaki hai?`

The seeded demo includes two customers named Ramesh to demonstrate customer disambiguation. While the voice session is active, say the full customer name or the option number when asked. VaniKhata speaks the transaction back, automatically reopens the microphone, and listens for “haan” or “nahi”. After saving or cancelling, it speaks the result and resumes listening for the next command. Use the sample-command chips or the typing fallback only if microphone permissions or browser speech recognition are unavailable.

## What works in this prototype

- Audio-first conversational voice session through continuous `SpeechRecognition`, with Hindi, Gujarati, Marathi and English selection (subject to browser support).
- Automatic command → clarification → spoken confirmation → save/cancel → next-command loop.
- The microphone pauses only while the assistant speaks and resumes automatically on text-to-speech completion.
- Voice-only answers for ambiguous customer selection, missing amount, and new-customer yes/no confirmation; typing is secondary.
- Optional on-device speech recognition using `SpeechRecognition.processLocally`, with language-pack availability checks and installation using `SpeechRecognition.available()` and `SpeechRecognition.install()` where the browser exposes them.
- Persistent recovery guidance in Hindi, Gujarati, Marathi and English for network, permission, missing-microphone, unsupported-language and no-speech errors; the keyboard fallback is never hidden just because the browser exposes speech recognition.
- Explicit opt-in to try the browser's online speech service when a local engine fails, with a notice that audio may be sent to the browser provider.
- Spoken responses through `SpeechSynthesis` (subject to installed browser voices).
- Credit and payment intent parsing, numeric amounts and common spoken number forms such as `saade teen sau` and `dedh sau`.
- Customer name matching, ambiguous-name selection, and new-customer confirmation.
- Customer list filters (all / with dues / clear), phone-number search, editable customer contact and reminder-language details, and quick credit/payment actions within an individual ledger.
- Reversed transaction entries remain visible in the customer's history and are excluded from live balances.
- Language-matched spoken transaction confirmations, balance answers and daily summaries.
- Gujarati/Devanagari normalization that preserves script vowel signs and handles native-script digits.
- Regional-language speech error guidance, language-aware dashboard greetings, and safer handling of stale confirmation dialogs and older local data.
- Transaction preview with current and projected balances, plus an overpayment warning before confirmation.
- Confirmation-before-save; no financial entry is committed until Save or spoken `haan`.
- Customer ledger, running balances, daily summary, search, reminder preview and WhatsApp sharing.
- Local persistence through `localStorage`, JSON backup/restore, and reversal of the most recent transaction.
- A service worker caches the app shell after the first load, so the interface and local ledger can reopen offline. Uncached resources show an offline error instead of incorrectly returning the home page.

## Prototype boundaries and honest limitations

- Speech recognition quality varies by browser, installed language pack, microphone, accent, noise and network. The `network` error is emitted when the browser cannot complete communication with its recognition service; the app cannot repair a remote browser-service outage. On-device recognition avoids that remote speech-service dependency only when the browser supports and has installed the requested language pack.
- Gujarati/Hindi/Marathi number and phrase parsing is a prototype ruleset, not a production-grade speech model. Test with real shopkeeper speech and dialects before relying on it for live accounts.
- Gujarati and Marathi on-device speech pack availability varies. Online recognition may still be required for those languages on some browsers. Local ledger reading, balance calculation and manual/sample command entry do not require a backend.
- All ledger data is stored in the current browser profile on the current device. Clearing browser storage can remove it; export backups regularly. There is no cloud sync or account system in this prototype.
- WhatsApp sharing opens a prefilled `wa.me` link. The shopkeeper must review and send the message; the app does not send messages automatically.
- Sample data is fictional. The prototype is not a regulated accounting or payment product.

## Project structure

```text
vanikhata-prototype/
├── Dockerfile
├── docker-compose.yml
├── package.json
├── server.js
├── .env.example
├── .gitignore
└── public/
    ├── index.html
    ├── styles.css
    ├── app.js
    ├── service-worker.js
    ├── manifest.webmanifest
    └── icon.svg
```

## Suggested end-to-end demo (under 3 minutes)

1. Open the home dashboard and point out total outstanding, today's credit and payments.
2. Tap the microphone once to start the voice session and say: `Ramesh bhai ne 450 ka saaman udhaar diya`.
3. When VaniKhata asks which Ramesh, answer `Ramesh Patel` or say the option number.
4. Listen to the spoken transaction read-back. When the microphone automatically returns, say `haan` to save or `nahi` to redo. Show the updated balance.
5. Without tapping the microphone again, say `Sunita ben ne 200 wapas kiye`, confirm by voice, then ask `Aaj kitna udhaar baaki hai?`.
6. Open a customer ledger, preview the reminder and open the WhatsApp share link.
7. Briefly show local backup/export and the browser speech-support status.

## Development

No build step is needed. The Node server serves static assets:

```bash
npm start
```

Then visit `http://localhost:3000`. Run `npm test` to execute the parser, ledger, confirmation-language and voice-session auto-resume checks.
## Deploy to Netlify

The root `netlify.toml` is configured for Git-connected Netlify deployments. It runs `npm test` and publishes the `public/` directory, where the app entry point `index.html` lives. Keep the repository root as the Netlify base directory when `public/` is directly inside the repository. See [NETLIFY-DEPLOY.md](./NETLIFY-DEPLOY.md) for the dashboard settings and 404 troubleshooting steps.

## Deploy to Vercel

This is a static browser app. Vercel serves the existing `public/` folder directly; it does not run the local Node static server or the Docker container. The root `vercel.json` selects the **Other** framework preset, skips the build step, and sets `public` as the output directory. No API keys or environment variables are required.

For direct deployment from the project folder, install Node.js 20+ and run `npx vercel --prod`, then sign in and follow the CLI prompts. See [VERCEL-DEPLOY.md](./VERCEL-DEPLOY.md) for the full steps.

The microphone requires browser permission and a supported speech-recognition service or installed on-device language pack. Vercel provides HTTPS hosting; it does not provide speech recognition. Ledger data remains browser-local, and WhatsApp reminders open a prefilled share link rather than sending automatically.

