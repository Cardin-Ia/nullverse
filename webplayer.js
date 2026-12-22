// Official player APIs only. No stream extraction or recording.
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
      reject(Error("Player timed out. Allow embeds or upload the track."));
    }, 15000);
    window[callback] = (api) => {
      clearTimeout(timeout);
      resolve(spotify ? api : window.YT);
    };
    script.onerror = () => {
      clearTimeout(timeout);
      delete libraries[callback];
      reject(Error("Player blocked. Allow embeds or upload the track."));
    };
    script.src = spotify
      ? "https://open.spotify.com/embed/iframe-api/v1"
      : "https://www.youtube.com/iframe_api";
    document.head.append(script);
  }));
}
export async function webPlayer(info, mount, ready, fail) {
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
      fail(
        "The browser cannot play this URL. Choose a direct audio file or upload it.",
      );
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
    destroyed = false;
  function tick(active) {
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
    set volume(v) {
      if (!spotify) controller.setVolume(v * 100);
    },
    set playbackRate(v) {
      if (!spotify) controller.setPlaybackRate(v);
    },
    async play() {
      if (spotify) controller.play();
      else controller.playVideo();
    },
    pause() {
      if (spotify) controller?.pause();
      else controller?.pauseVideo?.();
    },
    destroy() {
      destroyed = true;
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
    if (!started && !destroyed)
      fail(
        "No playback clock yet. Press play in the embed, or upload if the provider blocks playback.",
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
          tick(e.data === 1);
          player.onseeked?.();
          if (e.data === 0) player.onended?.();
        },
        onPlaybackRateChange: (e) => player.onrate?.(e.data),
        onError: () =>
          fail(
            "YouTube blocked playback or the video is unavailable. Try another track or upload audio.",
          ),
      },
    });
  }
  return player;
}
