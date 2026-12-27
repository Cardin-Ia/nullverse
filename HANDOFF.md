# Nullverse developer handoff

Node v24.22.3, npm 11.19.1. Run from the repository root.

```sh
npm ci
npm test
npm run dev
# Stop Vite before continuing
npm run build
npm run preview -- --host 127.0.0.1
# Optional private app with the compiled frontend
node server.mjs
# Optional standalone HTML in the parent directory
node portable.mjs
```

Dev uses localhost port 5173, preview 4173, private app http://127.0.0.1:4389.
Pages also has an empty .nojekyll.

## Deployment for a future authorized release

The README covers the dashboard setup, which pastes
nullverse-vocals.bundle.js. To deploy from a terminal instead, use the
existing Cloudflare account with a workers.dev subdomain. Supply
CLOUDFLARE_API_TOKEN (Edit Cloudflare Workers template) and
CLOUDFLARE_ACCOUNT_ID via the deployment environment. ELEVENLABS_API_KEY and
GEMINI_API_KEY (alias GEMENI_API_KEY) are optional there. They can be added in
the dashboard at any time and later deploys keep them. /api/status then turns
on without a rebuild. The helper generates ACCESS_CODE in ~/.nullverse-access
and uploads it as a Worker secret. REQUESTS limits owner calls, READS limits
opening shared songs, SHARES is the KV namespace, created on first deploy.
Never publish that file, keys or tokens. Rotate previously exposed credentials.

```sh
npx wrangler deploy --dry-run
node deploy-worker.mjs
read -r -p "Deployed HTTPS workers.dev origin without trailing slash: " VITE_WORKER_URL
export VITE_WORKER_URL
curl -fsS -H 'Origin: https://cardin-ia.github.io' "$VITE_WORKER_URL/api/status"
npm test
npm run build
```

Confirm both flags and perform authorized end-to-end tests before releasing.
Vite embeds only the public VITE_WORKER_URL via import.meta.env. The client
accepts https://nullverse-vocals.SUBDOMAIN.workers.dev on the Pages origin.
Rebuild if it changes. To reproduce the current offline version instead,
run `unset VITE_WORKER_URL && npm run build`.

For a separately authorized Pages deployment only, from a clone with remote
origin pointing at Cardin-Ia/nullverse, use an isolated worktree. No source
merge or force push. These commands were not used for the source handoff.

```sh
set -e
git fetch origin gh-pages
release=$(mktemp -d)
git worktree add --detach "$release" FETCH_HEAD
git -C "$release" rm -r --quiet .
cp -R dist/. "$release/"
touch "$release/.nojekyll"
git -C "$release" add -A
git -C "$release" commit -m "Publish verified Nullverse build"
git -C "$release" push origin HEAD:refs/heads/gh-pages
git worktree remove "$release"
```

## Files

- index.html and style.css define studio, playback and dialogs. app.js coordinates transport, Tap Sync, editing, consent, imports, Album and export.
- interlude.js finds stretches over 15 seconds without lyrics and draws their scenes. stages.js holds the scenes made for one kind of song, genre.js decides the kind. sound.js reads the spectrum of the recording at any moment.
- timing.js supplies demo cues, rhythm estimates and shifts. sync.js converts Gliss JSON and provider timestamps to cues, preserving matched text.
- scene.js renders the timestamped Canvas camera, typing and crash. syntax.js maps words to language patterns. colors.js handles palettes and artwork. glyphs.js caches character sprites and seeded noise. atmosphere.js draws weather and light from characters. tape.js handles seeded VCR artifacts. emotions.js detects feelings and draws word accents. Every effect is a pure function of time.
- controls.js runs the volume and speed controls. autotime.js parses LRC, cleans titles and matches published line times to pasted lyrics. vocalfit.js turns provider timestamps into cues. sharelink.js packs and validates shared projects.
- album.js handles IndexedDB and sharing. encode.js produces portrait H.264/AAC MP4. links.js validates URLs. webplayer.js controls official embeds and browser audio.
- provider.mjs calls ElevenLabs Forced Alignment and Gemini 3.5 Transcribe. server.mjs serves the private loopback app. vocals.mjs implements the Worker and worker.mjs is its entry. bundle-worker.mjs builds nullverse-vocals.bundle.js, and npm test fails when that file is stale. wrangler.jsonc configures it. deploy-worker.mjs stages secrets temporarily and runs Wrangler.
- record/ is Record mode, see below. test-record.mjs and test-live.mjs check it.
- test.mjs includes regression tests, synthetic fixtures and mocked provider responses. vite.config.js configures workers. portable.mjs builds standalone HTML. package.json defines scripts and dependencies, package-lock.json pins them, .npmrc disables install hooks and .gitignore excludes generated and private files.
- public contains the licensed demo and icons. fonts contains the original Fontsource WOFF and WOFF2 files and licenses. The source imports the matching locked npm packages.
- README.md covers operation and credits. MOTION.md records visual research. VALIDATION.md describes the retired local matcher.

