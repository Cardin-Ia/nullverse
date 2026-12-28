// More effects for the menu. Most are shows left running (see shows.js). calm:
// fine under a quiet verse. loud: keep it for the big parts. on: themes that ask
// for it. Mixed effects picks from here and from effects.js.
import { clamp, ease, hash, textSeed } from "./space.js";
import { effects as classicFx } from "./effects.js";
import { shows } from "./shows.js";

const rows = `
Aurora Ribbons | aurora | calm | Wonder Chill | space dream cold winter sky | curtains of light over the wall
Lightning Arcs | bolt | loud | Hard Hype | storm anger energy power | sparks jump along the grooves
Ink Blooms | ink | calm | Sad Hard | dark sad thought | ink spreads on the vinyl
Shattered Glass | shatter | loud | Hard | anger dark sad | a quick crack in the glass, every few bars
Memory Polaroids | photos | calm | Sad Love Chill | nostalgia longing youth | small prints land in the town
Floating Lanterns | lamps | calm | Love Wonder Chill | hope faith quiet night | paper lights let go
Breath Fog | breath | calm | Sad Night | cold winter quiet coast | breath in cold air
Frost | frost | calm | Sad Wonder | cold winter christmas | ice creeps in from the edges
Water Reflections | water | calm | Sad Wonder Chill | ocean rain quiet coast | light off water on everything
Light Leaks | leaks | calm | Love Chill Party | summer nostalgia romance sunset | warm light spills into the film
Neon Trails | neontrails | loud | Night Party Hype | neon night city future | lines of light race round
Comet Strikes | comet | loud | Wonder Hype | space sky dream | comets cross the sky
Paper Planes | paper | calm | Chill Love | youth freedom sky happy | they glide past
Scratch Streaks | scratch | loud | Hype Party | music street dance | the needle works the grooves
Beat Rings | rings | loud | Party Night Hype | dance music party | a ring for every beat
Silhouettes | silhouettes | loud | Party Hype Hard | party music rock energy | the front row, hands up
Lens Flares | shine | calm | Night Love Hype | city luxury summer cinema | the lens catches the light
Color Drain | drain | calm | Sad Hard | sad cold dark longing | color leaves, then returns
Butterflies | butterflies | calm | Love Wonder | spring romance nature happy | they circle the middle
Speed Lines | speed | loud | Hype Hard Party | road energy anger | rushing at the edges
Halo | halo | calm | Wonder Love | faith hope | a ring of light over the middle
Rising Tide | flood | calm | Sad Wonder | ocean sad coast rain | water climbs over the town
Balloon Lift | balloons | loud | Party Love | party happy carnival summer | balloons let go
Firefly Swarm | fireflies | calm | Chill Wonder Love | forest nature quiet summer | small green lights
Whirlpool | whirl | loud | Party Wonder | carnival dance thought | the grooves turn into a spiral
Ember Storm | embers | loud | Hard Hype | fire anger desert | sparks climb off the vinyl
Bird Flock | birds | calm | Sad Wonder Chill | sky freedom coast ocean longing | birds cross the room
Rising Skyline | city | loud | Night Hype | city luxury power neon | towers grow behind the record
Fog Bank | fog | calm | Sad Hard Night | cold coast dark quiet | slow fog between the houses
Heartbeat | heartbeat | calm | Love Sad | romance touch longing | a pulse runs round the rim
Flower Field | bloom | calm | Love Chill | spring romance nature | flowers open to the rim
Paparazzi | flashes | loud | Hype Party | luxury cinema | camera flashes, slow enough for the eyes
Light Beams | beams | loud | Party Wonder | party music faith | beams fan out behind the record
Glitter Rain | glitter | calm | Love Party | luxury happy youth | glints all over the vinyl
Drifting Clouds | clouds | calm | Chill Wonder Sad | sky dream quiet | clouds slide over the town
Money Rain | money | loud | Hype | luxury money | bills come down
VHS Tear | glitch | loud | Hard Hype | future arcade anger | the tape slips now and then
Old TV | scan | calm | Night Chill | nostalgia arcade cinema room | scanlines and a slow roll
Leaf Whirl | leaves | calm | Chill Sad | autumn nostalgia wind | leaves turn in the air
Confetti Pop | confetti | loud | Party | party happy carnival | paper for the big part
`;
export const moreFx = {};
for (const row of rows.trim().split("\n")) {
  const [name, show, when, fits, themes, note] = row
    .split("|")
    .map((x) => x.trim());
  const s = shows[show],
    e = {
      v: 2,
      note,
      fits,
      loud: when === "loud",
      calm: when === "calm",
      themes: themes.split(" "),
      show,
    };
  const o = (S) => ({
    neg: false,
    n: 1,
    u: 9 + S.t,
    loop: true,
    from: S.fxFrom?.(name),
  });
  // Two moods in one effect: softer under the voice, full on the drop.
  const a = (S) =>
    S.fxAt(name) *
    (e.calm ? 0.8 + 0.2 * S.level : 0.68 + 0.32 * S.level) *
    clamp(0.4 + 0.6 * S.strength);
  for (const k of ["behind", "base", "front", "over"])
    if (s[k]) e[k] = (S) => a(S) > 0.02 && s[k](S, a(S), o(S));
  if (s.among)
    e.among = (S, push) => a(S) > 0.02 && s.among(S, push, a(S), o(S));
  moreFx[name] = e;
}
Object.assign(classicFx, moreFx);
export const allFx = classicFx;
const calmOld = new Set([
  "Light Trails",
  "Glow Grooves",
  "Sparkles",
  "Hearts",
  "Music Notes",
  "Stage Smoke",
  "Bubbles",
]);
const oldThemes = {
  "Light Trails": "night city road neon",
  "Glow Grooves": "dream space music",
  Sparkles: "happy luxury romance",
  Hearts: "romance",
  "Music Notes": "music happy",
  "Stage Smoke": "dark rock party",
  Bubbles: "summer youth ocean",
  Lasers: "party dance neon future",
  Searchlights: "cinema city night",
  Equalizer: "music dance party",
  Shockwaves: "energy power",
  "Disco Dots": "party dance",
  Crowd: "party music rock",
  Fireworks: "party happy",
  Shake: "anger rock energy",
  Strobe: "dance",
};
for (const [name, e] of Object.entries(classicFx))
  if (!e.v) {
    e.quiet = calmOld.has(name);
    e.for = (oldThemes[name] ?? "").split(" ");
  }
