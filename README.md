# Sopo Intel

A bluffing word game for 3 to 8 people, on one phone or several. No dependencies, no database.

## Run

    node server.js            # http://localhost:3000, needs Node 20+
    docker compose up -d      # http://127.0.0.1:3070

## Put it on sopointel.akmalariq.dev

1. Copy this folder to the VPS and run `docker compose up -d --build`. If port 3070 is taken, change it in `docker-compose.yml`.
2. Point your reverse proxy at it. Caddy:

       sopointel.akmalariq.dev {
           reverse_proxy 127.0.0.1:3070
       }

   nginx: `proxy_pass http://127.0.0.1:3070;` with `proxy_read_timeout 60s;` (requests wait up to 25 seconds for news).
3. Add a DNS record for `sopointel` in Cloudflare, the same way as your other apps.
4. Check `https://sopointel.akmalariq.dev/health`.

Run one copy only. Rooms live in memory, so a restart closes any open rooms; they also close after three idle hours.

## Files

- `server.mjs`: starts the server on 127.0.0.1:3070, for the platform supervisor.
- `public/engine.js`: rules and topics, shared by browser and server. Add a topic with one `T(pack, category, name, words)` line of 16 words, at the end of the list. Categories are in `CATS`.
- `public/index.html`: the whole interface.
- `server.js`: static files and rooms. Each phone is sent only its own players' cards.
- `test.js`: run with `npm test`.
