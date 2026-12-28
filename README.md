# Sopo Intel

A bluffing word game in Jakarta Indonesian for 3 to 10 people: on one phone or laptop, in a private room, or around a laptop or TV that everyone looks at. In a room where everyone has their own device, a chat opens from the discussion to the result. It can also run public rooms, where strangers play together with a chat. No dependencies, no database. The only things it writes down are feedback from players and daily totals.

## Run

    node server.js            # http://localhost:3000, needs Node 20+
    node server.mjs           # 127.0.0.1:3070, for the platform supervisor
    docker compose up -d      # http://127.0.0.1:3070

Run one copy only. Rooms live in memory, so a restart closes them. Files in `public/` are read once at start, so restart after changing them. The proxy must allow requests to stay open for 60 seconds and pass `cf-connecting-ip` through.

## Rounds

- In a lap everyone gives one clue. When it ends, everybody talks and the host chooses: another lap about the same word, another lap with a new word, or the vote. Three laps at most (`LAPS`).
- Every clue about the same word helps the intel. In simulated rounds with five players, a caught intel named the word three times out of four after two laps on it, and one time out of three if it had been swapped. That is what the swap is for.
- A caught intel has to name the word, or every word in order if it was swapped. One mistake is the end, or two with three players.
- When nobody knows who the intel is, a swap deals a new pair from the same category, the intel stays the same person, and there is no last guess.

## Topics

These are in `public/engine.js`:

- `CATS`: the 13 categories.
- `TOPICS`: one `T(category, name, words)` line each, with 16 different words in four rows of four. Words in a row should be close enough that one clue fits several of them, or the intel guesses too easily. Long single words are shrunk to fit, but anything over 11 letters gets hard to read on a small phone.
- `PAIRS`: two similar words each, for the mode where nobody knows who the intel is.

`public/facts.js` holds the trivia shown after a round, by topic and word. Every topic needs at least three facts, and every pair needs one about either word. Only add things you have checked.

If you remove or reorder topics, or change what a round keeps track of, raise `EDITION`, so games saved on people's phones keep their players and scores but start a fresh round.

The host picks categories in the lobby. Before each round everyone sees three topics and votes. "Acak aja" skips the vote. "Kocok ulang" brings three others: at once if the host taps it, otherwise when more than half the players ask. Until the vote on the intel opens, the host can still swap the topic, and that round doesn't count.

## Homemade cards

The mode "Kartu bikinan sendiri" (`custom`). Everyone gets one topic from `PROMPTS`, or one the host types, and writes a few answers: five each with three players, two each with eight or more. Those become the card, up to 16 words (`CARD`), and one is drawn as the secret word. The host can start early from 8 words (`ENOUGH`), and can play the same card again with another secret word. What people type stays in the room's memory: the daily totals only count the mode, and feedback says "topik bikinan sendiri". Not available in public rooms.

## Shared screen

"Main di layar ini" on a laptop or TV opens a room without taking a seat (`POST /api/create` with `screen: true`). It shows a QR code to join, then the words, what everyone said, who is ready, the result and the prizes. Cards and votes stay on the phones: `view()` gives the screen what it gives any stranger, so it can't leak a secret.

- The first phone to join is the host. The screen can do whatever the host can.
- After the last round it stays with the unmasking for seven seconds (`ENCORE`), then hands out the prizes.
- Another laptop can show a room that is already going: "Gabung room", then "Tampilin room di layar ini". It only looks.
- Phones in such a room have no chat, and only make a sound when it's their turn.
- It is laid out as 1280 by 660 or a little more, and blown up to fill whatever it is on (`measure()`, `.tv` in the styles). When you change it, look at it with ten players and three laps: that is as full as it gets.

## Laptops

From 1000 pixels wide there is another first page and most screens have two columns: the halves `.l` and `.r`, which a phone shows as one. Number keys choose, Enter or Space goes on, and the tab title says when it's your turn.

## Coming and going

- Anyone can join at any moment. Someone who comes in halfway watches the round and plays the next one.
- When everyone is waiting for a phone that has been quiet for 40 seconds (`AWAY` in `server.js`), the host gets "Lanjut tanpa …". If it was the intel's, that round doesn't count. The same phone with the same name gets its seat and points back.
- On one phone, "Pemain terakhir" brings back everyone from the last game in one tap.

