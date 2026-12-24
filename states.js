// The code block around a line in Emotional writing. It follows the words that
// are sung: a word's own states first, then its feeling, then the line's mood.
import { feelingOf, formsOf } from "./feelings.js";
import { hash } from "./glyphs.js";
const table = (text) =>
  new Map(
    text
      .trim()
      .split("\n")
      .flatMap((row) => {
        const [names, list] = row.trim().split(": ");
        return names.split(" ").map((n) => [n, list.split(" ")]);
      }),
  );

const words = table(`
honey: honey.drips honey.sticks honey.fades love.tastesSweet
sugar sweet candy: sugar.melts taste.lingers sweet.turnsSour
baby babe darling: baby.stays arms.open voice.softens
love loved lover loving: love.stays love.asksMore love.risks heart.chooses love.survives
heart hearts: heart.races heart.listens heart.answers chest.tightens
kind kindness: hands.gentle you.wereKind warmth.remains
know knew known: truth.surfaces you.alwaysKnew secret.kept
think thought thinking: thoughts.wander mind.circles thought.returns
believe believed: faith.holds doubt.leaves you.believe
trust: trust.earned trust.cracks guard.lowered
lie lied lies liar: truth.hides story.changes trust.breaks
truth true: truth.hurts truth.surfaces mask.slips
eye eyes: eyes.meet eyes.linger gaze.holds
face faces: face.appears smile.fades mask.slips
smile smiled smiling: smile.returns smile.hides eyes.soften
hand hands: hands.touch fingers.lace hand.letsGo
hold holding held: grip.tightens arms.close hold.lasts
touch touched: skin.remembers fingers.trace touch.lingers
kiss kisses kissed: lips.part kiss.lingers breath.shared
skin body bodies: skin.remembers bodies.sway heat.rises
arms: arms.open arms.close embrace.lasts
night nights tonight midnight: night.falls city.sleeps stars.listen night.lingers
day days today: day.breaks light.changes today.matters
morning dawn sunrise: dawn.breaks light.returns coffee.cools
tomorrow: tomorrow.waits future.calls sun.rises
yesterday: yesterday.stays photo.fades past.speaks
time times: clock.stops time.slips hours.blur
year years: years.pass seasons.turn we.growOlder
moment moments: moment.lasts time.holds now.matters
wait waiting waited: door.stays.open patience.thins hours.crawl
forever always: promise.holds forever.starts vow.stands
never: never.meansNever door.closes chance.gone
again: pattern.repeats we.tryAgain history.loops
goodbye bye: door.closes hand.letsGo train.departs
leave left leaving: footsteps.fade chair.empty door.closes
gone: room.empties seat.empty trace.remains
stay stayed: you.stay shoes.byTheDoor nobody.leaves
come came coming: footsteps.near you.arrive door.opens
back return: you.return road.bends key.stillFits
home house: lights.on porch.waits key.stillFits
door doors: door.opens lock.turns knock.answered
room bed: sheets.cold room.echoes lamp.flickers
alone lonely loneliness: room.echoes silence.grows nobody.calls
lost lose losing: map.fails way.lost compass.spins
find found finding: path.appears you.areFound signal.found
miss missed missing: chair.empty distance.aches you.areMissed
remember memory memories: memory.plays photo.speaks past.returns
forget forgot forgotten: names.blur memory.slips page.tears
cry cries cried crying: tears.fall voice.cracks pillow.soaks
tear tears: tears.fall eyes.flood sleeve.wet
hurt hurts hurting pain: wound.opens scar.remembers ache.spreads
break broke broken breaking: glass.cracks pieces.scatter seams.split
sorry: apology.late words.fail pride.falls
fall falls falling fell: ground.leaves gravity.wins wings.fail
rise rising: tide.lifts sun.climbs we.rise
fly flying: wings.open ground.shrinks sky.calls
run running ran: feet.fly road.blurs breath.burns
walk walking: steps.echo street.listens road.stretches
dance dancing danced: hips.sway floor.shakes bodies.move
sing singing song songs: chorus.hits voice.carries song.staysWithMe
music: bass.drops speakers.hum rhythm.leads
fire flame burn burning: embers.glow matches.lit heat.climbs
rain raining: clouds.open umbrella.lost streets.shine
storm thunder: thunder.rolls sky.splits shelter.found
sun sunshine: clouds.part sun.climbs shade.shrinks
moon: moon.watches tide.pulls moon.full
star stars: stars.align wish.granted sky.listens
sky: sky.opens clouds.drift horizon.calls
ocean sea wave waves: tide.turns waves.crash shore.waits
river water: river.bends current.pulls water.rises
cold winter: breath.fogs frost.spreads coat.shared
summer: windows.down salt.onSkin summer.ends
light lights: light.finds.us lamp.flickers shadows.leave
dark darkness: lights.out shadows.stretch eyes.adjust
dream dreams dreaming: eyes.closed dream.holds sleep.deepens
sleep sleeping: lids.heavy city.sleeps mind.refuses
wake awake woke: eyes.open alarm.rings dream.ends
god lord heaven pray prayer: prayer.heard knees.bend heaven.listens
angel angels: wings.unfold halo.tilts angel.waits
devil hell demon demons: devil.deals demons.whisper gates.open
ghost ghosts: floor.creaks ghost.stays cold.spot
soul: soul.wakes soul.unfolds mirror.answers
die died dying death dead: pulse.fades candle.out flowers.left
life live living alive: lungs.fill pulse.returns life.goesOn
world: world.spins world.watches noise.fades
girl boy: crush.grows notes.passed cheeks.flush
friend friends: friends.show table.full side.by.side
mother mama mom: mama.prays hands.worn kitchen.warm
father daddy dad: dad.nods boots.byTheDoor advice.lands
child kid young: knees.scraped youth.runs swings.empty
phone call called calling: phone.rings line.busy call.missed
text message letter: message.read typing.stops ink.runs
car drive driving ride: engine.hums windows.down miles.pass
road street streets: road.bends signs.blur streetlight.hums
city town: city.hums neon.blinks town.shrinks
money cash rich: wallet.empty price.climbs luck.pays
gold diamond diamonds: gold.fades light.catches crown.slips
drink drunk wine whiskey bottle: glass.empty bottle.tips room.tilts
smoke cigarette: smoke.curls ash.falls lighter.clicks
high: ceiling.gone gravity.off clouds.near
crazy mad insane: logic.fails mind.races sense.leaves
afraid scared fear: knees.shake shadow.moves door.locked
strong stronger strength: spine.holds chains.snap back.straight
fight fighting war: fists.close armor.cracks line.holds
free freedom: cage.opens chains.fall wind.leads
beautiful pretty beauty: heads.turn mirror.agrees breath.catches
want wanted need needed: want.grows hands.reach hunger.speaks
feel feels feeling felt: pulse.jumps walls.thin feeling.stays
mind head: mind.races noise.climbs thoughts.loop
word words say said tell told: words.land silence.breaks sentence.hangs
hear heard listen listening: walls.listen whisper.lands signal.clear
look looking see saw seen watch: eyes.meet view.changes glance.returns
wrong mistake: lesson.costs line.crossed undo.fails
right: timing.right stars.align answer.clear
change changed changes: seasons.turn mirror.differs we.change
try tried trying: effort.counts second.chance hands.shake
wish hope: candle.lit coin.sinks wish.heard
promise promised: promise.kept pinky.swears oath.holds
ring marry wedding: ring.fits vows.said veil.lifts
flower flowers rose roses: petals.fall thorns.bite roses.open
blue: sky.greys blues.play color.drains
red: signal.red cheeks.burn lipstick.smears
black: ink.spreads lights.out crows.gather
white: page.blank snow.settles flag.raised
end ends ended ending over: credits.roll curtain.falls last.page
begin start started beginning: engine.starts page.turns first.step
`);

