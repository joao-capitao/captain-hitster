# ⚓ Captain Hitster

A personal, home-made version of the Hitster music game, powered by your own Spotify Premium account.

- **Card maker** (`/cards.html`): load one of your Spotify playlists, fix release years, print QR cards on A4 (15 per sheet, 5.5 cm, double-sided).
- **Scanner** (`/`): open it on your phone, scan a card, and the song starts on your TV/speaker/computer through Spotify Connect. The phone only shows "Playing…" until you tap **Reveal**.

The QR codes contain a private code (`HST1:<track id>`), not a Spotify link, so a normal phone camera can't give the song away.

## 1. Spotify app (one time)

1. Go to <https://developer.spotify.com/dashboard> and open your app.
2. **Settings → Redirect URIs** should contain:
   - `http://127.0.0.1:5173/callback` (for running on your computer)
   - `https://<your-github-username>.github.io/my-hitster/callback` (for the phone version, add this after step 3)
3. **User Management**: add the email of every Spotify account that will log in (max 5, all need Premium to play music).

## 2. Run it on your computer

Needs [Node.js](https://nodejs.org) 20 or newer.

```bash
cp .env.example .env      # then paste your Client ID into .env
npm install
npm run dev
```

Open <http://127.0.0.1:5173/cards.html> (use `127.0.0.1`, not `localhost`, as Spotify requires it).

Want to see the card layout without logging in? Open <http://127.0.0.1:5173/cards.html?demo>.

## 3. Put it online for your phone (GitHub Pages)

The camera and Spotify login only work over HTTPS, so the phone version runs on GitHub Pages:

1. Push this repo to GitHub (name it `my-hitster`, or use your own name and adjust the redirect URI).
2. Repo **Settings → Secrets and variables → Actions → Variables → New repository variable**:
   name `SPOTIFY_CLIENT_ID`, value = your Client ID.
3. Repo **Settings → Pages → Source: GitHub Actions**.
4. Push to `main` (or run the workflow from the **Actions** tab). Your app is then at
   `https://<your-github-username>.github.io/my-hitster/`.
5. Add `https://<your-github-username>.github.io/my-hitster/callback` to the Redirect URIs in the Spotify dashboard.

## Playing

1. Open Spotify on the device that should play the music (TV, speaker, laptop). Play and pause any song once so it's "awake".
2. On your phone, open the scanner, log in, choose that device, and tap **Scan a card**.
3. Place the card on your timeline, tap **Reveal** or flip the card, and check.

Tip: don't pick the phone itself as the playback device. Its lock screen and notifications would show the song.

## Adding songs later

Add songs to your playlist, press **Load songs** again in the card maker, tick **Only songs not printed yet**, and print. After printing, press **Mark these as printed**. Year fixes and "printed" marks are saved in that browser.

## Notes

- Only the **Client ID** goes in `.env`. Never put the Client secret in this project; it isn't needed (the app uses PKCE login).
- `.env` is in `.gitignore`, so it is never committed.
- Spotify's year is often from a remaster or compilation. The card maker marks likely cases with ⚠. Check those before printing.
