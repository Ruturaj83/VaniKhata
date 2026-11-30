# Deploy VaniKhata to Vercel

VaniKhata is a static browser application. Its production assets are in `public/`.
Vercel serves those files directly; it does not need to run the local Node static
server or the Docker container. The Docker setup remains in the repository for the
Round 2 submission requirement.

## Deploy directly from this folder (no GitHub required)

1. Install Node.js 20 or later on your computer.
2. Open PowerShell or a terminal in the project root (the folder containing `vercel.json`).
3. Run:

   ```bash
   npx vercel --prod
   ```

4. Sign in when the Vercel CLI asks. Choose your account/team, create a new project,
   and accept the detected project settings.
5. Vercel should use the committed configuration:
   - Framework: Other (`framework: null`)
   - Build command: None (`buildCommand: null`)
   - Output directory: `public`
   - Environment variables: none required
6. When deployment completes, open the Production URL printed by the CLI.

To deploy again after changes, run `npx vercel --prod` from the same folder.

## Deploy through GitHub instead

1. Push this project root to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import that repository.
3. Keep the project root as the Root Directory and deploy. `vercel.json` supplies
   the static output settings.

## Microphone and voice notes

- Use the deployed HTTPS URL and allow microphone access in the browser.
- Speech recognition is provided by the browser. It may depend on the browser's
  online speech service unless a supported on-device language pack is installed.
- Vercel hosting does not provide or guarantee Gujarati, Hindi or Marathi speech
  recognition by itself.
- The ledger is stored in the user's browser (local storage/IndexedDB as implemented
  by the prototype). Vercel hosting does not create a shared cloud database or sync
  data between devices.
- WhatsApp reminders open a prefilled share link; they are not sent automatically.

## Keep the competition Docker setup

Do not remove `Dockerfile` or `docker-compose.yml`. The local/competition launch
command remains:

```bash
docker compose up --build
```
