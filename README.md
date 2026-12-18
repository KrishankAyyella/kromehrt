# KROMEHRT — official site

A static site with no build step: plain HTML, CSS and JavaScript. The chrome heart is one WebGL shader (`js/heart.js`).

## Update the site
Everything about the music lives in **`js/config.js`**:
- **Cover art:** put square JPG/PNG/WebP files (1000×1000 or larger) in `assets/covers/` and set each track's `cover`.
- **Song links:** set `soundcloud` to the song's own SoundCloud URL and `youtube` to the video ID (the part after `v=`).
- **Spotify and Apple Music:** paste the links into `links` and each track. Anything left `null` shows as "soon".
- **bpm / color / effect:** these set each song's heartbeat speed, glow colour and cover animation (`shatter`, `melt` or `split`).

## Before going live (SEO)
Live at https://krishankayyella.github.io/kromehrt/. If you get a custom domain, replace that URL in `index.html`, `robots.txt`, `sitemap.xml` and `js/config.js`.
Then add the site in Google Search Console and submit `sitemap.xml`.

## Deploy (free)
- **Netlify:** drag this folder onto https://app.netlify.com/drop.
- **Vercel:** run `npx vercel` in this folder.
- **GitHub Pages:** push the folder to a repo, then go to Settings → Pages.

## Test locally
`python3 -m http.server 8080`, then open http://localhost:8080.

## Version 2 (Anatomy + LED Wall + Red Smoke)
- `js/heart.js`: the chrome anatomical heart, rendered inside red smoke that moves away from your finger.
- `js/main.js`: each song is a full-screen LED wall that flashes on the beat while it plays. Tap the wall to "drop" it.
- The flashing is capped below 3 per second, and it turns off when the device asks for reduced motion.

## Vault (built, saved for later)
Redline (engine), Mercury and Orbit are live on the 10-directions concept board.