const feelings = table(`
Grief: heart.breaks candle.out seat.empty flowers.wilt silence.heavy
Regret: time.rewinds undo.fails apology.late words.unsaid bridge.burns
Panic: breath.stops walls.close alarm.rings pulse.spikes hands.shake
Devotion: love.stays vow.stands promise.kept hands.locked you.choose.me
Longing: you.return distance.aches window.waits arms.reach letter.unsent
Void: signal.lost echo.empty color.drains numb.spreads stars.gone
Defiance: walls.fall rules.bend chin.up chains.snap no.meansNo
Euphoria: joy.rises lungs.shout ceiling.gone hands.up glow.spreads
Rebirth: dawn.breaks roots.take skin.sheds new.leaf spring.answers
Rupture: we.split thread.snaps halves.drift bond.tears map.divides
Gravity: gravity.pulls knees.bend weight.settles orbit.decays ground.calls
Collision: worlds.collide glass.flies sparks.jump impact.lands
Fear: fear.grows shadow.moves floor.creaks throat.closes
Hope: light.returns crack.letsLight seed.wakes tide.turns
Tears: eyes.fill tears.fall mascara.runs voice.cracks
Anger: anger.burns fists.close jaw.locks door.slams
Loneliness: room.echoes nobody.calls chair.empty silence.grows
Nostalgia: photo.speaks past.returns vinyl.crackles street.unchanged
Heartbeat: heart.races pulse.syncs chest.tightens heart.answers
Kisses: lips.part kiss.lingers breath.shared
Blood: wound.opens scar.remembers bandage.slips
Fracture: glass.cracks seams.split pieces.scatter trust.breaks
Shadow: shadows.stretch lights.out night.wins
Ghost: ghost.stays cold.spot curtain.moves
Confetti: joy.spills laughter.wins party.starts
Fire: embers.glow heat.climbs matches.lit smoke.rises
Ice: frost.spreads breath.fogs river.freezes
Ocean: tide.turns waves.crash shore.waits
Wind: wind.shifts leaves.scatter sails.fill
Smoke: smoke.curls haze.thickens ash.falls
Lightning: sky.splits spark.jumps thunder.rolls
Quake: ground.shakes walls.tremble dust.falls
Sun: clouds.part sun.climbs warmth.lands
Moon: moon.watches tide.pulls moon.full
Stars: stars.align wish.granted sky.listens
Rainbow: rain.ends colors.bloom light.bends
Petals: petals.fall roses.open thorns.bite
Vines: roots.deepen leaves.turn garden.grows
Butterflies: stomach.flips wings.flutter nerves.dance
Falling: ground.leaves gravity.wins parachute.fails
Flying: wings.open sky.calls ground.shrinks
Rush: road.blurs engine.roars finish.near
Spiral: room.spins stairs.repeat control.slips
Bubbles: glass.fizzes breath.floats surface.nears
Explosion: fuse.burns countdown.ends sky.splits
Music: bass.drops chorus.hits rhythm.leads
Echo: echo.returns canyon.answers voice.carries
Shout: voice.breaks crowd.answers volume.max
Whisper: secret.kept whisper.lands lips.close
Royal: crown.slips throne.waits crowd.kneels
Money: price.climbs luck.pays wallet.empty
Diamond: light.catches pressure.shapes gold.fades
Neon: neon.blinks city.hums club.opens
Fireworks: sky.blooms crowd.gasps fuse.burns
Holy: prayer.heard heaven.listens knees.bend
Clock: clock.stops hours.crawl time.slips
Eyes: eyes.meet gaze.holds glance.returns
Chains: lock.holds key.lost chains.tighten
Toxic: poison.spreads dose.doubles warning.ignored
Glitch: signal.tears mask.slips frame.drops
Binary: screen.glows typing.stops server.wakes
`);

