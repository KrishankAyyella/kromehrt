/* ============================================================
   KROMEHRT — SITE CONFIG
   This is the only file you need to edit to update the site.
   - Swap cover art: drop a square JPG/PNG/WebP in assets/covers/
     and point `cover` at it.
   - When Spotify / Apple Music go live, paste the links in.
     Any link left as null shows as "Soon".
   ============================================================ */
window.KROME = {
  artist: 'KROMEHRT',
  // Change once you own a domain (also update index.html <head>, robots.txt, sitemap.xml)
  site: 'https://kromehrt.com',

  links: {
    soundcloud: 'https://soundcloud.com/krome-hrt',
    youtube: 'https://www.youtube.com/@KROMEHRT',
    spotify: null,      // e.g. 'https://open.spotify.com/artist/...'
    apple: null,        // e.g. 'https://music.apple.com/artist/...'
    instagram: null,    // e.g. 'https://instagram.com/kromehrt'
    tiktok: null,
  },

  tracks: [
    {
      title: 'TrapDoor',
      year: '2026',
      bpm: 150,                 // guess: set the real BPM; drives the heartbeat sync while it plays
      color: '#ff1a2d',         // heart + glow tint for this song
      cover: 'assets/covers/track-1.svg',
      effect: 'shatter',        // shatter | melt | split
      soundcloud: 'https://soundcloud.com/krome-hrt/trapdoor',
      youtube: 'vj6vrZ0xRsA',   // YouTube video ID (official audio)
      spotify: null,
      apple: null,
    },
    {
      title: 'LOOKIN4U',
      year: '2026',
      bpm: 140,
      color: '#9fb6ff',
      cover: 'assets/covers/track-2.svg',
      effect: 'melt',
      soundcloud: 'https://soundcloud.com/krome-hrt/lookin4u',
      youtube: 'Y5HBZwMV48w',
      spotify: null,
      apple: null,
    },
    {
      title: 'PRIV!LEGED R!CH',
      year: '2026',
      bpm: 160,
      color: '#ff2a8a',
      cover: 'assets/covers/track-3.svg',
      effect: 'split',
      soundcloud: 'https://soundcloud.com/krome-hrt/priv-leged-r-ch',
      youtube: 'HmSlaUmJxN4',
      spotify: null,
      apple: null,
    },
  ],
};
