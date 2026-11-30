# VaniKhata 1.1 — Improvement notes

## Speech-service recovery

- Detects browser support for `SpeechRecognition` and the on-device `available()` / `install()` APIs.
- Checks the selected BCP 47 locale before enabling on-device recognition.
- Offers installation of a local language pack only when the browser reports it can be installed.
- Offers an explicit online-recognition attempt after a local-engine failure and warns that online recognition may send audio to the browser provider.
- Sets `processLocally = true` only after confirming that the selected language pack is ready.
- Explains `network`, permission, missing-microphone, unsupported-language and no-speech failures in the selected interface language.
- Keeps the typing fallback available and provides retry guidance.
- Disables the mic while a language capability check is in progress so a newly selected locale cannot accidentally use the previous locale's local-pack state.

## Financial and language correctness

- Changed text normalization to NFC so Gujarati and Devanagari vowel signs are preserved.
- Added Gujarati and Devanagari digit conversion before numeric extraction.
- Corrected daily-summary classification so a named-customer question containing “today” is treated as a customer balance query.
- Added additional Marathi and Gujarati balance/daily query stop words.
- Localized speech-error recovery, dashboard greetings and customer-disambiguation prompts.
- Validates manually added customer phone numbers and whole-rupee amounts.
- Adds defensive migration for older local ledgers missing optional fields or audit history.
- Preserves reversed transactions in individual customer histories.
- Rolls back in-memory changes when a local-storage write fails.
- Clears unconfirmed pending transactions when their dialog is dismissed or Escape is pressed.

## Usability and design

- Increased overall typography, button sizes and transaction/customer details for easier use on busy shop counters.
- Added persistent speech-recovery guidance with setup and retry actions.
- Added all / with-dues / clear customer filters and phone-number search.
- Added editable customer name, contact number and reminder-language settings.
- Added quick add-credit and record-payment actions from a customer ledger.
- Added amount and projected-balance review with an overpayment warning before confirmation.
- Refined mobile layout, visible focus states, reduced-motion behavior and offline shell handling.

## Verification performed

- `node --check public/app.js` — passed.
- `node --check server.js` — passed.
- `node --check public/service-worker.js` — passed.
- `npm test` — 13 tests passed.
- Local HTTP smoke test — `/`, `/app.js`, `/styles.css`, `/healthz` returned expected success responses; missing assets returned 404.
- HTML inspection — no duplicate static element IDs.

## Remaining environment-dependent checks

- Docker is not installed in the current build environment, so `docker compose up --build` could not be executed here.
- Browser GUI launch and live microphone interaction could not be exercised in this environment. Test the microphone on the target Chrome/Edge version over localhost or HTTPS and check the selected language's on-device pack availability.
- Browser speech recognition is not a guaranteed cross-browser service. If the selected language has no on-device pack and the remote browser service returns `network`, a standalone speech model or external ASR provider is required for reliable recognition.


## Voice-session interaction update (v1.2)

- Reworked the microphone from one-shot capture into an explicit, user-started voice session.
- Recognition uses continuous mode and automatically restarts after each interpreted phrase while the session remains active.
- Voice workflow phases include command, customer-name clarification, ambiguous-customer selection, missing-amount clarification, new-customer yes/no, and transaction confirmation.
- After every spoken assistant prompt, speech recognition resumes automatically.
- The microphone pauses only while text-to-speech is playing to prevent feedback from the assistant's own voice.
- The transaction confirmation listens for a spoken “haan/yes” or “nahi/no”; the user no longer needs to tap a separate listen button.
- A persistent session indicator is shown in the top bar; the microphone button toggles the whole session on or off.
- Typing remains available as a secondary fallback and pauses recognition while the input field is being used.
- Added a persistent top-bar Stop control so the shopkeeper can end the session from any screen.
- Added guarded restart handling for browser end-of-session timing and assistant speech completion.
- Added regression tests for continuous recognition, automatic restart, and Hindi/Gujarati/Marathi yes/no confirmation.