const moods = table(`
sad: clouds.gather lamp.flickers echo.fades coat.stillHangs tea.goesCold rain.keepsTime page.tears color.drains letter.unsent song.hurts photo.turns.over goodbye.stalls
loop: habit.returns record.skips wheel.turns tide.repeats orbit.holds story.loops chorus.returns clock.circles
open: breath.slows room.softens pulse.steadies world.quiets nerves.hum distance.shrinks walls.thin guard.lowered air.changes silence.speaks meaning.lands something.stirs feeling.stays mask.slips night.listens moment.lasts spark.catches truth.surfaces voice.trembles time.slows window.opens thread.holds signal.clear courage.builds chest.warms secret.stirs ink.dries shoulders.drop floor.hums edge.blurs tide.turns
`);
const calls = ["meant", "felt", "heard", "echo", "carry", "believe", "whisper"];
const filler = new Set(
  `about after ain't all and any are because been before being but can can't could did does doesn't
  don't down else even ever every for from get gets getting gonna gotta had has have her here him his
  how into isn't its just let like make makes made many maybe more most much must not now off okay
  one only other our out put really she should some somebody someone something still such take than that
  the their them then there these they thing things this those through too under until upon wanna was
  way well went were what when where which while who why will with won't would yeah you your yours`
    .replaceAll("'", "")
    .split(/\s+/),
);
const sad =
  /\b(gone|crying|lost|sad|blue|never|alone|without|goodbye|miss|broken)\b/i;
