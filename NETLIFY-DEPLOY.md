# Deploy VaniKhata to Netlify from GitHub

VaniKhata is a static browser application. The deployable website is in `public/`; the Node server and Docker Compose files are retained for local use and the competition's Docker requirement.

## 1. Expected GitHub repository layout

The **repository root** should contain these items:

```text
VaniKhata/
├── netlify.toml
├── package.json
├── server.js
├── docker-compose.yml
├── Dockerfile
└── public/
    ├── index.html
    ├── app.js
    ├── styles.css
    ├── service-worker.js
    ├── manifest.webmanifest
    └── icon.svg
```

Important: `public/` must be directly inside the repository root, not accidentally nested an extra level. The file `public/index.html` is the homepage.

## 2. Netlify build settings

The root `netlify.toml` configures these values automatically:

- Base directory: repository root (leave blank in the Netlify UI)
- Build command: `npm test`
- Publish directory: `public`
- Node.js version: `20`

Netlify runs the built-in Node tests, then deploys only the `public/` directory. No API keys or `.env` file are required.

If the repository instead contains a wrapper folder like `vanikhata-prototype/public/index.html`, set Netlify's **Base directory** to `vanikhata-prototype`; keep the publish directory as `public`. Prefer moving the project contents to the repository root if you want the included root-level `netlify.toml` to be discovered without extra settings.

## 3. Trigger a fresh deploy

After committing and pushing `netlify.toml`:

1. Open the Netlify site dashboard.
2. Open **Deploys**.
3. Select **Trigger deploy → Deploy site** (or wait for the Git push to trigger a deploy).
4. Open the latest production deploy and inspect its Deploy File Explorer. It should contain `index.html`, `app.js`, `styles.css`, `service-worker.js`, `manifest.webmanifest`, and `icon.svg` at the published root.
5. Visit the site URL and hard-refresh once (Ctrl+Shift+R) to clear a stale 404 or old service-worker cache.

## 4. If the site still shows Netlify's 404 page

- Open **Project configuration → Build & deploy → Build settings** and confirm the base and publish directories.
- Check the latest deploy log for the detected `netlify.toml`, successful `npm test`, and publish directory `public`.
- In Deploy File Explorer, confirm that `index.html` exists at the top level. If it is under `public/index.html` in the deployed file explorer, the wrong directory was published.
- Confirm Netlify is building the same production branch that received your Git commit.

## 5. Microphone note

Use the deployed HTTPS URL and allow microphone permission. Netlify provides hosting, not speech recognition. Speech recognition still depends on the browser's online recognition service or a supported, installed on-device language pack.
