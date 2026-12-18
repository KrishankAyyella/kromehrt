/* ============================================================
   KROMEHRT — SITE CONFIG
   This is the only file you need to edit to update the site.
   - Cover art lives in assets/covers/ (square JPG, 1000x1000).
   - When Spotify / Apple Music go live, paste the links in.
     Any link left as null shows as "soon".
   - wall: the LED wall colours for each song, as [background, text]
     pairs taken from that song's cover. The first pair is the resting
     look; all four cycle on the beat while the song plays.
   - style: the lettering on the wall, matched to the cover:
     'block' (heavy condensed), 'spaced' (thin, wide) or 'gothic'.
   ============================================================ */
window.KROME = {
  artist: 'KROMEHRT',
  // Change once you own a domain (also update index.html <head>, robots.txt, sitemap.xml)
  site: 'https://krishankayyella.github.io/kromehrt',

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
      color: '#e3192c',
      cover: 'assets/covers/trapdoor.jpg',
      style: 'block',
      wall: [['#050505', '#e3192c'], ['#e3192c', '#050505'], ['#050505', '#cfcac4'], ['#cfcac4', '#050505']],
      soundcloud: 'https://soundcloud.com/krome-hrt/trapdoor',
      youtube: 'vj6vrZ0xRsA',
      spotify: null,
      apple: null,
    },
    {
      title: 'LOOKIN4U',
      year: '2026',
      bpm: 140,
      color: '#e6c79c',
      cover: 'assets/covers/lookin4u.jpg',
      style: 'spaced',
      wall: [['#0f0c09', '#e6c79c'], ['#e6c79c', '#0f0c09'], ['#0f0c09', '#fff4e0'], ['#2a2118', '#e6c79c']],
      soundcloud: 'https://soundcloud.com/krome-hrt/lookin4u',
      youtube: 'Y5HBZwMV48w',
      spotify: null,
      apple: null,
    },
    {
      title: 'PRIV!LEGED R!CH',
      year: '2026',
      bpm: 160,
      color: '#7fe57f',
      cover: 'assets/covers/privileged-rich.jpg',
      style: 'gothic',
      wall: [['#7fe57f', '#1b0f22'], ['#1b0f22', '#7fe57f'], ['#8b5fd0', '#0b0b0b'], ['#0b0b0b', '#a77ff0']],
      soundcloud: 'https://soundcloud.com/krome-hrt/priv-leged-r-ch',
      youtube: 'HmSlaUmJxN4',
      spotify: null,
      apple: null,
    },
  ],
};
