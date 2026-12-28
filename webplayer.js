// Official player APIs only. No stream extraction. See tabsound.js for timing.
const libraries = {};
function sdk(spotify) {
  const callback = spotify
    ? "onSpotifyIframeApiReady"
    : "onYouTubeIframeAPIReady";
  if (libraries[callback]) return libraries[callback];
  return (libraries[callback] = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const timeout = setTimeout(() => {
      delete libraries[callback];
      reject(Error("Player timed out. Allow embeds or add the song file."));
    }, 15000);
    window[callback] = (api) => {
      clearTimeout(timeout);
      resolve(spotify ? api : window.YT);
    };
    script.onerror = () => {
      clearTimeout(timeout);
      delete libraries[callback];
      reject(Error("Player blocked. Allow embeds or add the song file."));
    };
    script.src = spotify
      ? "https://open.spotify.com/embed/iframe-api/v1"
      : "https://www.youtube.com/iframe_api";
    document.head.append(script);
  }));
}
// A clock without sound, for shared visuals whose song stays private.
export function silentPlayer(duration) {
  let at = 0,
    from = 0,
    rate = 1,
    timer;
  const now = () => performance.now() / 1000;
  const player = {
    duration,
    paused: true,
    muted: false,
    volume: 1,
    get currentTime() {
      return Math.min(duration, this.paused ? at : at + (now() - from) * rate);
    },
    set currentTime(v) {
      at = v;
      from = now();
      if (!this.paused) finish();
      this.onseeked?.();
    },
    get ended() {
      return this.currentTime >= duration - 0.01;
    },
    get playbackRate() {
      return rate;
    },
    set playbackRate(v) {
      at = this.currentTime;
      from = now();
      rate = v;
      if (!this.paused) finish();
    },
    async play() {
      if (this.ended) at = 0;
      from = now();
      this.paused = false;
      finish();
      this.onplay?.();
    },
    pause() {
      if (this.paused) return;
      at = this.currentTime;
      this.paused = true;
      clearTimeout(timer);
      this.onpause?.();
    },
    destroy() {
      this.pause();
    },
  };
  function finish() {
    clearTimeout(timer);
    timer = setTimeout(
      () => {
        player.pause();
        player.onended?.();
      },
      ((duration - player.currentTime) / rate) * 1000,
    );
  }
  return player;
}
export async function webPlayer(info, mount, ready, fail, primed, stuck) {
  if (info.direct) {
    const source = new Audio();
    source.preload = "metadata";
    source.onloadedmetadata = () => {
      if (!mount.isConnected) return;
      if (!(source.duration > 0 && Number.isFinite(source.duration)))
        return fail("A recording with a known duration is required.");
      ready(source);
    };
    source.onerror = () =>
      fail("The browser cannot play this URL. Choose the song file instead.");
    source.destroy = () => {
      source.pause();
      source.removeAttribute("src");
      source.load();
    };
    source.src = info.href;
    return source;
  }
  const spotify = info.href.includes("spotify.com");
  const lib = await sdk(spotify);
  if (!mount.isConnected) return;
  let controller,
    playing = false,
    position = 0,
    last = 0,
    started = false,
    destroyed = false,
    waiting;
  // Asked to play and still silent: say so instead of doing nothing.
  function expect() {
    clearTimeout(waiting);
    waiting = setTimeout(() => {
      if (!playing && !destroyed) stuck?.();
    }, 3500);
  }
  function tick(active) {
    if (active) clearTimeout(waiting);
    if (active !== playing) {
      playing = active;
      if (active) player.onplay?.();
      else player.onpause?.();
    }
  }
  const player = {
    spotify,
    get paused() {
      return !playing;
    },
    get ended() {
      return this.currentTime >= this.duration - 0.01;
    },
    get currentTime() {
      return spotify
        ? Math.min(
            this.duration,
            position + (playing ? (performance.now() - last) / 1000 : 0),
          )
        : controller?.getCurrentTime?.() || 0;
    },
    set currentTime(v) {
      position = v;
      last = performance.now();
      if (spotify) controller.seek(v);
      else controller.seekTo(v, true);
    },
    get muted() {
      return controller?.isMuted?.() || false;
    },
    set muted(v) {
      if (!spotify) v ? controller.mute() : controller.unMute();
    },
    get volume() {
      return spotify ? 1 : (controller?.getVolume?.() ?? 100) / 100;
    },
    set volume(v) {
      if (!spotify) controller.setVolume(v * 100);
    },
    set playbackRate(v) {
      if (!spotify) controller.setPlaybackRate(v);
    },
    async play() {
      expect();
      if (spotify) controller.play();
      else controller.playVideo();
    },
    pause() {
      clearTimeout(waiting);
      if (spotify) controller?.pause();
      else controller?.pauseVideo?.();
    },
    destroy() {
      destroyed = true;
      clearTimeout(waiting);
      controller?.destroy?.();
    },
  };
  function init(duration) {
    if (!started && !destroyed && duration > 0 && Number.isFinite(duration)) {
      started = true;
      player.duration = duration;
      ready(player);
    }
  }
  setTimeout(() => {
    if (!started && !destroyed && !(spotify && controller))
      fail(
        "The player did not answer. Press play inside it, or add the song file.",
      );
  }, 16000);
  if (spotify) {
    lib.createController(
      mount,
      {
        width: "100%",
        height: 152,
        uri: "spotify:track:" + info.href.split("/").pop(),
      },
      (c) => {
        controller = c;
        c.addListener("ready", () => {
          if (!started && !destroyed) primed?.(player);
        });
        c.addListener("playback_update", ({ data }) => {
          if (destroyed) return;
          position = data.position / 1000;
          last = performance.now();
          init(data.duration / 1000);
          tick(!data.isPaused && !data.isBuffering);
          player.onseeked?.();
        });
      },
    );
  } else {
    controller = new lib.Player(mount, {
      width: "100%",
      height: 220,
      videoId: new URL(info.href).searchParams.get("v"),
      playerVars: { playsinline: 1, origin: location.origin },
      events: {
        onReady: (e) => init(e.target.getDuration()),
        onStateChange: (e) => {
          if (destroyed) return;
          init(e.target.getDuration());
          // Loading in the middle of a song is not a pause.
          tick(e.data === 1 || (e.data === 3 && playing));
          player.onseeked?.();
          if (e.data === 0) player.onended?.();
        },
        onPlaybackRateChange: (e) => player.onrate?.(e.data),
        onError: () =>
          fail(
            "YouTube blocked playback or the video is unavailable. Try another link or add the song file.",
          ),
      },
    });
  }
  return player;
}