const loop = /\b(always|again|still|forever|keep|every)\b/i;

// A walk through the list that visits everything before it repeats.
function pick(list, turn, seed) {
  const n = list.length,
    gcd = (a, b) => (b ? gcd(b, a % b) : a);
  let stride = 1 + Math.floor(hash(seed * 7 + n) * n);
  while (gcd(stride, n) > 1) stride++;
  return list[(((turn * stride + seed) % n) + n) % n];
}
const seeds = (text) => {
  let h = 7;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return h;
};
export function stateOf(q, turn = 0) {
  const sung = q.text.match(/\S+/gu) || [];
  // A feeling somebody chose for a word speaks louder than a guess.
  const chosen = sung.map((_, j) => feelings.get(q.accents?.[j])).find(Boolean);
  if (chosen) return pick(chosen, turn, 3);
  const own = sung.flatMap(
    (w) =>
      formsOf(w)
        .map((f) => words.get(f))
        .find(Boolean) ?? [],
  );
  if (own.length) return pick([...new Set(own)], turn, seeds(q.text));
  const felt = sung
    .map((w, j) => feelings.get(q.felt?.[j]) || feelings.get(feelingOf(w)))
    .find(Boolean);
  if (felt) return pick(felt, turn, 5);
  const key = sung
    .map((w) => formsOf(w)[0] ?? "")
    .filter((w) => w.length > 3 && w.length < 10 && !filler.has(w))
    .sort((a, b) => b.length - a.length)[0];
  if (key && turn % 2) return pick(calls, turn >> 1, 1) + '("' + key + '")';
  const mood = sad.test(q.text) ? "sad" : loop.test(q.text) ? "loop" : "open";
  return pick(moods.get(mood), key ? turn >> 1 : turn, 11);
}
const parts = (state) =>
  state
    .replace(/([A-Z])/g, " $1")
    .toLowerCase()
    .match(/[a-z]+/g);
// What stands before and after the line.
export function block(q, lang, turn = 0) {
  const state = stateOf(q, turn),
    names = parts(state),
    snake = names.join("_"),
    camel = names
      .map((w, j) => (j ? w[0].toUpperCase() + w.slice(1) : w))
      .join("");
  if (lang === "HTML") {
    // Later words become attributes, so the closing tag stays short.
    return ["<" + names.join(" ") + ">", "</" + names[0] + ">"];
  }
  if (lang === "Assembly") return ["." + snake + ":", "ret"];
  const form = loop.test(q.text)
    ? ["while", "while", "define"][turn % 3]
    : ["if", "define", "while", "if", "else"][turn % 5];
  if (lang === "Python") {
    if (form === "define") return ["def " + snake + "():", "return"];
    return [(form === "else" ? "elif" : form) + " " + state + ":", "pass"];
  }
  if (lang === "Ruby") {
    if (form === "define") return ["def " + snake, "end"];
    return [(form === "else" ? "elsif" : form) + " " + state, "end"];
  }
  if (form === "define")
    return [
      (/^(Java|C)$/.test(lang) ? "void " : "function ") + camel + "() {",
      "}",
    ];
  return [(form === "else" ? "else if" : form) + " (" + state + ") {", "}"];
}
export const stateCount = new Set(
  [words, feelings, moods].flatMap((m) => [...m.values()].flat()),
).size;
