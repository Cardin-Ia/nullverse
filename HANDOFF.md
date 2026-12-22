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
With VITE_WORKER_URL unset the original clean production build matches Pages
f0be061 including assets/index-Xcgwut1W.js. Pages also has an empty .nojekyll.

## Deployment for a future authorized release

Use the existing Cloudflare account with a workers.dev subdomain. Supply fresh
ELEVENLABS_API_KEY, GEMINI_API_KEY (alias GEMENI_API_KEY), CLOUDFLARE_API_TOKEN
(Worker Scripts Edit) and CLOUDFLARE_ACCOUNT_ID via the deployment environment.
The helper generates ACCESS_CODE in ~/.nullverse-access and uploads it and
the provider keys as Worker secrets. REQUESTS is the rate limiter binding.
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
- timing.js supplies demo cues, rhythm estimates and shifts. sync.js converts Gliss JSON and provider timestamps to cues, preserving matched text.
- scene.js renders the timestamped Canvas camera, typing and crash. syntax.js maps words to language patterns. colors.js handles palettes and artwork. atmosphere.js draws weather and lighting. tape.js handles seeded VCR artifacts. emotions.js triggers word accents.
- album.js handles IndexedDB and sharing. encode.js produces portrait H.264/AAC MP4. links.js validates URLs. webplayer.js controls official embeds and browser audio.
- provider.mjs calls ElevenLabs Forced Alignment and Gemini 3.5 Transcribe. server.mjs serves the private loopback app. vocals.mjs implements the Worker. wrangler.jsonc configures it. deploy-worker.mjs stages secrets temporarily and runs Wrangler.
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
and end_offset duration strings. Errors use non-2xx status and generally an
error string. No audio persistence in the Worker. Rate limit six requests per
minute per location on a shared owner bucket, not a billing cap. Audio up to
14 MiB, MP3, WAV or M4A, required Content-Length up to 14 MiB plus 128 KiB,
lyrics up to 50,000 JS code units. Client limits transcription to 30 minutes.
Provider timeout is 180 seconds.

## Album and verification

IndexedDB Nullverse v1, store entries keyed by id. Project records have
id, type Project, name, title, media (original Blob), cues, updated (epoch ms),
demo, bpm, lang, syntax, motion, effects, glow, theme, crash and link.
Cues use t in seconds, text and optional review, words (start/end seconds),
syntax and accents by word index. Video entries have id, type Video, name,
media (MP4 File) and updated. After first save, edits autosave locally.
Clearing site data erases entries. Different origins have separate libraries.

Worker deployment and real provider calls remain unverified. Tests covered
simulated responses, access checks and a dry run. Check quotas, singing
accuracy and actual API shapes before enabling. YouTube and Spotify controls
were tested with simulated events, real streaming was blocked or inconclusive.
Embeds cannot export. Browser CORS and codec restrictions apply. Native iPhone
export and sharing remain unverified. Beat estimates can follow percussion.
Only original repository tests and public assets are included, no private
recordings, credentials, temporary browser scripts or test uploads.
