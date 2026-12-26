// What the words do to the little world. Each entry is one event: the words that
// set it off, the word effects from the Studio that mean the same, and how long
// it takes to rise, hold and let go. Add an entry here, answer to its name in a
// set or in effects.js, and it works everywhere.
import { accentFor } from "../emotions.js";
import { formsOf } from "../feelings.js";
import { ease } from "../glyphs.js";

const list = (s) => new Set(s.trim().split(/\s+/));
export const triggers = {
  rain: {
    says: "the rain starts",
    code: "rain.start()",
    words: `rain raining rainy storm pour pouring drizzle umbrella wet flood`,
    from: ["Tears"],
    time: [0.6, 3.4, 3.2],
  },
  storm: {
    says: "lightning strikes",
    code: "sky.strike()",
    words: `thunder lightning electric shock voltage strike struck`,
    from: ["Lightning", "Quake"],
    time: [0.04, 0.3, 1.4],
  },
  fire: {
    says: "fires catch",
    code: "fires.light()",
    words: `fire flame flames burn burning burned blaze ember embers torch heat hot lit ignite`,
    from: ["Fire"],
    time: [0.25, 2.2, 2.6],
  },
  drive: {
    says: "the traveller speeds up",
    code: "{hero}.speed = 1.8",
    words: `drive driving ride riding race racing run running fast faster speed rush highway road roads wheel wheels gas engine chase go gone`,
    from: ["Rush"],
    time: [0.3, 1.8, 1.8],
  },
  home: {
    says: "the lights at home come on",
    code: "home.lights(True)",
    words: `home house door doorstep window room bed shelter porch return returning kitchen`,
    from: ["Devotion"],
    time: [0.4, 2.6, 2.6],
  },
  alone: {
    says: "the town goes dim",
    code: "town.dim(0.2)",
    words: `alone lonely empty nobody silence silent leaving left leave quiet hollow goodbye nowhere`,
    from: ["Loneliness", "Void", "Longing", "Grief"],
    time: [0.7, 2.4, 3],
  },
  love: {
    says: "hearts rise",
    code: "hearts.rise()",
    words: `love loved lover loving heart hearts baby darling honey romance kiss kisses kissing adore yours`,
    from: ["Heartbeat", "Kisses"],
    time: [0.15, 1.2, 2.2],
  },
  fly: {
    says: "the traveller lifts off",
    code: "{hero}.lift(0.4)",
    words: `fly flying flew flight float floating wings wing sky skies air higher lift soar rise rising above`,
    from: ["Flying", "Butterflies", "Rebirth", "Hope"],
    time: [0.6, 1.6, 1.6],
  },
  night: {
    says: "the moon grows",
    code: "moon.grow(1.2)",
    words: `night nights midnight tonight moon moonlight evening dusk dark darkness nighttime`,
    from: ["Moon"],
    time: [0.5, 2, 2.6],
  },
  dark: {
    says: "the power dips",
    code: "power.dip()",
    words: `black blackout shadow shadows blind gloom`,
    from: ["Shadow", "Fear"],
    time: [0.1, 1.2, 1.6],
  },
  sun: {
    says: "warm light pours in",
    code: "sun.warm(0.9)",
    words: `sun sunlight sunshine sunrise morning day daylight dawn summer sunny golden bright warm warmth`,
    from: ["Sun", "Rainbow", "Holy"],
    time: [0.7, 2.4, 3],
  },
  stars: {
    says: "stars come out",
    code: "stars.out()",
    words: `star stars starlight wish wishes dream dreams dreaming dreamer magic heaven heavens universe galaxy`,
    from: ["Stars", "Diamond"],
    time: [0.3, 2, 2.6],
  },
  lights: {
    says: "every window lights up",
    code: "windows.on()",
    words: `light lights city cities town street streets neon glow glowing shine shining party club downtown skyline`,
    from: ["Neon", "Royal"],
    time: [0.12, 1.6, 2],
  },
  snow: {
    says: "snow falls",
    code: "snow.fall()",
    words: `snow snowing winter cold freeze freezing frozen ice icy frost christmas snowflake`,
    from: ["Ice"],
    time: [0.6, 3, 3.4],
  },
  bloom: {
    says: "petals drift by",
    code: "petals.drift()",
    words: `flower flowers rose roses bloom blooming blossom garden spring petals`,
    from: ["Petals", "Vines"],
    time: [0.4, 2.2, 2.6],
  },
  dance: {
    says: "everything jumps",
    code: "town.jump()",
    words: `dance dancing dancer jump jumping bounce hop groove move moving shake shaking song sing singing music beat rhythm bass drum drums`,
    from: ["Music", "Euphoria"],
    time: [0.08, 1.8, 1.4],
  },
  boom: {
    says: "a shockwave runs down the grooves",
    code: "groove.shock()",
    words: `boom bang crash explode explosion bomb drop drops smash hit break breaking broke fight war kill gun loud scream screaming shout`,
    from: [
      "Explosion",
      "Collision",
      "Anger",
      "Shout",
      "Defiance",
      "Fracture",
      "Rupture",
      "Blood",
      "Panic",
    ],
    time: [0.02, 0.25, 1.1],
  },
  party: {
    says: "confetti falls",
    code: "confetti.drop()",
    words: `celebrate celebration cheers champagne birthday win winning winner champion money gold rich diamonds hooray`,
    from: ["Confetti", "Fireworks", "Money"],
    time: [0.1, 1.8, 2.4],
  },
  fall: {
    says: "the world sinks and comes back",
    code: "town.sink(0.5)",
    words: `fall falling fell down drown drowning sink sinking low lower heavy`,
    from: ["Falling", "Gravity"],
    time: [0.35, 0.9, 1.4],
  },
  wind: {
    says: "wind pushes through",
    code: "wind.push()",
    words: `wind winds breeze blow blowing breath breathe breathing leaves autumn storming`,
    from: ["Wind", "Feathers"],
    time: [0.3, 1.8, 2.2],
  },
  ocean: {
    says: "ripples spread",
    code: "groove.ripple()",
    words: `ocean sea waves wave water river tide shore beach swim swimming tears tear cry crying`,
    from: ["Ocean", "Bubbles", "Regret"],
    time: [0.3, 2, 2.4],
  },
  smoke: {
    says: "mist rolls in",
    code: "mist.roll()",
    words: `smoke smoking haze hazy fog foggy mist ghost ghosts haunted haunt cloud clouds`,
    from: ["Smoke", "Ghost", "Toxic", "Whisper"],
    time: [0.6, 2.4, 3],
  },
  time: {
    says: "the lights sweep round like a clock",
    code: "lights.sweep()",
    words: `time clock hour hours minute minutes forever always spin spinning turn turning round around again`,
    from: ["Clock", "Spiral", "Nostalgia", "Echo"],
    time: [0.4, 1.8, 2],
  },
  glitch: {
    says: "the picture tears",
    code: "signal.tear()",
    words: `glitch error static broken signal machine robot computer digital code lie lies liar fake`,
    from: ["Glitch", "Binary", "Chains", "Eyes"],
    time: [0.02, 0.35, 0.7],
  },
  glow: {
    says: "a light flares",
    words: ``,
    from: ["Glow"],
    time: [0.06, 0.5, 1],
  },
};
const byWord = new Map(),
  byEffect = new Map();
