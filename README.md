# Sopo Intel

A bluffing word game in Jakarta Indonesian for 3 to 10 people: on one phone or in a private room. It can also run public rooms, where strangers play together with a chat. No dependencies, no database.

## Run

    node server.js            # http://localhost:3000, needs Node 20+
    node server.mjs           # 127.0.0.1:3070, for the platform supervisor
    docker compose up -d      # http://127.0.0.1:3070

Run one copy only. Rooms live in memory, so a restart closes them. Files in `public/` are read once at start, so restart after changing them. The proxy must allow requests to stay open for 60 seconds and pass `cf-connecting-ip` through.

## Rounds

- Clues go round once, twice (the usual) or three times. The host sets it before a round, and can add a lap during the discussion.
- Every lap has its own secret word. More clues about one word would only give it away. A caught intel has to name the word of every lap. One mistake is the end, or two with three players.
- When nobody knows who the intel is, everyone keeps one word for the whole round, and there is no last guess.

## Topics

These are in `public/engine.js`:

- `CATS`: the 13 categories.
- `TOPICS`: one `T(category, name, words)` line each, with 16 different words in four rows of four. Words in a row should be close enough that one clue fits several of them, or the intel guesses too easily. Long single words are shrunk to fit, but anything over 11 letters gets hard to read on a small phone.
- `PAIRS`: two similar words each, for the mode where nobody knows who the intel is.

`public/facts.js` holds the trivia shown after a round, by topic and word. Every topic needs at least three facts, and every pair needs one about either word. Only add things you have checked.

If you remove or reorder topics, raise `EDITION`, so games saved on people's phones keep their players and scores but start a fresh round.

The host picks categories in the lobby. Before each round everyone sees three topics and votes. "Acak aja" skips the vote. "Kocok ulang" brings three others: at once if the host taps it, otherwise when more than half the players ask. Until the vote on the intel opens, the host can still swap the topic, and that round doesn't count.

## Public rooms

**They are off by default.** To open them, uncomment `process.env.PUBLIC = 'on'` in `server.mjs` and restart. While they are off, the page doesn't offer them.

- People are put in a waiting room of up to 10. It starts 20 seconds after the fifth person arrives, or after a minute with three or four.
- There is no host. Every step has a clock (`WAIT` in `server.js`), and the two modes take turns. Clues go round twice, or once with seven or more. Topics can be redrawn twice a round.
- Someone who misses two moves in a row, or whose phone is gone for 30 seconds, loses their seat.

### Safety

- Players confirm they are 18 or older. This is only a button, not a check.
- Nicknames are handed out, never typed.
- `chat.js` refuses links, long numbers, account handles and anything in `blocklist.txt`. Messages are limited to 140 characters and a few every ten seconds.
- Anyone can be muted or reported. Reports from half the other players (at least two) remove someone and keep that browser out of public rooms for an hour.
- Chat is never stored, except that each report writes one line to the server log with the nickname and their last few messages. Find them with `grep '"report"'` on the app's log, and read them regularly.

## Files

- `public/engine.js`: rules, topics and word pairs, shared by browser and server.
- `public/facts.js`: the trivia.
- `public/index.html`: every screen, the styles and the animations.
- `public/art.js`: the banner, the intel, the ten animals and the icons, all drawn in SVG. `FACES` and the animals are in the same order as `VOICES` in `sfx.js`.
- `public/sfx.js`: the sounds, animal voices included, made on the spot with Web Audio.
- `public/fonts/`: Londrina Solid (cut down and renamed "Sopo Lettering", as its licence asks) and Plus Jakarta Sans, both under the SIL Open Font License in `LICENSES.txt`.
- `public/share.jpg`, `icon*`, `app.webmanifest`: the link preview, the app icon and "add to home screen". Browsers and Cloudflare keep pictures for a day, so raise the `?v=` numbers in `index.html` and `app.webmanifest` when you change one.
- `server.js`: static files, private rooms and public rooms. Each phone is sent only its own players' cards.
- `chat.js`, `blocklist.txt`: nicknames and the chat filter.
- `test.js`: run with `npm test`.