## Prizes

At the end of a game: who pointed at the intel most often, who was blamed for nothing most often (both at least twice), and who slipped away most often. Two people can share one. If more are tied, nobody gets it (`DEEDS` and `awards()` in `engine.js`).

## Tutorial

Four pictures (`LESSON` in `index.html`) the first time a phone gets into a game, and from "Cara main" at any time.

## Pages to read, and search engines

`pages.js` writes two pages when the server starts, from the same tables the game plays with, so their numbers and words are always right:

- `/cara-main`: the rules, with a round about "Lele" told in full.
- `/kata-impostor`: every topic with its 16 words, and pairs for playing Undercover on paper. Those pairs (`PAPER`) must not be in `PAIRS`, or people could look up the other word during a game. A test checks that.

They have their own title, description and address, no scripts, and link to each other and to the game. The first page has a short text under its first screen that is there before any script runs (`#about` in `index.html`). `/sitemap.xml` and `robots.txt` tell search engines where everything is. The private page `/masukan` is kept out of search results.

Say only what is true there: no ratings, no player counts, no "number one". If you add a page, put it in `PAGES` and in `pages()`, and the sitemap follows.

## Feedback

"Kasih masukan" is on the first page and under every result. Players tap how fun it was, write something, or both.

- Each answer is one line of JSON in `data/feedback.jsonl`: the time, the rating (3 is best), the text, and which topic and mode was played last. No names, phone tokens or addresses.
- To read it, open `/masukan#KEY`, with the key from `data/key.txt`. The key is made on the first start, never sent in an address, and remembered by that browser. Anyone who has it can read the feedback, so keep it private. To change it, delete `key.txt` and restart.
- `data/` must be writable, survive updates and stay out of git. Set `DATA` to keep it somewhere else. If it can't be written to, the game still works and players are told their feedback wasn't saved.
- It takes 20 answers per address every ten minutes, and stops at 2 MB.

## Who plays

`/masukan`, behind the same key, also shows how much the game is played: games and rounds per day, players per game, one phone, a room or a shared screen, topics, modes and who wins.

- Totals per day in Jakarta time are kept in `data/stats.json`. No names, addresses, phone tokens or room codes, so it can't tell you who played or whether they came back.
- Only finished rounds count. One-phone games report each round to `/api/count`, so they are missed when that phone is offline, and someone who tries could add false ones (60 per address every ten minutes).

## Credit

Inspired by The Chameleon by Rikki Tahta, published by Big Potato Games. Not affiliated with them. "Cara main" says so too.

## Public rooms

**They are off by default.** To open them, uncomment `process.env.PUBLIC = 'on'` in `server.mjs` and restart. While they are off, the page doesn't offer them.

- People are put in a waiting room of up to 10. It starts 20 seconds after the fifth person arrives, or after a minute with three or four.
- There is no host. Every step has a clock (`WAIT` in `server.js`), and the two modes take turns. Clues go round twice about the same word, or once with seven or more. Topics can be redrawn twice a round.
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
- `public/qr.js`: draws the QR code. Only for short links, no library.
- `public/sfx.js`: the sounds, animal voices included, made on the spot with Web Audio.
- `public/fonts/`: Londrina Solid (cut down and renamed "Sopo Lettering", as its licence asks) and Plus Jakarta Sans, both under the SIL Open Font License in `LICENSES.txt`.
- `public/share.jpg`, `icon*`, `app.webmanifest`: the link preview, the app icon and "add to home screen". Browsers and Cloudflare keep pictures for a day, so raise the `?v=` numbers in `index.html` and `app.webmanifest` when you change one.
- `public/masukan.html`: the page for reading feedback and totals.
- `pages.js`: the pages to read and the sitemap.
- `public/robots.txt`: points search engines to the sitemap.
- `server.js`: static files, private rooms, public rooms, chat and feedback. It puts a fingerprint of each script into the page (`./art.js?v=…`), because Cloudflare makes browsers keep scripts for four hours. Nothing to raise by hand, but a script must not import another one. Each phone is sent only its own players' cards.
- `chat.js`, `blocklist.txt`: nicknames and the chat filter.
- `test.js`: run with `npm test`.