## Worker protocol

Only Origin https://cardin-ia.github.io is allowed. OPTIONS handles preflight.
GET /api/status returns JSON with boolean align and transcribe flags indicating
configured bindings, not verified provider access. POST /api/align requires
multipart fields audio (File) and lyrics (nonblank string). POST /api/transcribe
needs audio only. Include Authorization Bearer with the private owner code and
X-Nullverse set to confirm. The editor prompts per file and holds the code in
memory. The Worker uses timing-safe comparison. The loopback server uses local
host and origin checks instead of Bearer auth.

Both return JSON with a words array. ElevenLabs entries have text and numeric
start/end seconds. Gemini word_info annotations use text and start_offset
and end_offset duration strings. ElevenLabs replies also carry characters as
[text, start, end]. Errors use non-2xx status and an error string that never
includes provider text. Audio sent to align or transcribe is not stored. Rate limit six requests per
minute per location on a shared owner bucket, not a billing cap. Audio up to
14 MiB, MP3, WAV or M4A, required Content-Length up to 14 MiB plus 128 KiB,
lyrics up to 50,000 JS code units. Client limits transcription to 30 minutes.
Provider timeout is 180 seconds.

POST /api/share stores an application/octet-stream body up to 24 MiB and
returns { id, days }. POST /api/share/ID replaces it and DELETE removes it.
The reply also has key. Creating needs no authorization within the visitor
limits (D1 table shares). Changing or removing needs Authorization Share KEY or
the owner code. GET /api/share/ID needs only the Pages origin.

POST /api/feel takes JSON { lines: [text] } and returns { picks: [[line, word,
effect]] } from Gemini. Visitor checks are counted in the D1 table checks.
The body is a four-byte length, the folded project as JSON, then the audio.
KV can serve a removed song for up to a minute from its cache.

## Album and verification

IndexedDB Nullverse v1, store entries keyed by id. Project records have
id, type Project, name, title, media (original Blob), cues, updated (epoch ms),
demo, bpm, origin, lang, syntax, motion, effects, glow, theme, crash, link and
hosted. Linked songs have media null and reconnect from link. Cues use t in
seconds, text and optional review, fixed (corrected by hand), words
(start/end seconds, letters as 0 to 1 phases), syntax and accents by word index. Video entries have id, type Video, name,
media (MP4 File) and updated. After first save, edits autosave locally.
Clearing site data erases entries. Different origins have separate libraries.

The deployed Worker was tested once per provider with the 19-second sample song.
Both returned word times. Longer songs and quotas remain unverified. On the published origin, YouTube playback, line timing,
shared links, 1080 × 1920 export with sound and Album reopening were tested in
Chromium. Spotify was tested signed out, which gives a 30-second clip. Native
iPhone export and sharing remain unverified. Beat estimates can follow
percussion.
Only original repository tests and public assets are included, no private
recordings, credentials, temporary browser scripts or test uploads.

## Word effects

There are 50. `catalog.js` holds the names, menu groups and meanings (also sent to the AI check). The first 13 are drawn in `emotions.js`, the other 37 in `moments.js`, one self-contained entry each: timing, word color, camera and grade, letter motion, surroundings. To add one, add it to both files and give it trigger words in `feelings.js`; `npm test` checks the rest. A new effect works at once for the word list and the menu. The AI check can choose it only after `nullverse-vocals.bundle.js` is pasted into the Worker again.

- `finishes.js` holds the moving screen finishes and the newer impact frames, `worlds.js` the newer scene themes and the Custom theme with its validator `cleanTheme`, `states.js` the code blocks of Emotional writing.

