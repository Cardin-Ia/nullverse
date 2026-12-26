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

The opening frame shows the demo title. Play starts at zero. Scrub the waveform, click a cue time, edit a line or nudge with minus and plus. Add cue inserts near the playhead. Change track replaces the session. Use Save project to keep the recording and edits in Album. The demo uses a 19-second excerpt starting at 1:09 from [Marion Harris’s 1918 recording of After You’ve Gone](<https://commons.wikimedia.org/wiki/File:After_You%27ve_Gone_(Harris_1918_recording).wav>), written by Turner Layton and Henry Creamer. Wikimedia Commons marks the recording public domain. The excerpt has short fades and manually timed words.

Choose Change track for MP3, WAV or M4A supported by your browser. Direct HTTPS audio links require a server permitting cross-origin reads and either a supported extension or audio MIME type. The app contacts that host. YouTube and Spotify links play through the official web players, see [Song links](#song-links). Auto uses a prominent color from embedded artwork when available. Six manual palettes work in preview and export.

## Code-style karaoke

Choose Playback Mode to play the current audio with the portrait canvas. Escape returns to the studio. **Hide controls** leaves only the picture, full screen where the browser allows it. Tap, click or press Escape to bring the controls back. On an upright phone or tablet the scene is drawn to fill the whole width. Exports keep the chosen format. The display changes “Jingle bells jingle bells jingle bell rock” into `jingle.bellsJingleBells(jingleBellRock)` in JavaScript. The editor keeps the original words. Cinema, Prism, Tape and Off control effects independently of camera motion.

For manual timing choose **Use lyrics** in Paste lyrics. Lyrics are display-only. Punctuation adds no delay. The renderer uses word timings when available, otherwise it estimates typing within a line from nearby energy rises and the beat. Drums can mislead those estimates.

## Studio

- Track accepts a dropped recording, link or the demo. Lyrics has timing tools, review flags and the current lyric settings. Use Lock selection when listening across lines. Select a step under Timing preferences to change the nudge size.
- Style sets project defaults. Creative uses language syntax, Literal keeps the words as comments and Emotional surrounds them with a code block that fits the words, such as `if (honey.drips) {`. Mixed varies syntax. Edit current lyric overrides just that line. Type a custom display template with `{words}` for the timed lyric. Nothing executes.
- Timeline supports zoom, range selection, dragging, right-edge trim, loop, split and merge. Shift-click or use Select multiple. Align selection asks before sending the selected audio and lyrics for another alignment. Beat snap uses the BPM grid. Vocal snap requires timed words. Camera keyframes interpolate scale, pan and lift. Effect at playhead adds a delayed code effect to the current lyric.
- Space plays or pauses outside form controls. F toggles playback, T starts or advances tap sync. Use Ctrl/Cmd Z to undo cue and keyframe edits and Shift with it to redo.

## Record mode

**Studio / Record** in the header, or the card on the start screen, puts the same song on a spinning record. A whole miniature world stands on the vinyl from the first second. Its traveller follows the spiral groove for exactly as long as the song lasts, and the world grows as they go: lights come on, people arrive, landmarks rise, the biggest part transforms it, and at the end the lights go out one by one. The song, lyrics and timing are shared with Studio. Nothing you change in Record alters a Studio setting.

- **What the words say appears.** Close to 300 entries know objects, actions, places, weather, body and feelings, with plurals and slang. "Sweater" knits one around the middle, "beach" brings sand and tide. A word that is denied or hated comes out grey, and a repeated line builds up. **On the words** goes from Subtle to Maximum. Under **Lyrics**, tap any word to change or remove its object.
- The **Auto Director** reads energy and positivity from the sound, genre, title and whole lines, plus themes such as cold, ocean, city or longing. One line says what it chose and why. **Also fits** shows three more looks, and **Mood** overrules it. Your mood is remembered for that song. **Shuffle** moves on, tapping any choice locks it, **All auto** lets go of every lock and **Undo** steps back.
- **YouTube and Spotify songs** keep their sound private. Nullverse finds the song in the free iTunes Search API and listens to its 30 second preview in the browser for tempo, energy and brightness. The preview is never saved, shared or exported. If nothing matches, the panel says the tempo is unknown and offers **Tap tempo**.
- **Sets** holds 34 worlds, sorted by mood, with search, favorites and **Surprise me**. A season makes the same world look different. **Look** has the rooms, desk objects, records, turntables, tonearms, colors, light and finishes. A world never gets weather that makes no sense in it.
- **Effects** has 56. **Mixed** picks a few for every part of the song, calm in verses and big at the drop. Tap effects to stack up to eight and lock them. **Strobe** and everything else stays under three flashes a second.
- **Play with it.** Drag the record to scratch, flick it to spin, pinch or scroll to zoom, drag beside it to orbit, tap a thing to make it react, tap empty vinyl to put something there.
- **Perform** fires nine pads with the keys 1 to 9 or by touch, in time with the beat. Press Record and the performance becomes part of the project. **Moments** is a timeline where objects, effects, camera moves and changes of world can be placed on a beat or a line. Both replay, share and export exactly.
- **Lyrics** shows a typing code panel, clean captions, signs inside the scene, or nothing. Hidden words still set things off.
- The record turns once every 32 beats by default, with 16, 64 and a true 33⅓ rpm to choose from.
- **Hide controls**, Playback Mode, Export, Save project, Save to Album, Backup and Share all work as in Studio. **Preview quality** is automatic and can be fixed. Exports always use full detail.
- Projects and links made before this version keep the look they had. Picking anything new, or **Bring it to the new one**, brings them over.

### Adding to it

Every list is a plain object or a small table in `record/`. Add one entry and it appears in the menus, the Auto Director, saved projects and share links. `npm test` draws every entry and fails on missing descriptions or broken numbers.

| To add         | Edit                                                  | An entry needs                                                                                                                                                                                                                               |
| -------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sung word      | `table` in `lexicon.js`                               | name, words and phrases, how it shows (an emoji, `#model` or `!change`), themes, and how much one mention tells about a song                                                                                                                 |
| Effect         | `table` in `fx.js`, drawn by `shows.js`               | name, kind of show, `calm` or `loud`, moods, themes, description                                                                                                                                                                             |
| World          | `worlds.js`, with its ground in `sets/more.js`        | what stands in the three depths, what moves and to which instrument, the traveller, desk objects, `never` for weather, `finale`, `themes` and `feel` (energy, positivity). The comment at the top of `worlds.js` explains the short notation |
| Model          | `tools/models.list.mjs`, then `tools/bake-models.mjs` | a free model and how many triangles to keep                                                                                                                                                                                                  |
| Room           | `rooms.js` or `backdrops.js`                          | `note`, `fits`, `paint(g, c, box)` for the still picture, optional `live(S)` for what moves                                                                                                                                                  |
| Desk object    | `moreThings` in `desk.js` or `things` in `objects.js` | `note`, `fits`, `draw(S, p)`                                                                                                                                                                                                                 |
| Record or deck | `records`, `bodies`, `arms` in `vinyl.js`             | `note`, `fits`, and `paint` or colors like its neighbours                                                                                                                                                                                    |
| Weather        | `skies` in `weathering.js`                            | `note`, `fits`, `air` (a name from `weather.js` and how thick), `back(S, a)` behind the record, `land(S, a)` on it                                                                                                                           |

Draw only from what `S` offers: the time `S.t`, `S.kick`, `S.snare`, `S.hat`, `S.bass`, `S.voice`, `S.level`, the part of the song `S.part` and the seeded `hash`. Never use a random number, the clock or anything kept from the last frame. That is what makes seeking, preview and export match. Models and pictures are credited in [CREDITS.md](CREDITS.md).

## Directing the scene

- In **Style**, Format sets both the monitor and the export. Portrait, landscape, square and 4:5 are saved with the project. Landscape opens the camera slightly to leave room around the active line.
- **Templates** at the top of Style set a whole look in one tap: view, scene, palette, camera, atmosphere, finish, impact, weather, cursor trail and cursor light. They never touch lyrics, timing, language or writing, and **Undo template** brings back the look from before.
- **View** switches between Close-up (the default) and 3D Editor, where the song is one file in a code editor that hangs in space: tabs, line numbers, a lit row, one color per word and a camera that swings between lines.
- **Weather & particles** adds real snow, rain, fire, leaves, fog and more. **Cursor trail** and **Cursor light** follow the cursor as it types. All start at None, and Mixed takes turns.
- Scene theme controls the set behind the lyrics. Layer Terminal, Blueprint, Film Lab, Signal, Orbital, Synthwave, Neon City, Underwater, Notebook, Chalkboard, Server Room, Cathedral or Arcade with a palette and animated atmosphere, or pick Custom to design your own from three colors, a pattern, a frame, density, speed, glow and corner text. A custom theme is saved with the project and travels with shared links. Choose a Screen finish for the final color and lens treatment. Anamorphic, VHS, 8mm Film, Glitch, Chromatic, Bloom, Halftone, Thermal, Night Vision, Pixel and Hologram move with the beat and the words. Explore looks previews themes, cameras, screen treatments, impacts and atmospheres.
- Mixed writing rotates Creative, Literal and Emotional once per three cues in a repeatable order. It works separately from Mixed syntax and language. Custom code takes precedence.
- Automatic word effects use single words and phrases like “stand tall”, “let me go” and “miss you”. New accents include Grief, Regret, Devotion, Euphoria, Panic, Rebirth, Defiance, Void, Collision, Rupture, Longing and Gravity. Click a word in Style to preview it or choose Edit word effects for manual assignments.
- Impact frames follow word starts. Auto pairs heavier accents with Burst, Slash, Halo or Iris. Override the project setting under Lyric settings. Set Impact frames to Off to suppress these hits. Choose Restrained motion and disable Word effects for calmer playback. Older projects open with impact frames off.

## Timing

- Select a row, tap a timestamp or pick a lyric in **Tap from**. Tap sync plays from the beginning for line one or starts 1.6 seconds before a later line. Tap on each vocal entrance. **Undo tap** restores the last mark and any displaced later times, then rewinds to retry. Stop ends the session. Undo timing restores the pre-session snapshot.
- The speed button opens a menu from 0.5× to 2×. Hover the speaker for the volume slider and click it to mute. On a touch screen the first tap opens the slider. Both work in Playback Mode and Tap sync. Speed and volume affect monitoring only. Each tap records the position in the recording, so the MP4 plays at the original speed.
- Paste LRC with [mm:ss.xx] lines to keep timestamps. Plain lyrics start on a placeholder grid for manual timing. Click a timestamp to seek. Shift following moves other cues by the same offset. Now takes the playhead time. Word timing lets you edit individual starts in seconds. Editing lyrics resets that line's word timing.
- **Align free** times your lyrics on your own device with no key, account or daily limit. The song is never uploaded. It isolates the voice, hears its letters and finds the one path that sings your words in order. The first run downloads about 190 MB from Hugging Face and this site and keeps it in the browser. It works best with English vocals in Chrome or Edge on a computer with a graphics chip. Without one a full song can take 10 minutes or more. Phones can run out of memory. YouTube and Spotify players keep their audio private, so for links choose **Play it and listen** and share the tab with its audio while the song plays once, or **Use the song file** just for timing. The sound is held in memory only while timing. Check the terms of the service you play from. On 20 English JamendoLyrics songs it placed 92% of words within 0.3 seconds, with a typical error of 0.05 seconds. Dense mixes and repeated ad-libs are weakest, so check ! cues.
- [Gliss alignment](https://www.gliss.pro/tools/alignment) is a separate service. Use its copy or download control and select **Import JSON** in the Track or Lyrics tab. Paste JSON or choose the file and confirm. Nullverse reads a words array with word or text and start/end in seconds, plus explicit start_ms/end_ms in milliseconds. Matching text keeps your lyric line breaks. Other imports replace lyrics and group words by punctuation, pauses and length. Use the same recording. The import itself is local.
- In Word timing, choose Auto, None or one of 62 effects beside each word. Feelings: Glow, Tears, Blood, Fracture, Heartbeat, Kisses, Anger, Loneliness, Fear, Shadow, Ghost, Hope, Confetti, Nostalgia; Nature: Fire, Ice, Ocean, Wind, Smoke, Lightning, Quake, Sun, Moon, Stars, Rainbow, Petals, Vines, Butterflies; Motion: Falling, Flying, Rush, Spiral, Bubbles, Explosion; Sound: Music, Echo, Shout, Whisper; Life: Royal, Money, Diamond, Neon, Fireworks, Holy, Clock, Eyes, Chains, Toxic, Glitch, Binary. Each effect builds, peaks and fades with the word. Neighboring words share one swell and at most three overlap. Auto uses an English keyword list plus capitalization and exclamation marks. Disable Word effects for global suppression. The scene menu includes Rain, Smoke, Embers, Storm, Aurora, Snow, Fireflies and Bokeh. Tape uses variable tracking speeds and gaps, color bleed, jitter and short horizontal tears. The time-based seed repeats on seek and export.

## Code styles

Mixed chooses among 14 patterns using the wording and line index. Select a global Code style or use Edit current lyric to override just one line. The sample shows the resulting text. Each source word owns one timed display token. Literal styles keep punctuation and capitalization. Identifier styles use camel case or underscores. Short phrases adapt patterns to the available words. These are stylized fragments and are never evaluated. Album restores line overrides and word effects.

More than 15 seconds without lyrics, at the start, between lines or at the end, fills with instrumental visuals. There are 24 scenes made of code characters, and they suit the kind of song: Electronic, Emotional, Hip-Hop, Rock, Pop or Chill. Nullverse picks the kind from the sound of an uploaded file, the genre Apple lists for the matched song, the tempo and the lyrics. This is a guess, so **Break visuals** in Style shows it and lets you choose another, or Mixed for all scenes. Scenes take turns on the beat, faster for dance music and slower for sad songs. With an uploaded file they follow its actual sound. YouTube and Spotify players do not share their sound, so linked songs use the beat grid instead. They fade out before the next lyric, appear in MP4 exports and shared links, and can be turned off with **Instrumental visuals** in Style. Effects set to Off hides them too.

Playback Mode and shared links show the song's cover art: beside the video on wide screens, next to the title on phones, and in the preview picture chat apps show. Hide controls hides it too.

Mixed is also available for Language, Motion, Effects and Theme. Language and motion change every line. Effects and theme each hold for two lines, taking turns, and dissolve into the next. Every option appears once before any repeats. Mixed motion leaves out Restrained and saves Editor Crash for the line you pick. Mixed effects leaves out Off. The order depends only on line position, so preview, shared links and MP4 match.

Languages are JavaScript, TypeScript, Python, Ruby, Java, C, HTML and Assembly. Mixed uses all eight.

Over 2,300 trigger words, with endings such as -ing and -ed and some Spanish and French, choose word effects on their own (feelings.js; effect names in catalog.js, drawings in emotions.js and moments.js). **AI picks words** is optional and off until ticked, then remembered in that browser. It sends the lyrics, never the audio, to Gemini 3.5 Flash-Lite once per set of lyrics and marks the words that carry emotion in this song. Word timing overrides any choice. Visitors get 10 checks a day each and 100 together (`FEEL_EACH`, `FEEL_DAILY`).

The pencil beside the title, or the cover itself, changes the song name and cover. New songs without a cover look one up by name in Apple's public iTunes search and use it only when the song clearly matches. Only the song name is sent. You can pick another result, use your own image or remove it. The Auto theme takes its colors from the cover unless it is black and white.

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

With pasted words, **Align with ElevenLabs** sends audio and lyrics to [Forced Alignment](https://elevenlabs.io/docs/api-reference/forced-alignment/create). Without words, **Transcribe with Gemini** sends audio to [Gemini 3.5 Transcribe](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-transcribe) via the Interactions API with verbatim word timestamps. Section labels such as [Chorus] are left out. Lines you corrected by hand are kept unless you choose otherwise. Lines marked ! had uncertain or repaired times. Each request requires confirmation and may use paid quota. The app sends recordings over 5 MB as a smaller mono AAC copy and limits Gemini to 30 minutes and upstream calls to three minutes. Cancellation stops waiting in the browser and cannot guarantee cancellation at the provider. Review sung lyrics and timestamps. API errors preserve existing cues. Automated tests simulate provider responses.

## Song links

Choose Change track, paste a YouTube, Spotify or direct audio link and the lyrics, then **Load song and lyrics**. No upload is needed. Lyrics can be plain text, LRC or Gliss JSON.

Web players do not expose their audio, so plain lyrics are timed from published line times. Nullverse sends the song title to [LRCLIB](https://lrclib.net), a free public database, and matches the times it returns to your words inside the browser. Your lyrics are not sent and your wording is kept. Lines without a match are marked !. Clear the checkbox to skip this. Without a match, use Tap sync. If a music video has a longer intro, use Shift all.

YouTube plays for everyone when the owner allows embedding. Many music videos refuse localhost but work on the published site. Spotify plays full songs only when signed in to Spotify in that browser, otherwise a 30-second clip, and controls its own speed and volume. Its clock starts on the first press of play. Live streams are unsupported. **Hide player** tucks the web player away once it has connected and the choice is kept in Album and share links. **Show player** brings it back, for example to skip an ad. YouTube’s terms ask embedded players to stay visible, so it is shown by default. Linked projects save to Album. They export without sound. Choose **Add song file** to attach your own copy, which keeps your timing and allows AI and sound.

## Share links

**Share** creates a link that opens in Playback Mode with one tap. **Download** saves the MP4 file, and Share can also send that file.

For the demo and for YouTube or Spotify songs, the whole project is compressed into the part of the link after #. Browsers never send that part to a server. For a song from your device you can upload it to your own Worker, after a confirmation that names the file. It is stored in Workers KV under a random 128-bit address for 90 days and anyone with the link can play it. **Stop sharing** removes it. Hosted links use the Worker address `/s/…`, which shows chat apps the song title and a frame from the video, then opens the player. Short links are the main choice when sharing. The long link needs no server and never expires. Long links keep the general Nullverse preview, since chat apps never receive the part after #. Without the Worker the link plays the lyrics and visuals silently. Links can be opened in the studio and edited, which never changes the original. While watching, choose **Add to Album** or **Open in studio**. In the studio, paste a link under **Album** or **Change track** to edit it or add it to Album. Each copy is separate and stays after the shared link expires.

## Album and camera

Edits autosave locally as a draft after a short pause. Choose Save project to promote it. Wait for Saved before closing. Album stores audio, cue and word timing, styles and videos in IndexedDB. Clearing site data, private browsing and browser eviction can erase them. Projects are local to this browser and origin. Download important exports. Save to Album on the export screen stores a video independently of the editable project. Search, star or duplicate projects. Delete moves an item to Trash and offers Undo. Choose Trash in the list order menu to restore items or delete them forever. Backup saves a .nullverse file with project settings, lyrics and local media or the source link. Restore imports a new copy. A backup contains private song data, so share it with care.

The offset input applies a relative shift in milliseconds, bounded by the start and end of the track. Cue Replay includes a short lead-in. Macro Track follows the current word. Beat Snap cuts on accents. Push In, Pull Back, Crane and Dutch Tilt move across each line. Whip Pan and Drop bring a line in fast. Orbit and Handheld drift. Pendulum and Pulse follow the beat. Pick a line for Editor Crash. Switching modes leaves timings alone. See [camera notes](MOTION.md) and [alignment measurements](VALIDATION.md).

## Video

Canvas 2D scene.js draws at audio.currentTime for playback and segment start + frame number / fps for export. Mediabunny muxes H.264 and AAC into MP4 at 1080 × 1920 by default. Choose portrait, landscape, square or 4:5 framing, 720/1080/1440 on the shorter side, and 24/30/60 fps. Try a five-second test before a full render. Higher settings depend on device codec and memory limits. Browser WebCodecs AVC encoding is required. AAC falls back to @mediabunny/aac-encoder WASM. No system FFmpeg required. Use an up-to-date Chrome build with H.264 support if encoding fails. Keep the tab open. Full decoded audio and finished video reside in RAM so short clips work best. Nothing posts automatically.

## Visual research

- [mezzanine.exe](https://www.instagram.com/mezzanine.exe/) — the supplied recording uses a tight skew, small color accents and a fast shift in scale. Keep previous lines dim.
- [hamko.dev](https://www.instagram.com/hamko.dev/) — the supplied recording lets the warm current line lead the eye. Use whitespace to separate phrases. I couldn't verify external creator bio links.
- [Coding lyrics reel index](https://pictame.com/en/discover/hashtag/coding-lyrics) and [Look What I Can Do](https://aditazzz.github.io/videos/look-what-i-can-do/) — public search references for code as a music video medium. Use code structure to frame a phrase.
- [Vertigo titles](https://www.artofthetitle.com/title/vertigo/) — repeat a visual motif and reserve a change of scale for the emotional turn. Here the final line pulls away.

No reference footage, platform UI or third-party songs are bundled.

## Single-file edition

Run `node portable.mjs` after npm ci to write ../Nullverse.html. Open the saved HTML in a desktop Chrome browser that permits local HTML. Playback, manual editing and export are bundled. Provider AI requires the private server.

## Private access from GitHub Pages

The browser sends a confirmed recording to a dedicated Cloudflare Worker only when the Pages build specifies its HTTPS endpoint. Neither API key is included in the site. The Worker requires a secret owner code in addition to the Pages origin. Code entry lasts until reload. Do not share this code or enter an API key into the site. Owner requests and wrong codes are capped at six per minute for each Worker instance, or per Cloudflare location when the rate limiter is bound. This is not a billing cap. Keep provider spending limits enabled.

Set it up in the Cloudflare dashboard. No command line or API token is needed.

1. Open **Workers & Pages**, choose **Create application**, then the **Hello World** Worker. Name it `nullverse-vocals` and deploy.
2. Choose **Edit code**, replace everything with [nullverse-vocals.bundle.js](nullverse-vocals.bundle.js) and deploy.
3. Under **Settings**, **Variables and Secrets**, add these with type **Secret** and deploy. `ACCESS_CODE` is a random owner code of at least 32 characters. `ELEVENLABS_API_KEY` and `GEMINI_API_KEY` (also accepts `GEMENI_API_KEY`) can be added one at a time. Each feature turns on when its key exists.
4. For hosted song links, open **Bindings**, add a **KV namespace** with the variable name `SHARES`. The free plan stops at its limits and does not bill.

5. To give visitors free AI songs, add a **D1 database** binding with the variable name `LIMITS`. Without it there are none. Defaults are 2 songs per visitor and 10 in total per UTC day. Change them with plain text variables `GUEST_EACH` and `GUEST_DAILY`. Set `GUEST_DAILY` to 0 to turn them off. Also set a credit limit on the ElevenLabs key itself, since song length affects cost.

Visitors can also enter their own ElevenLabs key for alignment. It passes through the Worker for that request, is never stored and stays in page memory until reload. Anyone can also share songs and short links without the owner code: 10 a day each, 60 a day together, up to 14 MB, kept for 30 days and at most 700 MB in total, which leaves room in the free 1 GB. The owner code allows 24 MB and 90 days. Each link has its own key, kept in the maker's Album, that lets only them or the owner change or remove it. Variables `SHARE_EACH`, `SHARE_DAILY` and `SHARE_ROOM_MB` change the limits and `SHARE_DAILY` 0 turns open sharing off. This needs the `LIMITS` database. Without it sharing asks for the owner code. Visitor counts use a keyed daily hash of the network address and are deleted when a visitor uses a song on a later day.

Or deploy from a terminal with CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN set (Edit Cloudflare Workers template): `node deploy-worker.mjs`. It creates the KV namespace, adds Cloudflare's own rate limiter, generates the owner code in ~/.nullverse-access and keeps keys added in the dashboard.

Then set VITE_WORKER_URL to the Worker origin, e.g. https://nullverse-vocals.YOUR-SUBDOMAIN.workers.dev with no trailing slash, run `npm test` and `npm run build`, and publish only dist to gh-pages. Later key changes need no rebuild. After changing vocals.mjs or provider.mjs run `npm run worker` and paste the new bundle.

Test with authorized audio and available quota. Project and video storage stays local. The Worker forwards confirmed recordings to the named provider without keeping them. Provider retention and billing rules still apply.

## Free alignment credits

Voice isolation uses the MDX-Net Voc FT model by the [Ultimate Vocal Remover](https://github.com/Anjok07/ultimatevocalremovergui) project (MIT). Letter recognition uses [wav2vec2-base-960h](https://huggingface.co/facebook/wav2vec2-base-960h) by Meta (Apache 2.0) in its ONNX conversion. Both run with [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT). Model files are pinned to one revision and checked against their SHA-256 before use.
