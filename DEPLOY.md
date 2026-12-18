# Put Kinetiq on your iPad and Android phone

## 1. Host it (pick one)

**Render (easiest, free tier)**
1. Upload this folder to a new GitHub repository.
2. render.com → New → Blueprint → select the repo. `render.yaml` does the rest.
3. Optional: add `AI_API_KEY` in the service's Environment tab.
4. You get an `https://kinetiq-xxxx.onrender.com` link.
   (Free tier sleeps when idle; the first open can take ~30 s. The app itself works offline once installed.)

**Railway / Fly.io**: both detect the included `Dockerfile` automatically. Port is 3000.

## 2. Install on your devices
- **iPad (Safari):** open the link → Share → **Add to Home Screen**.
- **Android (Chrome):** open the link → menu → **Install app**.

Open it once online so the offline solver and OCR engine cache. After that it works like a normal app.

## Test locally first (optional)
    npm install
    npm run build
    npm run preview     # http://localhost:3000