for (const [name, v] of Object.entries(triggers)) {
  for (const w of list(v.words)) if (w && !byWord.has(w)) byWord.set(w, name);
  for (const e of v.from) byEffect.set(e, name);
}
// A choice made by hand in Word timing always wins, "None" included.
export function actOf(q, i, raw, words) {
  const chosen = q.accents?.[i] ?? q.felt?.[i];
  if (chosen === "None") return null;
  if (chosen && chosen !== "Auto") return byEffect.get(chosen) ?? "glow";
  for (const form of formsOf(raw))
    if (byWord.has(form)) return byWord.get(form);
  const effect = accentFor(q, i, raw, words);
  return effect === "None" || effect === "Glow"
    ? null
    : (byEffect.get(effect) ?? null);
}
export function actsOf(cues, duration) {
  const all = [],
    last = {};
  cues.forEach((q, i) => {
    const words = q.text.match(/\S+/gu) ?? [];
    words.forEach((raw, j) => {
      const name = actOf(q, j, raw, words),
        w = q.words?.[j];
      if (!name) return;
      const t = w?.start ?? q.t,
        by = q.accents?.[j] ? 0.3 : 1.4;
      // The same thing twice in a breath reads as one.
      if (t - (last[name] ?? -9) < by) return;
      last[name] = t;
      all.push({
        name,
        t,
        hold: Math.max(0, (w?.end ?? t) - t),
        word: raw,
        line: i,
        at: j,
      });
    });
  });
  all.sort((a, b) => a.t - b.t);
  const lists = {};
  for (const a of all) (lists[a.name] ??= []).push(a);
  const none = [];
  return {
    all,
    count: Object.fromEntries(
      Object.entries(lists).map(([k, v]) => [k, v.length]),
    ),
    // 0 to 1: how much of it there is at this moment.
    level(name, t) {
      const mine = lists[name] ?? none,
        [rise, rest, fall] = triggers[name].time;
      let out = 0;
      for (let k = mine.length - 1; k >= 0; k--) {
        const age = t - mine[k].t;
        if (age < 0) continue;
        const stay = Math.max(rest, mine[k].hold);
        if (age > rise + stay + fall) {
          if (age > 14) break;
          continue;
        }
        out = Math.max(
          out,
          ease(age / rise) * (1 - ease((age - rise - stay) / fall)),
        );
      }
      return out;
    },
    // Events of one kind that began in the last few seconds.
    recent(name, t, span) {
      return (lists[name] ?? none).filter(
        (a) => t - a.t >= 0 && t - a.t < span,
      );
    },
  };
}
