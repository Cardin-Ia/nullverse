// More to lay on the desk. One line each: a model or a shape, its size in record
// radii, and how it lives. All of them stand in their own shadow.
//   name | what | size | how it moves | mood | note
import { TAU, clamp, glow, hash, soft, wrap } from "./space.js";
import { model } from "./cast.js";
import { skinOf } from "./shapes.js";

const table = -0.225;
const rows = `
Radio | radio | .34 | sing | Night Chill | an old radio that hums along
Toy Car | racer | .3 | drive | Night Hype | rolls back and forth
Soda Can | soda | .3 | hop | Party Hype | a cold one, fizzing
Game Console | console | .34 | hop | Hype Party | buttons press themselves
Computer | computer | .4 | shine | Party Hype | a screen that glows with the hats
Energy Drink | soda | .28 | hop | Party Hype | jumps on the snare
Robot Toy | robot | .32 | dance | Party Hype | dances on the desk
Keyboard | keyboard | .38 | hop | Chill Party | plays itself
Ramen Bowl | bowl | .32 | steam | Night Sad | steaming hot
Lucky Cat | cat | .32 | nod | Night Party | nods in time
Umbrella | umbrella | .42 | still | Sad | still wet
Camera | camera | .3 | flash | Love Wonder | flashes now and then
Table Lamp | table-lamp | .32 | lamp | Night Chill Sad | a warm bulb
Hot Cocoa | mug | .28 | steam | Chill Love | with steam
Candle Trio | candles | .3 | fire | Sad Love | three small flames
Snow Boots | boots | .3 | still | Chill | drying off
Teddy Bear | teddy | .32 | nod | Love Chill | keeps you company
Message Bottle | bottles | .34 | rock | Wonder Sad | rocks like it is at sea
Ship Model | ship | .42 | rock | Wonder | sails nowhere
Shells | shellhorn | .26 | still | Wonder Chill | picked up on the beach
Lantern | lantern | .32 | lamp | Night Chill Sad | swings a little
Compass | compass | .28 | turn | Wonder | cannot decide
Rocket Toy | rocket | .36 | float | Wonder Hype | lifts off a little
Globe | globe | .34 | turn | Wonder | turns with the record
Telescope | telescope | .38 | nod | Wonder | looks for something
Hiking Boots | boots | .3 | still | Chill | muddy
Map | map | .34 | still | Wonder | well used
Marshmallow Cocoa | mug | .28 | steam | Chill | one marshmallow
Cowboy Hat | hat | .32 | nod | Chill Hype | tips to the beat
Cactus Pot | cactus-pot | .26 | dance | Chill | dances when nobody looks
Whiskey | bottles | .26 | hop | Sad Hard | ripples on the kick
Tickets | tickets | .28 | still | Party | two of them
Glow Drum | drums | .34 | hop | Party Hype | hit on the snare
Sneakers | boots | .34 | tap | Hype | taps along
Boombox | radio | .4 | sing | Hype Party | louder than it looks
Gold Chain | chain | .28 | shine | Hype | catches the light
Basketball | basket | .28 | bounce | Hype | bounces on the kick
Tea Set | teapot | .32 | steam | Love Chill | still warm
Flower Vase | rosebush | .36 | sway | Love | moves in the air
Letters | letters | .3 | still | Love Sad | never sent
Popcorn | popcorn | .32 | hop | Party | pops on the hats
Ice Cream | cone_ice | .32 | drip | Party | melting
Jack-o'-Lantern | pumpkin | .36 | lamp | Hard | flickers
Old Books | book-pile | .32 | still | Sad Wonder | read many times
Skull | skullcandle | .3 | fire | Hard | a candle burned low
Hourglass | hourglass2 | .3 | turn | Sad Wonder | running out
Sunglasses | shades | .3 | still | Party Hype | for later
Cocktail | cocktail | .32 | hop | Party Love | ice clinks
Coin Stack | coins | .28 | hop | Hype | jumps on the snare
Pizza Slice | pizza | .3 | still | Party | the last one
Cold Coffee | mug | .26 | still | Sad | forgotten
Phone | handset | .3 | buzz | Sad Night | buzzes when the voice comes in
Tissues | tissues | .28 | still | Sad | half empty
Gingerbread | cake | .28 | hop | Chill | still warm
Monstera Plant | monstera | .42 | sway | Chill Wonder | big leaves
Book Pile | book-pile | .32 | still | Chill | next to read
Knit Sweater | sweater | .42 | sway | Sad Chill | over the chair
Pumpkin | pumpkin | .32 | still | Chill | from the field
Treasure | chest | .34 | shine | Wonder | from the deep
Fish Bowl | fishbowl | .3 | float | Wonder | round and round
Spray Paint | paints | .32 | still | Hype | fresh
Metro Card | card | .28 | still | Night Sad | one ride left
Flip Phone | handset | .3 | buzz | Party | somebody calls
Lip Gloss | jars | .28 | still | Party Love | glitter pink
CD Stack | disc2 | .32 | turn | Party Hype | burned at home
Angel Wings | wingframe | .38 | float | Wonder | beat slowly
Gas Mask | gas-tank | .32 | still | Hard | air for the way home
Dream Journal | openbook | .3 | still | Wonder | written half asleep
Music Box | gift | .3 | turn | Wonder Love | a small tune
Black Rose | rosebush | .34 | sway | Hard Sad | does not wilt
Guitar Pick | guitar | .42 | nod | Hard | the guitar that goes with it
Manga Stack | book-pile | .32 | still | Wonder | volume nine is missing
`;
export const moreThings = {};
for (const row of rows.trim().split("\n")) {
  const [name, what, size, how, fits, note] = row
    .split("|")
    .map((x) => x.trim());
  moreThings[name] = {
    v: 2,
    note,
    fits,
    likes: +size > 0.33 ? "tall" : "flat",
    size: +size,
    how,
    what,
    moves: how !== "still",
    draw: (S, p) => lay(S, p, name),
  };
}
function lay(S, p, name) {
  const { what, size, how } = moreThings[name],
    { v, g, t, c } = S,
    r = hash(name.length * 31 + name.charCodeAt(1)),
    b = S.beat + r,
    live = 1 - S.asleep * 0.8;
  let y = 0,
    x = 0,
    tilt = 0,
    wide = 1,
    high = 1,
    turn = 0.9 + r;
  switch (how) {
    case "hop":
      y = 0.05 * S.snare * live;
      high = 1 + 0.08 * S.kick * live;
      wide = 1 - 0.05 * S.kick * live;
      break;
    case "tap":
      tilt = -0.16 * S.kick * live;
      break;
    case "bounce": {
      const u = Math.abs(Math.sin(b * Math.PI));
      y = 0.26 * u * live;
      high = 1 - 0.14 * (1 - u) ** 6;
      break;
    }
    case "nod":
      tilt = 0.12 * Math.sin(b * Math.PI) * live * (0.4 + 0.6 * S.level);
      break;
    case "sway":
      tilt = 0.035 * S.sway + 0.05 * S.gust;
      break;
    case "rock":
      tilt = 0.1 * Math.sin(t * 1.1 + r * 5);
      break;
    case "float":
      y = 0.05 + 0.03 * Math.sin(t * 1.3 + r * 9) + 0.03 * S.kick;
      tilt = 0.06 * Math.sin(t * 0.8);
      break;
    case "dance":
      turn += 0.6 * Math.sin(b * Math.PI * 0.5);
      y = 0.05 * Math.abs(Math.sin(b * Math.PI)) * live * (0.3 + S.level);
      tilt = 0.07 * Math.sin(b * Math.PI) * live;
      break;
    case "drive":
      x = 0.16 * Math.sin(t * 0.5 + r * 6);
      turn = Math.cos(t * 0.5 + r * 6) > 0 ? 0 : Math.PI;
      break;
    case "turn":
      tilt = 0.09 * Math.sin(t * 0.9 + r * 4);
      wide = 0.9 + 0.1 * Math.cos(t * 0.9);
      break;
    case "sing":
      wide = 1 + 0.05 * S.bass;
      high = 1 + 0.06 * S.bass;
      break;
    case "buzz":
      x = 0.008 * Math.sin(t * 70) * S.voice * live;
      tilt = 0.03 * Math.sin(t * 60) * S.voice * live;
      break;
  }
  const poke = S.tapped?.(p.x + x, p.z, name, 0.4) ?? 0;
  y += 0.16 * poke;
  turn += 2 * poke;
  tilt += 0.16 * poke;
  const q = { x: p.x + x, z: p.z, y: table + y, turn },
    px = size * v.k,
    X = v.X(q.x),
    Y = v.Y(q.y, q.z),
    floor = v.Y(table, p.z);
  // Shadow, then the light it gives.
  g.globalAlpha = clamp(0.62 - y * 1.4);
  g.drawImage(
    soft("#000000"),
    X - px * 0.52,
    floor - px * 0.24,
    px * 1.12,
    px * 0.42,
  );
  g.globalAlpha = 1;
  if (["lamp", "fire", "shine", "flash"].includes(how)) {
    const on =
      how === "flash"
        ? Math.floor(b / 16) % 2 === 0 && wrap(b, 16) < 0.35
          ? 1
          : 0
        : (0.55 +
            0.2 *
              Math.sin(t * (how === "fire" ? 11 : 1.4) + r * 9) *
              (how === "fire" ? 0.5 : 0.3) +
            0.25 * S.kick) *
          live;
    glow(
      g,
      how === "shine" ? c.b : "#ffc070",
      X,
      Y - px * 0.5,
      px * 1.15,
      px * 1.0,
      on * (0.35 + 0.4 * c.night),
      0,
    );
  }
  const got = model(S, what, q, {
    size,
    wide,
    high,
    lean: tilt,
    lit: Math.max(0.4, S.lamps),
    steady: 1,
    skin: skinOf(S, what),
  });
  if (got) S.touch?.(got, name, q, { desk: true });
  if (name === "Candle Trio")
    for (const s of [-0.2, 0.02, 0.24])
      glow(
        g,
        "#ffd28a",
        X + px * s,
        Y - px * (0.5 + 0.06 * Math.sin(t * 13 + s * 20)),
        px * 0.1,
        px * 0.16,
        0.95,
      );
  if (how === "steam")
    for (let j = 0; j < 5; j++) {
      const u = wrap(t * 0.22 + j / 5 + r, 1);
      g.globalAlpha = 0.24 * Math.sin(Math.PI * u) * live;
      const s = px * (0.1 + 0.22 * u);
      g.drawImage(
        soft("#ffffff"),
        X + px * 0.14 * Math.sin(t + j * 2 + u * 4) * u - s,
        Y - px * (0.8 + 0.7 * u) - s,
        s * 2,
        s * 2,
      );
      g.globalAlpha = 1;
    }
  if (how === "sing" && S.voice > 0.2)
    for (let j = 0; j < 2; j++) {
      const u = wrap(b / 2 + j / 2, 1);
      g.globalAlpha = (1 - u) * S.voice * live;
      g.strokeStyle = c.warm;
      g.lineWidth = Math.max(1, px * 0.03);
      g.beginPath();
      g.arc(
        X + px * 0.36 * (j ? 1 : -1),
        Y - px * 0.4,
        px * (0.1 + 0.28 * u),
        j ? -0.8 : Math.PI - 0.8,
        j ? 0.8 : Math.PI + 0.8,
      );
      g.stroke();
      g.globalAlpha = 1;
    }
}
void TAU;
