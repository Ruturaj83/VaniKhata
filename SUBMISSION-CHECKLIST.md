# Round 2 submission checklist

## 1. Code on GitHub — project prepared, publishing still required

- [x] Original custom application code (well over 300 lines)
- [x] `Dockerfile`
- [x] `docker-compose.yml`
- [x] App listens on `0.0.0.0:3000`; Compose maps `3000:3000`
- [x] Main screen starts without `.env`, API keys or third-party service credentials
- [x] `.env.example` lists the optional `PORT` variable
- [x] Parser/ledger tests included (`npm test`)
- [ ] Create a GitHub repository and make it public
- [ ] Push this project to the public repository
- [ ] Test from a clean clone using `docker compose up --build`

## 2. YouTube demo — still required

- [ ] Record a live voice interaction; show the microphone permission and real spoken input
- [ ] Show a credit transaction, customer disambiguation, spoken confirmation and saved balance
- [ ] Show a payment received and the updated balance
- [ ] Ask for the daily outstanding summary
- [ ] Show a customer reminder preview and WhatsApp share link
- [ ] Keep the video public or unlisted and no longer than 3 minutes

## 3. Pitch deck PDF — still required

- [ ] Export a PDF of no more than 30 pages and 10 MB
- [ ] Ensure important information is selectable text, not only text embedded in images
- [ ] Cover the problem and solution
- [ ] Explain target users and addressable market
- [ ] List voice providers, speech models and other third-party dependencies, with cost and availability risks
- [ ] Explain the go-to-market plan and how the first shops will be reached

## 4. Optional live link

- [ ] Host the same prototype at a public URL with no login
- [ ] Use HTTPS so browser microphone access can work on the deployed site
- [ ] Keep it reachable during evaluation

The project bundle contains the app source, Docker setup, README, and tests. It does not contain a published GitHub repository, hosted live URL, YouTube video, or pitch deck PDF.