## Views, weather, cursor effects and templates

- `editor.js` draws the 3D Editor view. It projects each letter itself. `scene.js` still draws Close-up.
- `weather.js` and `cursor.js` hold the particle and light menus. Everything is a function of time, so seeking and export repeat exactly. New entries appear in the menus by themselves.
- `templates.js` lists the looks. A template may only set the keys in `base`.
- New state fields `view`, `weather`, `trail` and `light` default to the old look. `looks.js` pins the palettes that Mixed uses, so adding palettes does not recolor old songs.

## Record mode

`scene.js` hands over to `record/stage.js` when `state.record.on` is set. Everything else in the app, the exporter included, still calls `draw`.

There are two looks. A project with `studio.record.v` of 2 is drawn by `live.js` and directed by `read.js`. Anything older is drawn by `still` in `stage.js` and directed by `director.js`, exactly as it was, and must stay that way. `triggers.js`, `effects.js`, `way.js` and the first 18 files in `sets/` serve both.

- `song.js` listens once: kicks, snares, hats, parts of the song, how far the traveller has come. Without audio the parts are laid out to the lyrics, and version 2 never leaves a song in one long part.
- `worlds.js` says what stands and moves in all 34 worlds, `world.js` lays it out and draws it, `cast.js` draws models and people, `traveller.js` the traveller. `sets/more.js` paints the ground and landmarks of the newer worlds. `mesh.js` turns a model into a picture once per angle and keeps it.
- `lexicon.js` is the word library, `spell.js` finds words, phrases and denials in the lyrics and times them, `shows.js` draws scene changes, `fx.js` lists the effects and decides what Mixed plays in each part.
- `read.js` scores energy, positivity and themes. `ear.js` listens to a recording and `../preview.js` to a song's iTunes preview. Only the numbers are kept, as `ear`.
- `play.js` handles gestures and the tray, `pads.js` Perform, `timeline.js` Moments, `wordlist.js` the words, `panel.js` the rest. Everything a person places is a moment: `{ t, k, n }` for time, kind and name in `studio.record`, checked by `settings.js`.
- Full-screen tints, mist and glow are only noted by effects (`S.tints`, `S.veil`, `S.mist`) and laid on together at the end of the frame. Paint them that way. One extra full-screen pass costs more than all the houses.
- `S` is one frame, built from the time alone. Pinned moods live in this browser under `nullverse-moods`, preview quality under `nullverse-quality`.
- `pace.js` lowers the preview's resolution when frames run late. Exports never use it.
- `test-record.mjs` draws every entry against a canvas that only writes down its orders. `test-live.mjs` does the same for version 2: every world is full at 5 seconds, every word and effect draws, nothing flashes more than three times a second, the same moment is always the same picture, and `fixtures-record.mjs` holds 23 made-up songs the Auto Director must read correctly.
- `record/art/` is baked by hand with `tools/`. The packs and tools are not dependencies. Sources are in CREDITS.md.

## Free on-device alignment

`listen.js` runs the job: model download, check and cache, a pool of `voice-worker.js` workers, then `match` in `voicedsp.js`. Voice isolation uses WebGPU with one worker when a real graphics adapter exists and falls back to WebAssembly workers. Letters always use WebAssembly. Each WebAssembly worker needs about 1.1 GB, so devices reporting under 8 GB get one. `tabsound.js` hears a shared tab for link songs and places sound on the player's clock. Results go through `vocalfit.fit` like every other provider. The match settings were tuned on 10 JamendoLyrics songs and checked on 10 others.

## Record mode v3

- Words build solids: `record/things.js` and `record/shapes.js` hold them, `record/group.js` draws them in the set's own light. `record/pictures.js` is for menu icons only; `test-live.mjs` checks that no drawing path imports it.
- `record/layouts.js` gives each set a plan (streets, coast, islands, canyon, terraces and so on), its landmarks and the spots where words build. `record/terrain.js` raises ground and walls.
- `record/read.js`: `families` ties kinds of music to sets, `needs` says what a set must hear about, `scoreOf` returns every part of a score by name. A pick kept before the genre was known is made again when it arrives.
- Small pieces are lit against the land under them (`landLight` in `vinyl.js`, `apart` in `cast.js`). The usual one clears 1.5:1 on nearly every set, and a few on most sets still fall below it.
