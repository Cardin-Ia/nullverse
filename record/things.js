// What a sung word builds on the record. One line each: the word's name and
// the things that stand there, made of the same solids as the town.
//   thing/act:size@x,z,y^turn   sizes and places are parts of the whole group
// A word that is no thing (a feeling, a touch, a sound) is not here. It answers
// with light, weather and the people, and those answers are at the end.
import { modelOf } from "./mesh.js";
import { shape } from "./shapes.js";

const pair = "ella-c/idle:.62@-.17,0^70 max-c/idle:.62@.17,0^-70",
  bench = "garden-bench:.62@0,-.05";
const table = `
Sweater | sweater:1
Scarf | scarf:1
Sleeves | washline:1.1
Coat | coats:1
Shirt | washline:1.1
Dress | dress:1
Jeans | washline:1.1
Shoes | boots:.8
Heels | boots:.8
Hat | hat:.86
Glasses | parasol:1 rocker:.5@.3,.12^40
Ring | ring:.95
Chain | chain:1
Crown | crown:.95
Watch | clock:1.1
Bag | suitcase:.95
Lipstick | mirror:1
Perfume | jars:.9
Umbrella | umbrella:1
Mask | curtain:1.05
Holding | ${pair}
Bones | grave:.9
Voice | mic:1
Knees | altar:.9
Fist | tornbanner:.9
Muscle | anchor:.9
Tattoo | paints:.8
Beach | parasol:1 cushion:.3@.3,.14
Island | palm:1.25
River | bridge:1.1
Lake | canoe:1.1
Ship | ship:1.2
Lighthouse | beacon:1.2
Mermaid | shellhorn:.9
Shell | shellhorn:.9
Fish | rowboat:1.05
Desert | cactus:1 rock-a:.5@.3,.1
Forest | big-tree:1.2@-.1,0 pine:.95@.34,.1
Mountain | mountain:1.3
Valley | rock-tall:1.1@-.26,0 rock-spire:1.15@.28,-.04
Garden | flower-r:.5@-.24,.1 flower-y:.55@.05,-.05 flower-p:.5@.3,.12
Flowers | rosebush:1
Rose | rosebush:1
Sunflower | sunflowers:1
Leaves | autumn-tree:1.25
Roots | sprout:.85
Earth | globe:1
City | sky-a:1.3@-.22,-.05 sky-c:1.5@.12,0 sky-e:1.1@.4,.06
Street | streetlight:1.1 bench:.5@.3,.08
Hood | shop-c:1.2
Neon | billboard:1.1
Tokyo | shrine:1.15
Paris | irontower:1.25
New York | sky-d:1.5@-.16,0 sky-b:1.3@.24,0
Hollywood | palm:1.2@-.2,0 palm-b:1.1@.24,.05
Vegas | slot:.95
Road | road-sign:1
Bridge | bridge:1.15
Home | cottage:1.15
Room | window:1
Window | window:1
Door | door:1
Key | key:.95
Bed | bed:1.1
Pillow | cushion:.6@-.12,0 cushion:.5@.24,.08
Bathtub | bathtub:1
Couch | sofa:1.05
Kitchen | kitchen-table:.85@-.14,0 stove:.6@.4,-.05
Stairs | ladder:1.05
Church | church:1.35
School | openbook:.9
Prison | cage:1
Graveyard | grave:1 grave:.7@.42,.06^30
Castle | castle:1.45
Hotel | block-g:1.4
Bar | bar:1
Circus | ferris:1.3
Theater | curtain:1.1
Stage | curtain:1 mic:.6@0,.26
Farm | tractor:1 haybale:.5@.46,.1
Rain | umbrella:1
Snow | snowstack:1
Moon | telescope:1
Stars | telescope:1
Space | rocket:1.25
Rocket | rocket:1.25
Comet | telescope:1
Alien | ufo:1.1@0,0,.35
Light | streetlight:1.15
Candle | candles:.9
Dream | balloonship:1.25
Sleep | bed:1.1
Car | sport:1.1
Drive | sedan:1.1
Supercar | racer:1.1
Taxi | taxi:1.1
Truck | truck:1.15
Bike | bike:1
Bus | bus:1.15
Train | engine:.8@-.36,0^0 carriage:.8@.42,0^0
Plane | plane:1.1
Bags Packed | suitcase:1
Map | signpost:1.05
Fly | balloonship:1.25
Wings | wingframe:1
Walk | signpost:1.05
Dance | ella-b/cheer:.62@-.2,0^80 max-e/cheer:.62@.2,.04^110
Jump | max-a/jump:.72
Fight | sword:1
Scream | mic:1
Silence | ${bench}
Stop | signal:1.1
Lost | signpost:1.05
Leave | suitcase:.9 lamp-post:1.1@-.4,-.1
Alone | garden-bench:.7 max-d/sit:.62@.02,.03,.06^90
Miss You | mailbox:1
Together | ${pair}
Remember | camera:1
Work | desk:1
Play | jukebox:1
Win | trophy:1
Party | balloons:1.1
Birthday | cake:.9
Christmas | pine-b:1.3 gift:.42@.36,.14
Halloween | pumpkin:.8 pumpkin:.5@.42,.1 candles:.5@-.36,.12
Wedding | weddingarch:1.15
Prayer | altar:1
God | altar:1
Heaven | arch:1.2
Hell | torch:1@-.24,0 torch:1@.24,0
Ghost | candles:.8
Monster | bare-tree:1.2
Witch | cauldron:.95
Dragon | castle:1.4
Superhero | flag:1.2
Robot | gears:1
Glitch | computer:1
Phone | phone:1.1
Text | mailbox:1
Photo | frame:1.05
Letter | letters:.95
Book | openbook:.95
Pen | letters:.95
Newspaper | market:1
Mirror | mirror:1.05
Clock | clock:1.15
Money | coins:.8@-.14,0 chest:.62@.3,.04
Gold | chest:.95
Coin | coins:.85
Gift | gift:.95
Rope | chain:1
Balloon | balloonship:1.25
Kite | kite:1.1
Toy | teddy:.85
Puzzle | puzzle:.95
Tv | tv:.95
Radio | radio:.9
Vinyl | gramophone:1
Guitar | guitar:1.05
Piano | piano:1.1
Drums | drums:1.05
Violin | violin:1
Speaker | speaker:1.05
Headphones | headset:.95
Lights Camera | camera:1
Battery | generator:1
Fence | picket:.9@-.42,0^90 gate:.95@.36,0^90
Swing | swing:1.1
Coffee | teapot:.95
Wine | bottles:.95
Drink | bottles:.95
Champagne | bottles:.95
Cocktail | cocktail:.9
Sugar | jars:.9
Ice Cream | cone_ice:.95
Chocolate | cake:.85
Pizza | burger:.85
Cherry | fruit:1
Peach | fruit:1
Apple | fruit:1
Pumpkin | pumpkin:.9 pumpkin:.5@.44,.1
Bird | birdpost:1.05
Butterfly | flower-p:.6@-.2,0 flower-y:.55@.16,.06
Bee | hive:.95
Cat | cat/sit:.8
Dog | shiba/idle:.85
Wolf | wolf/idle:.95
Horse | horse:1.05
Fox | fox/idle:.85
Deer | stag/idle:1.05
Bear | teddy:.85
Love | ${pair}
Fall In Love | ${pair}
Sad | garden-bench:.7 ella-c/sit:.62@.02,.03,.06^90
Numb | chair:.85
High | balloonship:1.25
Free | kite:1.1
Lucky | chest:.8
Peace | lily:.8 stone-a:.5@.36,.05
Young | swing:1.1
Old | rocker:.95
Death | bare-tree-b:1.15
Beautiful | rosebush:1
Baby Child | cradle:.9
Mother | ella-f/idle:.62@-.24,0^80 max-c/idle:.64@.06,-.02^95 ella-a/wave:.42@.32,.08^100
Friend | max-b/wave:.6@-.26,.02^75 ella-d/idle:.6@.02,-.02^90 max-f/idle:.6@.3,.03^110
Stranger | streetlight:1.15 max-d/idle:.62@.22,.06^70
Eyes | window:1
Face | mirror:1
Tears | window:1
Smile | ella-a/wave:.72
Hands Up | ella-b/cheer:.6@-.3,.03^90 max-a/cheer:.62@0,-.03^90 ella-e/cheer:.6@.3,.04^90
Hands | ${pair}
Feet | boots:.7
Brain | max-d/sit:.62@.08,.03,.06^90 garden-bench:.7
Scars | tornbanner:.9
Hair | mirror:1
Truth | lantern:.95
Lie | curtain:1
Color Pink | flower-p:.9
Color Green | bush:.9
`;
export const built = {};
for (const line of table.trim().split("\n")) {
  const [name, text] = line.split("|").map((s) => s.trim());
  built[name] = text.split(/\s+/).map((s) => {
    const m =
      /^([\w-]+?)(?:\/(\w+))?:([\d.]+)(?:@([-\d.]+),([-\d.]+)(?:,([-\d.]+))?)?(?:\^([-\d.]+))?$/.exec(
        s,
      );
    if (!m) throw Error("Nobody can build this: " + s);
    return {
      name: m[1],
      act: m[2],
      size: +m[3],
      x: +(m[4] ?? 0),
      z: +(m[5] ?? 0),
      y: +(m[6] ?? 0),
      turn: m[7] === undefined ? undefined : (+m[7] * Math.PI) / 180,
    };
  });
}
// A changed scene for words that had none, so no word is left without an answer.
export const answers = {
  Sweat: "warm",
  Teeth: "dark",
  Sick: "blur",
  Muscle: "rings",
  Brain: "ripple",
  Face: "shine",
  Hair: "wind",
  Scars: "redden",
  Valley: "wind",
  Alien: "beams",
  Monster: "dark",
  Superhero: "rise",
  Text: "ripple",
  Knife: "redden",
  Puzzle: "ripple",
  Snake: "dark",
  Spider: "fog",
  Bear: "warm",
  Truth: "lamps",
  Lie: "dark",
  Old: "photos",
  "Color Pink": "bloom",
  "Color Green": "leaves",
  "Color White": "fog",
};
export const modelFor = (name) => shape(name) ?? modelOf(name) ?? null;
// Everything a word builds, ready to be drawn; empty while the models load.
export const partsOf = (entry) => entry.things.filter((p) => modelFor(p.name));