export const isCalm = (n) => classicFx[n].calm ?? classicFx[n].quiet;
const themesOf = (n) => classicFx[n].themes ?? classicFx[n].for ?? [];

// ---- Mixed: a few that suit the part, changing from part to part. Calm under
// the verses, big on the drop, and never more than three together.
export function mixFor(
  parts,
  { mood, mine, themes, seed, locked = [], songPeak, about = [] },
) {
  const names = Object.keys(classicFx).filter(
      // Glass only breaks when the lyric says so (see spell.js), or by hand.
      (n) => !locked.includes(n) && n !== "Strobe" && n !== "Shattered Glass",
    ),
    used = new Map();
  return parts.map((p, i) => {
    const big = p.type === "drop" || p.type === "build",
      most = Math.max(
        0,
        {
          intro: 1,
          verse: 1,
          build: 2,
          drop: p === songPeak ? 3 : 2,
          breakdown: 1,
          outro: 1,
        }[p.type] - Math.min(1, locked.length),
      ),
      local = themes[i] ?? {};
    const day = !about.some((x) =>
      /night|neon|space|dark|party|cinema|storm|faith|halloween/.test(x),
    );
    const score = names
      .map((n) => {
        const fits = (classicFx[n].fits ?? "").split(" "),
          at = fits.indexOf(mine);
        let s = at < 0 ? -0.55 : at ? 0.35 : 0.6;
        s +=
          Math.min(
            1,
            themesOf(n).reduce((x, k) => x + (local[k] ?? 0), 0),
          ) * 0.9;
        // The world has its own: gulls belong to the coast, lasers to the club,
        // and lights in the air need the dark.
        const same = themesOf(n).filter((x) => about.includes(x)).length;
        s += same ? 0.25 + 0.4 * Math.min(2, same) : about.length ? -0.45 : 0;
        if (
          day &&
          /Searchl|Laser|Neon|Light Beams|Comet|Firew|Aurora|Firefl/.test(n)
        )
          s -= 1;
        // Calm under the voice. On the big parts something calm may join in, if it
        // belongs here: frost in the snow, petals in the garden.
        s += isCalm(n)
          ? big && !((mood?.energy ?? 0) < -0.2)
            ? same
              ? -0.3
              : -1.4
            : 0.3
          : big
            ? 0.3
            : -1.4;
        // What was on lately rests.
        // Towers only grow behind a town.
        if (
          n === "Rising Skyline" &&
          !about.some((x) => /city|neon|luxury/.test(x))
        )
          return [n, -9];
        if (
          /Rising Tide|Water Refl/.test(n) &&
          !about.some((x) => /ocean|rain|coast/.test(x))
        )
          s -= 3;
        if (
          n === "Halo" &&
          !about.some((x) => /faith|hope|dream|sky/.test(x)) &&
          !((local.faith ?? 0) > 0.4)
        )
          s -= 3;
        // A quiet song has quiet peaks.
        if (!isCalm(n) && (mood?.energy ?? 0) < -0.2) s -= 1.9;
        s -= Math.max(0, 1.7 - 0.35 * (i - (used.get(n) ?? -9)));
        if (
          mood?.grey > 0.3 &&
          /Hearts|Sparkles|Bubbles|Butterflies|Glitter|Confetti|Balloon|Flower|Disco/.test(
            n,
          )
        )
          s -= 1.6;
        return [n, s + 0.5 * hash((textSeed(n) % 7919) + i * 31 + seed * 101)];
      })
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const good = score.filter(([, s]) => s > 0.1).map(([n]) => n),
      // Something strong leads the big parts.
      lead = big && good.find((n) => !isCalm(n)),
      pick = [...new Set(lead && most ? [lead, ...good] : good)].slice(0, most);
    // Never two that shake the eye at once.
    const wild = pick.filter((n) =>
      ["VHS Tear", "Paparazzi", "Lightning Arcs", "Speed Lines"].includes(n),
    );
    for (const n of wild.slice(1)) pick.splice(pick.indexOf(n), 1);
    pick.forEach((n) => used.set(n, i));
    return [...locked, ...pick];
  });
}
export { ease };
