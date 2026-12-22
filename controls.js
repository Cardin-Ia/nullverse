// Compact monitoring controls. Nothing here touches cue times or exports.
import { createElement, Volume1, Volume2, VolumeX, Check } from "lucide";
export const rates = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const label = (r) => +r.toFixed(2) + "×";

export function playbackControls({ box, mute, slider, rate, menu }, media) {
  // `heard` remembers the last audible level, so unmuting has somewhere to go.
  let level = 1,
    heard = 1,
    muted = false,
    speed = 1,
    locked = false,
    gain = null;

  // iOS ignores element volume. Route through a gain node only when needed.
  function setLevel(el, v) {
    el.volume = v;
    if (!(el instanceof HTMLMediaElement) || Math.abs(el.volume - v) < 0.01)
      return;
    if (!el.src.startsWith("blob:")) return;
    try {
      if (!gain) {
        const context = new AudioContext();
        gain = context.createGain();
        gain.source = context.createMediaElementSource(el);
        gain.source.connect(gain).connect(context.destination);
        el.addEventListener("play", () => context.resume());
      }
      gain.context.resume();
      gain.gain.value = v;
    } catch {
      gain = null;
    }
  }
  function apply() {
    const el = media();
    if (locked) return;
    if (level !== 1 || el.volume !== 1) setLevel(el, level);
    el.muted = muted;
    if (el instanceof HTMLMediaElement) {
      el.preservesPitch = el.webkitPreservesPitch = true;
      // A new source resets playbackRate to this value.
      el.defaultPlaybackRate = speed;
    }
    el.playbackRate = speed;
  }
  function show() {
    const silent = muted || level === 0,
      shown = silent ? 0 : level;
    mute.replaceChildren(
      createElement(silent ? VolumeX : level < 0.5 ? Volume1 : Volume2),
    );
    mute.setAttribute("aria-label", silent ? "Unmute" : "Mute");
    mute.title = locked
      ? "Spotify controls the volume"
      : silent
        ? "Unmute"
        : "Mute";
    slider.value = shown;
    slider.setAttribute("aria-valuetext", Math.round(shown * 100) + "%");
    box.style.setProperty("--level", shown * 100 + "%");
    rate.textContent = label(speed);
    rate.setAttribute("aria-label", "Playback speed, " + label(speed));
    rate.title = locked ? "Spotify controls the speed" : "Playback speed";
    for (const item of menu.children)
      item.setAttribute(
        "aria-checked",
        String(Math.abs(item.dataset.rate - speed) < 0.001),
      );
  }
  function setVolume(v) {
    level = Math.min(1, Math.max(0, Math.round(v * 100) / 100));
    muted = level === 0;
    if (level) heard = level;
    apply();
    show();
  }
  function toggleMute() {
    if (muted || level === 0) {
      muted = false;
      level = heard;
    } else muted = true;
    apply();
    show();
  }
  function setSpeed(r) {
    speed = r;
    apply();
    show();
  }

  // Volume: hover on a mouse, tap to open on touch, focus from the keyboard.
  let touch = false,
    timer;
  const openVolume = (on) => {
    clearTimeout(timer);
    box.classList.toggle("open", on);
  };
  const closeSoon = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!box.classList.contains("dragging")) openVolume(false);
    }, 260);
  };
  box.onpointerenter = (e) => {
    if (e.pointerType === "mouse" && !locked) openVolume(true);
  };
  box.onpointerleave = (e) => {
    if (e.pointerType === "mouse") closeSoon();
  };
  mute.onpointerdown = (e) => (touch = e.pointerType !== "mouse");
  mute.onclick = (e) => {
    // Touch screens have no hover. The first tap reveals the slider.
    if (touch && e.detail && !box.classList.contains("open")) openVolume(true);
    else toggleMute();
    touch = false;
  };
  slider.onpointerdown = () => {
    box.classList.add("dragging");
    addEventListener(
      "pointerup",
      () => {
        box.classList.remove("dragging");
        if (!box.matches(":hover")) closeSoon();
      },
      { once: true },
    );
  };
  slider.oninput = () => setVolume(+slider.value);
  box.addEventListener("focusin", (e) => {
    if (e.target.matches(":focus-visible")) openVolume(true);
  });
  box.addEventListener("focusout", (e) => {
    if (!box.contains(e.relatedTarget) && !box.matches(":hover")) closeSoon();
  });
  box.addEventListener("keydown", (e) => {
    const step = {
      ArrowUp: 0.05,
      ArrowRight: 0.05,
      ArrowDown: -0.05,
      ArrowLeft: -0.05,
    }[e.key];
    if (step && !locked) {
      e.preventDefault();
      setVolume((muted ? 0 : level) + step);
    } else if (e.key === "Escape" && box.classList.contains("open"))
      openVolume(false);
    else return;
    e.stopPropagation();
  });

  // Speed: a menu of fixed steps.
  menu.replaceChildren(
    ...rates.map((r) => {
      const item = document.createElement("button");
      item.type = "button";
      item.dataset.rate = r;
      item.tabIndex = -1;
      item.setAttribute("role", "menuitemradio");
      item.append(
        createElement(Check),
        label(r) + (r === 1 ? " — Normal" : ""),
      );
      item.onclick = () => {
        setSpeed(r);
        closeMenu(true);
      };
      return item;
    }),
  );
  function closeMenu(refocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    rate.setAttribute("aria-expanded", "false");
    if (refocus) rate.focus({ preventScroll: true });
  }
  function openMenu() {
    menu.hidden = false;
    rate.setAttribute("aria-expanded", "true");
    (menu.querySelector('[aria-checked="true"]') ?? menu.children[2]).focus({
      preventScroll: true,
    });
  }
  rate.onclick = () => (menu.hidden ? openMenu() : closeMenu(true));
  rate.parentNode.addEventListener("keydown", (e) => {
    const items = [...menu.children],
      at = items.indexOf(document.activeElement);
    if (menu.hidden) {
      if (e.target === rate && /^Arrow(Up|Down)$/.test(e.key)) openMenu();
      else return;
    } else if (e.key === "Escape") closeMenu(true);
    else if (e.key === "Tab") return closeMenu(false);
    else if (e.key === "ArrowDown") items[(at + 1) % items.length].focus();
    else if (e.key === "ArrowUp") items.at(at - 1).focus();
    else if (e.key === "Home") items[0].focus();
    else if (e.key === "End") items.at(-1).focus();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!rate.parentNode.contains(e.target)) closeMenu(false);
      if (!box.contains(e.target)) openVolume(false);
    },
    true,
  );
  show();
  return {
    // Called when the audio source changes hands.
    attach(limited = false) {
      locked = limited;
      mute.disabled = slider.disabled = rate.disabled = limited;
      openVolume(false);
      closeMenu(false);
      apply();
      show();
    },
    // The provider reports the rate it actually used.
    reported(r) {
      speed = r;
      show();
    },
  };
}
