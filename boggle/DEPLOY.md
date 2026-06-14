# Deploying Boggle (getting a public URL)

The game is a single Node service: the server serves both the WebSocket API
and the built React app, so **one deploy = one URL**. Because it uses
persistent WebSockets (Socket.io), it needs a host that runs Node — static
hosts like GitHub Pages won't work for the backend.

Pick whichever is easiest for you:

## Option A — Render (free, no card, ~3 min) ✅ recommended
1. This repo is already on GitHub.
2. Go to https://render.com → sign in with GitHub.
3. **New → Blueprint**, select this repository.
4. Render reads `boggle/render.yaml`, builds, and gives you a public
   `https://boggle-xxxx.onrender.com` URL. Share that with your friends.

> Free Render services sleep after ~15 min idle; the first hit after sleeping
> takes ~30s to wake. Fine for casual play.

## Option B — Railway (free trial credit)
1. https://railway.app → New Project → Deploy from GitHub repo.
2. Set **Root Directory** = `boggle`.
3. Build command: `npm run build` — Start command: `npm start`.
4. Railway assigns a public URL under Settings → Networking → Generate Domain.

## Option C — Any Docker host / your own VPS
```bash
cd boggle
docker build -t boggle .
docker run -p 3001:3001 boggle
# then open http://YOUR_SERVER_IP:3001
```

## Option D — Run locally, expose with a tunnel (quick & temporary)
```bash
cd boggle
npm run install:all
npm run build --prefix client    # build the React app
npm start                        # serves everything on :3001
```
Then in another terminal, with a tunneling tool of your choice:
```bash
npx localtunnel --port 3001      # or: ngrok http 3001 / cloudflared tunnel --url http://localhost:3001
```
This gives a temporary public URL that lives only while your machine + tunnel
stay running.

---

### Local development (hot reload)
```bash
cd boggle
npm run install:all
npm run dev:server   # terminal 1 — http://localhost:3001
npm run dev:client   # terminal 2 — http://localhost:5173 (proxies to server)
```
