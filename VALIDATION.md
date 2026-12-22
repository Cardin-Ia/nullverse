# Sync comparison

Two complete public-domain recordings, with a separate manually transcribed lyric sheet for each, were converted to mono 16 kHz WAV using FFmpeg. Audio and full pasted text stay outside the repo. The [Edward Meeker recording](https://commons.wikimedia.org/wiki/File:MeekerBallGame.ogg) includes a spoken announcement, brass introduction, interlude and repeated chorus. [Bessie Smith](https://commons.wikimedia.org/wiki/File:Bessie_Smith_-_Downhearted_Blues_%281923%29.ogg) has a piano introduction, long held vowels, repeated lines and gaps.

I listened to the recordings in sections and checked short windows around the marked sung line starts. Hand marks are subjective, especially on breathy notes, and have roughly 50–150 ms uncertainty. To isolate the matcher, both versions used the same cached Wav2Vec2 scores computed in the browser at model rate. The baseline is force.js from c8f921b. No demo timings or human marks are inputs to either matcher. The two recordings were used during development, so this is a regression check, not a held-out accuracy estimate. Values are absolute errors in milliseconds for the summary, signed in the detailed tables.

Song | Marks | Median before | Median after | Worst before | Worst after
---|---:|---:|---:|---:|---:
Meeker | 14 | 335 | 125 | 10804 | 490
Smith | 18 | 1729 | 90 | 7500 | 270

The original one-letter-per-frame path could spend an entire intro matching a few letters and could not omit absent text. Its low-confidence retry pulled every line toward a uniform time grid. This caused local jumps, not a constant clock offset. On the Meeker recording the new matcher places the two chorus entrances at 38.58 and 93.94 seconds. Errors change sign in both songs, with no accumulating end-of-song drift on these marks. The 490 ms first-line miss and several uncertain starts still warrant manual review.

## Take Me Out to the Ball Game

Cue | Ear (s) | Before (s) | After (s) | After minus ear (ms)
---|---:|---:|---:|---:
1 | 13.75 | 2.946 | 14.240 | 490
2 | 16.82 | 16.994 | 16.980 | 160
5 | 26.2 | 25.071 | 25.860 | -340
6 | 29.26 | 29.460 | 29.640 | 380
9 | 38.65 | 37.336 | 38.580 | -70
10 | 41.58 | 41.304 | 41.520 | -60
11 | 44.62 | 44.570 | 44.560 | -60
12 | 47.57 | 48.057 | 48.040 | 470
17 | 69.31 | 65.573 | 69.100 | -210
18 | 72.42 | 72.026 | 72.440 | 20
21 | 81.83 | 81.665 | 81.660 | -170
25 | 93.85 | 93.950 | 93.940 | 90
27 | 99.94 | 98.960 | 99.900 | -40
31 | 111.6 | 111.526 | 111.520 | -80

## Downhearted Blues

Cue | Ear (s) | Before (s) | After (s) | After minus ear (ms)
---|---:|---:|---:|---:
1 | 12.75 | 5.250 | 12.640 | -110
4 | 20.29 | 22.184 | 20.200 | -90
5 | 25.2 | 24.929 | 25.160 | -40
7 | 31.16 | 31.442 | 31.160 | 0
8 | 37.34 | 35.210 | 37.320 | -20
11 | 48.46 | 48.596 | 48.580 | 120
14 | 60.74 | 62.283 | 60.640 | -100
16 | 72.46 | 68.435 | 72.640 | 180
18 | 84.16 | 84.227 | 84.280 | 120
20 | 95.63 | 94.066 | 95.360 | -270
22 | 107.3 | 104.186 | 107.120 | -180
24 | 118.77 | 116.691 | 118.840 | 70
26 | 130.72 | 130.698 | 130.700 | -20
28 | 142.44 | 142.442 | 142.440 | 0
30 | 153.27 | 148.694 | 153.360 | 90
32 | 164.55 | 162.561 | 164.520 | -30
34 | 175.93 | 176.309 | 175.960 | 30
36 | 187.33 | 183.864 | 187.160 | -170

## Browser verification

In Chromium the local upload path decoded a fresh WAV and accepted unmarked text for each song. A separate local Whisper Base English trial on Smith repeatedly hallucinated the same phrase. The release uses forced alignment for supplied lyrics and marks Whisper Tiny transcriptions as drafts. There is no hosted AI or API key.

For the full 129.2-second Meeker render, I manually set the first cue to 13.75 s, saved it, reloaded the page and opened the project from Album. The first letter was absent in the frame at 13.708 s and present at 13.792 s. I checked the two chorus entries at 39 and 94 seconds in the actual MP4. Correlating one-second PCM windows in the source and output gave zero sample lag at 14, 40, 70, 94 and 117 seconds. This checks mux timing independently of model accuracy.

The direct-URL test covered loading, manual LRC import, Macro Track export, download, Share fallback, saving the finished video to Album, page reload and playback. The output had zero measured audio lag at 2, 9 and 18 seconds. A separate test simulated a quota exception and verified the failure message. All three camera styles were inspected at phone viewport size. The test browser has no native file share sheet. No physical iPhone was available.

The fresh Smith UI upload returned 37 lines with word timing on 15 and estimated line timing elsewhere. The hand-mark set samples starts rather than every word. In particular the unscored "Promise me" line came in around 54.12 seconds, roughly two seconds late. Review markers and replay are important even when aggregate errors are low.

In the Editor Crash check I generated a transcript from an audio-only upload, then loaded a direct MP3, pasted six untimed lines, aligned them, selected the fourth cue for the crash, applied a whole-track offset, saved, and manually edited the first cue to 0.75 seconds. After reload the editor recovered the style, crash choice and new timing. I downloaded the MP4 and compared it byte-for-byte with the unsupported-share download. The saved video played from Album after reload. Rename and deletion were exercised on the test entry.
