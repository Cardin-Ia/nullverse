# Nullverse

A local lyric video studio. Use Node 22.12+ or Node 24 and current Chromium on localhost or HTTPS.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. To check and serve a production build run

```sh
npm test
npm run build
npm run preview -- --host 0.0.0.0
```

Open http://localhost:4173. For static Pages hosting deploy only dist, with WebAssembly content types enabled. The relative asset URLs work at a project subpath. No backend, account or API key required. The project .npmrc skips install hooks including the unused Node GPU runtime download.

## Try it

The opening poster shows a moment from the demo. Play starts at zero. Scrub the waveform, click a cue time, edit a line or nudge with minus and plus. Add cue inserts near the playhead. Change track replaces the session. Use Save project to keep the recording and edits in Album. The demo uses a 19-second excerpt starting at 1:09 from [Marion Harris’s 1918 recording of After You’ve Gone](https://commons.wikimedia.org/wiki/File:After_You%27ve_Gone_(Harris_1918_recording).wav), written by Turner Layton and Henry Creamer. Wikimedia Commons marks the recording public domain. The excerpt has short fades and manually timed words.

Choose Change track for MP3, WAV or M4A supported by your browser. Direct HTTPS audio links require a server permitting cross-origin reads and either a supported extension or audio MIME type. The app contacts that host. YouTube and Spotify links open official embeds when permitted. These previews cannot supply audio for analysis or export. Upload your own authorized audio. Auto uses a prominent color from embedded artwork when available. Six manual palettes work in preview and export.

## Code-style karaoke

Choose Playback Mode to play the current audio with the portrait canvas. Escape returns to the studio. The display changes “Jingle bells jingle bells jingle bell rock” into `jingle.bellsJingleBells(jingleBellRock)` in JavaScript. The editor keeps the original words. Cinema, Prism, Tape and Off control effects independently of camera motion.

For manual timing choose **Use lyrics** in Paste lyrics. Lyrics are display-only. Punctuation adds no delay. The renderer uses word timings when available, otherwise it estimates typing within a line from nearby energy rises and the beat. Drums can mislead those estimates.

## Timing

- Select a row, tap a timestamp or pick a lyric in **Tap from**. Tap sync plays from the beginning for line one or starts 1.6 seconds before a later line. Tap on each vocal entrance. **Undo tap** restores the last mark and any displaced later times, then rewinds to retry. Stop or Done ends the session. Undo timing restores the pre-session snapshot.
- Change speed from 0.5× through 2× during playback or timing. Tap the rate to reset. Speed and volume affect monitoring only. Each tap records the position in the recording, so the MP4 plays at the original speed.
- Paste LRC with [mm:ss.xx] lines to keep timestamps. Plain lyrics start on a placeholder grid for manual timing. Click a timestamp to seek. Shift following moves other cues by the same offset. Now takes the playhead time. Word timing lets you edit individual starts in seconds. Editing lyrics resets that line's word timing.
- [Gliss alignment](https://www.gliss.pro/tools/alignment) is a separate service. Use its copy or download control and select **Import JSON** in Nullverse. Paste JSON or choose the file and confirm. Nullverse reads a words array with word or text and start/end in seconds, plus explicit start_ms/end_ms in milliseconds. Matching text keeps your lyric line breaks. Other imports replace lyrics and group words by punctuation, pauses and length. Use the same recording. The import itself is local.
- In Word timing, choose Auto, None, Glow, Tears, Blood, Fracture, Heartbeat, Lightning, Petals or Stars beside each word. Auto uses an English keyword list plus capitalization and exclamation marks. Disable Word effects for global suppression. The scene menu includes Rain, Smoke, Embers, Storm, Aurora, Snow, Fireflies and Bokeh. Tape uses variable tracking speeds and gaps, color bleed, jitter and short horizontal tears. The time-based seed repeats on seek and export.

## Code styles

Mixed cycles through 14 patterns. Select a global Code style or use Selected lyric to override just one line. The sample shows the resulting text. Each source word owns one timed display token. Literal styles keep punctuation and capitalization. Identifier styles use camel case or underscores. Short phrases adapt patterns to the available words. These are stylized fragments and are never evaluated. Album restores line overrides and word effects.

Language references include [JavaScript operators](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Expressions_and_operators) for destructuring, optional chains and nullish coalescing, [Python expressions](https://docs.python.org/3/reference/expressions.html) for slices, comprehensions and lambdas, [Java language specification §15](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html) for method references and ternaries, and [C member access](https://en.cppreference.com/w/c/language/operator_member_access.html) for pointers and indexing.

## Optional AI server

The old in-browser recognition models were removed. Historical VALIDATION.md results describe that retired implementation. They do not measure the new providers. The public GitHub Pages site is static and has no credentials. It runs Tap sync, manual editing and JSON imports independently.

Run the private version with Node 24 on a trusted personal machine. Inject ELEVENLABS_API_KEY and/or GEMINI_API_KEY into the server process via a secret manager. Do not use a VITE_ prefix or put keys in static files.

```sh
npm ci
npm run build
node server.mjs
```

Open http://127.0.0.1:4389 on the same computer. The server serves only the compiled app and fixed API routes, binds to loopback, checks the host, origin and request header and accepts one job at a time. Do not expose this single-user server through a public tunnel. A public AI service would need authentication and spending controls. No production API credentials or chargeable requests are required for npm test.

With pasted words, **Align with ElevenLabs** sends audio and lyrics to [Forced Alignment](https://elevenlabs.io/docs/api-reference/forced-alignment/create). Without words, **Transcribe with Gemini** sends audio to [Gemini 3.5 Transcribe](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-transcribe) via the Interactions API with verbatim word timestamps. Each request requires confirmation and may use paid quota. The app limits uploads for AI to 14 MB, Gemini to 30 minutes and upstream calls to three minutes. Cancellation stops waiting in the browser and cannot guarantee cancellation at the provider. Review sung lyrics and timestamps. API errors preserve existing cues. Automated tests simulate provider responses.

## Web player

Use Change track and Load link. A readable HTTPS audio file loads into the regular editor. When the host blocks the download, try **Use web player** for browser playback. YouTube and Spotify use official iframe APIs. Play in the embed to initialize its clock. Spotify controls volume, speed and preview restrictions. YouTube sets available speeds. The providers may reject embedding, seeking, autoplay or regional access. Live streams without a finite duration are unsupported. A preview cannot be exported, sent to AI or saved to Album. Use the player's Upload audio button to attach an authorized copy. Review timing if the uploaded recording has a different intro.

## Album and camera

Use Save project for the first save. Later changes to saved projects autosave locally after a short pause. Wait for Saved before closing. Album stores audio, cue and word timing, styles and videos in IndexedDB. Clearing site data, private browsing and browser eviction can erase them. Projects are local to this browser and origin. Download important exports. Save to Album on the export screen stores a video independently of the editable project. Album supports rename, delete, replay and file sharing.

The offset input applies a relative shift in milliseconds, bounded by the start and end of the track. Cue Replay includes a short lead-in. Macro Track follows the current word. Beat Snap cuts on accents. Pick a line for Editor Crash. Switching modes leaves timings alone. See [camera notes](MOTION.md) and [alignment measurements](VALIDATION.md).

## Video

Canvas 2D scene.js draws at audio.currentTime for playback and frame number / 24 for export. Mediabunny muxes H.264 and AAC into 1080 × 1920 MP4. Browser WebCodecs AVC encoding is required. AAC falls back to @mediabunny/aac-encoder WASM. No system FFmpeg required. Use an up-to-date Chrome build with H.264 support if encoding fails. Keep the tab open. Full decoded audio and finished video reside in RAM so short clips work best. Share uses Web Share with a File or downloads the MP4 when unavailable. Nothing posts automatically.

## Visual research

- [mezzanine.exe](https://www.instagram.com/mezzanine.exe/) — the supplied recording uses a tight skew, small color accents and a fast shift in scale. Keep previous lines dim.
- [hamko.dev](https://www.instagram.com/hamko.dev/) — the supplied recording lets the warm current line lead the eye. Use whitespace to separate phrases. I couldn't verify external creator bio links.
- [Coding lyrics reel index](https://pictame.com/en/discover/hashtag/coding-lyrics) and [Look What I Can Do](https://aditazzz.github.io/videos/look-what-i-can-do/) — public search references for code as a music video medium. Use code structure to frame a phrase.
- [Vertigo titles](https://www.artofthetitle.com/title/vertigo/) — repeat a visual motif and reserve a change of scale for the emotional turn. Here the final line pulls away.

No reference footage, platform UI or third-party songs are bundled.

## Single-file edition

Run `node portable.mjs` after npm ci to write ../Nullverse.html. Open the saved HTML in a desktop Chrome browser that permits local HTML. Playback, manual editing and export are bundled. Provider AI requires the private server.

## Private access from GitHub Pages

The browser sends a confirmed recording to a dedicated Cloudflare Worker only when the Pages build specifies its HTTPS endpoint. Neither API key is included in the site. The Worker requires a secret owner code in addition to the Pages origin. Code entry lasts until reload. Do not share this code or enter an API key into the site. Requests are capped at six per minute per Cloudflare location. This is not a billing cap. Keep provider spending limits enabled.

1. Bind fresh ELEVENLABS_API_KEY, GEMINI_API_KEY (also accepts GEMENI_API_KEY), CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in the deployment environment. Use an authorized free Workers account with a workers.dev subdomain and a token scoped to edit Worker scripts. Never prefix a secret with VITE_.
2. Run `npm ci`, `npm test` and `npx wrangler deploy --dry-run`. Then run `node deploy-worker.mjs` to deploy nullverse-vocals. The helper stages the secrets in a temporary private directory and removes it after deployment. It keeps the random owner code in ~/.nullverse-access on the deployment machine.
3. Set VITE_WORKER_URL to the deployed origin, e.g. https://nullverse-vocals.YOUR-SUBDOMAIN.workers.dev with no trailing slash. Verify GET /api/status with the Origin header https://cardin-ia.github.io before building. Run `npm run build` and publish only dist to gh-pages. Without a configured Worker or local server the API controls report offline.
4. Verify that a missing owner code is rejected and test with authorized audio and available quota. Project and video storage stays local. The Worker forwards confirmed data to the named provider without persisting it. Provider retention and billing rules still apply.
