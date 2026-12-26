// What stands and lives in every world. One word per kind of thing:
//   name*how many:size@colors
// and for what moves: name=how*how many:size/what it hears@colors~flags
// tall, mid and small are the three depths. desk is what lies around the
// turntable, never is weather that makes no sense there, finale is what the
// biggest part of the song brings (see wonders.js), themes and feel steer the
// Auto Director: feel is [energy, brightness of mood], each from -1 to 1.
const night = "Petals Snow";
export const worlds = {
  "Night Drive": {
    tall: "sky-a*2:.5 sky-c*2:.56 sky-e*1:.52 block-i*2:.27",
    mid: "shop-b*2:.21 shop-e*2:.22 block-k*1:.22 road-sign*2:.17 roof-tank*1:.13 signal*2:.12 barrier*2:.07",
    small:
      "lamp*7:.14 hydrant*3:.032 cone*4:.026 dumpster*2:.05 bench*2:.055 hedge*3:.045",
    movers:
      "taxi=way*3:.12/kick~lights sedan=way*3:.12/kick@car~lights van=way*1:.13/bass~lights someone=stroll*5:.085/snare cloud=fly*2:.22/bass police=way*1:.12/hat~lights",
    drop: ["lamp", "tree"],
    walk: {
      name: "sport",
      size: 0.21,
      lights: true,
      dye: "#f0e4f4",
      trail: "#ff4a6a",
    },
    desk: [
      "Desk Lamp",
      "Radio",
      "Toy Car",
      "Soda Can",
      "Headphones",
      "Cassettes",
    ],
    never: "Petals Leaves",
    finale: ["city", "headlights", "stars"],
    themes: "night road city neon",
    feel: [0.3, 0.05],
  },
  "Neon Cyberpunk": {
    tall: "sky-b*2:.6@night sky-d*3:.56@night sky-e*2:.6",
    mid: "block-g*2:.24 works-f*1:.23 container-a*2:.12 container-b*2:.12 satellite*1:.14 generator*1:.13 shop-h*2:.24",
    small:
      "barrel*4:.036 dumpster*3:.05 crate*4:.034 signal*3:.12 lamp-old*4:.12 cone*3:.026",
    movers:
      "speeder=fly*4:.13/kick future-car=way*4:.13/kick@neon~lights robot=stroll*3:.1/snare someone=stroll*5:.085/hat ufo=fly*1:.16/bass bullet=ring*1:.24/bass",
    walk: {
      name: "future-car",
      size: 0.21,
      lights: true,
      dye: "#3fe3d6",
      trail: "#3fe3d6",
    },
    desk: [
      "Game Console",
      "Computer",
      "Speakers",
      "Energy Drink",
      "Robot Toy",
      "Keyboard",
    ],
    never: "Petals Leaves Snow",
    finale: ["neon", "beams", "glitch"],
    themes: "neon future city night energy",
    feel: [0.7, -0.1],
  },
  "Rainy Tokyo Street": {
    tall: "shop-h*3:.3 shop-f*2:.28 sky-c*2:.46 block-n*1:.26",
    mid: "shop-a*2:.19 shop-g*2:.21 shop-c*2:.22 signal*3:.12 stool*2:.04 jukebox*3:.06",
    small:
      "lamp-old*5:.12 bin*3:.034 crate*3:.034 hedge*4:.045 bench*2:.055 cactus-pot*2:.036",
    movers:
      "someone=stroll*8:.09/snare taxi=way*3:.12/kick~lights tram=ring*1:.2/bass van=way*1:.12/bass~lights cat=stroll*2:.055/hat cloud=fly*2:.22/bass",
    walk: { name: "ella-e", size: 0.2 },
    desk: ["Ramen Bowl", "Lucky Cat", "Umbrella", "Camera", "Table Lamp"],
    never: "Leaves",
    finale: ["neon", "rings", "clouds"],
    themes: "rain city neon night quiet",
    feel: [-0.1, -0.25],
  },
  "Snow Village": {
    tall: "church*1:.32 windmill*1:.3 mountain*2:.32 tavern*1:.27",
    mid: "cottage*3:.19@roof cottage-b*2:.19@roof market*1:.21 well*1:.1 pine-b*6:.2 lumbermill*1:.21",
    small:
      "lamp-post*5:.13 logs*3:.05 barrel*3:.036 garden-bench*2:.055 sack*2:.034 stump*3:.035",
    movers:
      "someone=stroll*6:.09/snare husky=stroll*2:.08/hat deer=stroll*2:.1/bass horse=stroll*1:.09/kick someone=cheer*3:.085/kick cloud=fly*3:.22/bass",
    drop: ["house"],
    walk: { name: "horse", size: 0.2, with: ["cart", 0.16, 0.1, 0] },
    desk: [
      "Hot Cocoa",
      "Candle Trio",
      "Snow Boots",
      "Teddy Bear",
      "Fairy Lights",
    ],
    never: "Petals Leaves Confetti Embers",
    finale: ["lamps", "snow", "stars"],
    themes: "cold winter snow cozy home",
    feel: [-0.35, 0.3],
  },
  Ocean: {
    tall: "ship*2:.36 rock-tall*2:.24 watchtower*1:.32",
    mid: "rock-b*4:.13 docks*2:.2 rowboat*3:.1 palm*2:.18 stone-a*3:.1 anchor*2:.08",
    small:
      "barrel*4:.034 crate*3:.032 lily*3:.04 coconut*3:.024 flag*3:.06 canoe*2:.09",
    movers:
      "fish=bob*6:.08/hat freighter=way*2:.14/bass rowboat=bob*3:.1/kick crab=stroll*3:.05/snare cloud=fly*3:.24/bass jelly=bob*3:.07/voice",
    walk: { name: "ship", size: 0.24, water: true, trail: "#c9f4ff" },
    desk: ["Message Bottle", "Ship Model", "Shells", "Lantern", "Compass"],
    never: "Leaves Petals Embers Confetti",
    finale: ["tide", "moon", "birds"],
    themes: "ocean wind sky dream",
    feel: [-0.2, 0.05],
  },
  Space: {
    tall: "rocket*2:.34 obelisk*1:.26@night crystal*3:.2 satellite*2:.2",
    mid: "hangar*2:.17 generator*2:.15 meteor*4:.1 rover*2:.11 gas-tank*2:.12 stone-tall*2:.14",
    small: "gem*5:.034 crystal*4:.05 barrel*3:.03 stone-a*4:.045 crate*3:.03",
    movers:
      "astronaut=stroll*4:.1/snare ufo=fly*2:.15/kick rover=way*2:.11/kick speeder=fly*2:.12/hat meteor=fly*4:.06/bass robot=stroll*2:.1/bass",
    walk: { name: "astronaut", size: 0.21, float: true, dry: true },
    desk: ["Rocket Toy", "Globe", "Robot Toy", "Lava Lamp", "Telescope"],
    never: "Rain Storm Snow Fog Petals Leaves Fireflies Confetti Embers",
    finale: ["comet", "stars", "rise"],
    themes: "space dream future",
    feel: [0.1, 0.15],
  },
  "Forest Campfire": {
    tall: "big-tree*4:.26 pine-c*4:.24 pine-b*4:.26 mountain*1:.3",
    mid: "tent*2:.14 small-tent*2:.11 logs*3:.075 rock-b*3:.1 stump*3:.055 bridge*1:.14 cottage*1:.18",
    small:
      "mushrooms*5:.036 fern*5:.05 bush*5:.05 flower-y*4:.036 campfire*2:.06 canoe*1:.09",
    movers:
      "fox=stroll*2:.085/hat deer=stroll*2:.11/bass someone=sit*4:.09/voice bat=fly*3:.055/snare bee=fly*2:.04/hat frog=stroll*2:.045/kick wolf=stroll*1:.1/bass",
    walk: { name: "ella-c", size: 0.19, pet: "shiba" },
    desk: ["Lantern", "Hiking Boots", "Coffee Mug", "Map", "Marshmallow Cocoa"],
    never: "Confetti Petals",
    finale: ["fireflies", "fire", "stars"],
    themes: "forest nature quiet night country",
    feel: [-0.4, 0.15],
  },
  "Desert Highway": {
    tall: "rock-spire*3:.28 rock-tall*3:.26 water-tower*1:.28 turbine*2:.32",
    mid: "cactus*6:.13 cactus-b*4:.11 road-sign*2:.17 works-c*1:.2 roof-tank*1:.12 rock-b*3:.12 home-g*1:.18",
    small:
      "rock-a*6:.05 barrel*3:.034 cone*3:.026 crate*2:.03 road-post*3:.05 stone-a*3:.04",
    movers:
      "truck=way*2:.13/bass~lights suv=way*2:.13/kick~lights@car someone=idle*2:.09/snare horse=stroll*2:.1/hat cloud-small=fly*3:.18/bass wolf=stroll*1:.085/snare",
    walk: {
      name: "truck",
      size: 0.21,
      lights: true,
      dye: "#c96a3c",
      trail: "#e0b080",
    },
    desk: ["Cowboy Hat", "Map", "Radio", "Cactus Pot", "Whiskey"],
    never: "Snow Rain Petals Leaves",
    finale: ["sunset", "road", "stars"],
    themes: "desert road summer country freedom",
    feel: [0.15, 0.2],
  },
  Festival: {
    tall: "stand*3:.26 turbine*1:.3 roof-tank*2:.15 castle*1:.28",
    mid: "parasol*4:.1 small-tent*4:.1 market*2:.18 container-b*2:.11 speaker*4:.1 big-tree*3:.18",
    small:
      "flag*5:.07 bin*3:.032 barrier*4:.05 crate*4:.034 keg*2:.04 soda*3:.03",
    movers:
      "someone=dance*16:.1/kick someone=cheer*6:.1/snare taxi=way*1:.12/bass~lights van=way*2:.13/kick~lights@car cloud=fly*2:.2/bass bat=fly*2:.045/hat",
    walk: { name: "van", size: 0.22, lights: true, dye: "#ff7a4a" },
    desk: ["Speakers", "Soda Can", "Tickets", "Headphones", "Glow Drum"],
    never: "Snow Petals Leaves",
    finale: ["beams", "confetti", "balloons"],
    themes: "party music summer dance",
    feel: [0.8, 0.6],
  },
  "Court and Block": {
    tall: "shop-c*3:.29 shop-f*2:.3 block-i*2:.27 roof-tank*2:.13",
    mid: "shop-d*2:.23 shop-e*2:.22 dumpster*3:.055 picket*4:.08 signal*2:.12 yard-tree*3:.16",
    small:
      "hydrant*4:.034 bench*3:.055 bin*4:.034 crate*3:.034 cone*3:.026 speaker*3:.06",
    movers:
      "someone=dance*6:.1/kick someone=stroll*5:.09/snare suv=way*2:.13/bass~lights@car sedan=way*2:.12/kick~lights@car shiba=stroll*2:.06/hat police=way*1:.12/hat~lights",
    walk: { name: "max-b", size: 0.2 },
    desk: ["Sneakers", "Boombox", "Gold Chain", "Basketball", "Speakers"],
    never: "Petals Snow",
    finale: ["crown", "money", "beams"],
    themes: "street city power luxury",
    feel: [0.6, 0],
  },
  "Sakura Garden": {
    tall: "big-tree*5:.24@pink round-tree*3:.2@pink shrine*1:.24 mountain*1:.3",
    mid: "bridge*2:.14 lamp-post*3:.13 cottage*1:.18@pink stone-a*3:.08 garden-bench*3:.07 yard-tree*4:.17@pink",
    small:
      "flower-p*6:.04 flower-r*5:.04 lily*3:.04 bush*4:.05@pink fern*3:.045 mushrooms*2:.03",
    movers:
      "someone=stroll*5:.09/voice cat=stroll*2:.055/hat fish=bob*3:.055/bass bee=fly*3:.04/hat cloud=fly*3:.2/bass deer=stroll*2:.1/snare",
    walk: { name: "ella-a", size: 0.19, pet: "shiba" },
    desk: ["Tea Set", "Flower Vase", "Letters", "Candle", "Polaroids"],
    never: "Snow Embers Storm Confetti",
    finale: ["bloom", "butterflies", "lamps"],
    themes: "romance spring",
    feel: [-0.2, 0.6],
  },
  Carnival: {
    tall: "castle*1:.3 stand*1:.2 turbine*1:.28 tavern*1:.24",
    mid: "small-tent*5:.13 tent*2:.13 market*2:.18 parasol*4:.1 slide*1:.11 swing*2:.11 sandbox*1:.09",
    small:
      "cone_ice*3:.05 donut*2:.045 hotdog*2:.05 soda*3:.036 flag*5:.07 barrel*3:.034 pumpkin*2:.036",
    movers:
      "someone=dance*7:.09/kick someone=stroll*7:.085/snare horse=ring*4:.1/bass duck=bob*3:.05/hat engine=way*1:.13/kick~lights cloud=fly*2:.2/bass",
    walk: { name: "ella-b", size: 0.19 },
    desk: ["Popcorn", "Tickets", "Teddy Bear", "Ice Cream", "Fairy Lights"],
    never: "Snow Petals Embers",
    finale: ["balloons", "confetti", "disco"],
    themes: "carnival youth party happy",
    feel: [0.5, 0.65],
  },
  "Haunted Night": {
    tall: "castle*1:.4@night church*1:.3@night bare-tree*5:.24 obelisk*2:.18",
    mid: "bare-tree-b*4:.2 ruin*2:.16 broken-column*3:.12 well*1:.1 watchtower*1:.26@night picket*3:.08",
    small:
      "pumpkin*7:.045 candles*3:.045 rubble*3:.05 stump*3:.04 mushrooms*3:.034 stone-a*4:.04",
    movers:
      "bat=fly*6:.07/hat skeleton=stroll*4:.1/snare wolf=stroll*2:.1/bass skeleton=dance*2:.1/kick cat=stroll*2:.055/hat cloud=fly*3:.22/bass",
    walk: { name: "max-e", size: 0.19, with: ["candles", 0.06, 0.05, 0.03] },
    desk: ["Jack-o'-Lantern", "Candle Trio", "Old Books", "Skull", "Hourglass"],
    never: "Petals Confetti Snow",
    finale: ["moon", "birds", "bolt"],
    themes: "dark halloween",
    feel: [0, -0.5],
  },
  "Summer Beach": {
    tall: "palm*6:.26 palm-b*3:.24 rock-spire*1:.22 watchtower*1:.28",
    mid: "parasol*5:.13 market*1:.17 boat-rack*2:.1 canoe*3:.11 home-c*1:.19 picnic*2:.09",
    small:
      "coconut*4:.028 melon*3:.04 cone_ice*2:.05 duck*2:.04 sandbox*1:.07 cocktail*3:.045 rock-a*3:.045",
    movers:
      "someone=dance*4:.09/kick someone=stroll*5:.09/snare crab=stroll*4:.05/hat fish=bob*4:.06/bass rowboat=bob*2:.11/bass cloud-small=fly*3:.18/bass shiba=stroll*1:.065/hat",
    walk: { name: "van", size: 0.21, dye: "#4fc3d9", lights: true },
    desk: ["Sunglasses", "Cocktail", "Shells", "Ice Cream", "Radio"],
    never: "Rain Storm Snow Fog Leaves Embers",
    finale: ["sun", "tide", "balloons"],
    themes: "summer ocean happy sunset",
    feel: [0.35, 0.8],
  },
  "Retro Arcade": {
    tall: "castle*1:.28 rocket*1:.3 sky-d*2:.42@neon stand*1:.2",
    mid: "computer*4:.12 jukebox*3:.1 tv*3:.12 speaker*3:.1 container-b*2:.11 stool*3:.05",
    small:
      "gem*6:.045 coins*4:.05 mushrooms*4:.045 soda*3:.036 pizza*2:.05 piece*4:.045 fries*2:.04",
    movers:
      "dino=stroll*3:.09/kick robot=dance*3:.1/snare someone=dance*4:.09/kick racer=way*3:.12/kick~lights speeder=fly*2:.12/hat dragon=fly*1:.16/bass",
    walk: { name: "racer", size: 0.2, lights: true, trail: "#ffe14a" },
    desk: ["Game Console", "Coin Stack", "Soda Can", "Pizza Slice", "Computer"],
    never: "Rain Storm Snow Fog Petals Leaves",
    finale: ["glitch", "confetti", "disco"],
    themes: "arcade youth neon nostalgia energy",
    feel: [0.6, 0.5],
  },
  "Lonely Room": {
    tall: "bookcase*2:.2 clock*1:.2 floor-lamp*2:.2 coats*1:.18",
    mid: "dresser*2:.13 armchair*1:.13 tv*1:.12 kitchen-table*1:.12 fridge*1:.16 bathtub*1:.14 mirror*1:.12",
    small:
      "box*4:.06 book-pile*4:.045 mug*3:.028 cushion*3:.045 teddy*1:.055 snake-plant*2:.08 alarm-clock*1:.035 picture*2:.045",
    movers:
      "cat=stroll*1:.075/hat rocker=spot*1:.11/bass radio=spot*1:.055/voice fan=fly*1:.13/bass~spin alarm-clock=spot*1:.04/snare table-lamp=spot*2:.07/kick",
    walk: { name: "max-d", size: 0.2 },
    desk: ["Cold Coffee", "Phone", "Letters", "Table Lamp", "Tissues"],
    never: "Confetti Fireworks Petals Embers Leaves",
    finale: ["rain", "photos", "spot"],
    themes: "sad quiet room longing",
    feel: [-0.65, -0.6],
  },
  "Christmas Wonderland": {
    tall: "church*1:.3 pine-b*6:.27 castle*1:.28 tavern*1:.25",
    mid: "cottage*3:.18@roof market*2:.18 lamp-post*5:.14 fireplace*1:.12 sofa*1:.11 well*1:.09",
    small:
      "crate*5:.04 teddy*3:.055 candles*3:.045 cake*2:.045 bush*3:.05 garden-bench*2:.055",
    movers:
      "someone=stroll*6:.09/snare deer=stroll*3:.11/bass someone=cheer*4:.085/kick engine=ring*1:.17/kick~lights husky=stroll*2:.07/hat cloud=fly*2:.2/bass",
    walk: { name: "engine", size: 0.2, lights: true, trail: "#fff3d0" },
    desk: [
      "Gift Boxes",
      "Hot Cocoa",
      "Fairy Lights",
      "Candle Trio",
      "Gingerbread",
    ],
    never: "Rain Storm Petals Leaves Embers Fog",
    finale: ["lamps", "snow", "glitter"],
    themes: "christmas winter cozy",
    feel: [0.1, 0.7],
  },
  "Chill Lofi": {
    tall: "bookcase*2:.2 floor-lamp*2:.19 monstera*2:.18 clock*1:.18",
    mid: "desk*1:.17 sofa*1:.15 dresser*1:.12 pothos*2:.11 armchair*1:.12 fireplace*1:.13 computer*1:.09",
    small:
      "mug*4:.032 book-pile*4:.045 cushion*3:.045 cactus-pot*3:.04 cup*2:.03 snake-plant*2:.075 teddy*1:.05",
    movers:
      "cat=sit*1:.09/hat shiba=idle*1:.08/snare radio=spot*2:.06/bass table-lamp=spot*2:.07/kick fan=fly*1:.13/hat~spin rocker=spot*1:.1/bass",
    walk: { name: "cat", size: 0.18, dry: true },
    desk: ["Coffee Mug", "Headphones", "Monstera Plant", "Book Pile", "Candle"],
    never: "Confetti Fireworks Embers Storm",
    finale: ["lamps", "steam", "notes"],
    themes: "cozy quiet night music",
    feel: [-0.45, 0.25],
  },
  // ---- New worlds
  "Overcast Coast": {
    tall: "rock-tall*2:.22@grey church*1:.27@grey rock-spire*1:.2@grey watchtower*1:.25@grey",
    mid: "home-a*2:.2@grey home-g*2:.19@grey home-s*1:.19@grey docks*2:.2 boat-rack*2:.1 rowboat*3:.1 bare-tree-b*3:.15",
    small:
      "lamp-post*6:.13 picket*4:.075 garden-bench*3:.065 grass*7:.05@sea stone-a*4:.05 barrel*2:.034 sack*2:.034 anchor*1:.06 mailbox*1:.05",
    movers:
      "someone=stroll*5:.095/voice freighter=ring*1:.13/bass sedan=way*1:.115/kick@grey~lights crab=stroll*2:.045/hat rowboat=bob*3:.1/bass cloud=fly*5:.27/bass husky=stroll*1:.075/snare",
    walk: { name: "ella-c", size: 0.2 },
    desk: [
      "Knit Sweater",
      "Coffee Mug",
      "Polaroids",
      "Shells",
      "Umbrella",
      "Lantern",
    ],
    never: "Petals Confetti Fireworks Embers Fireflies Leaves",
    finale: ["tide", "lighthouse", "birds"],
    themes: "cold ocean coast longing touch quiet",
    feel: [-0.15, -0.35],
  },
  "Autumn Town": {
    tall: "church*1:.28 big-tree*5:.24@fall round-tree*3:.2@fall windmill*1:.27",
    mid: "home-a*2:.19@roof home-e*2:.19@roof cottage-b*2:.18 autumn-tree*4:.17 market*1:.17 yard-tree*3:.17@fall",
    small:
      "pumpkin*6:.042 haybale*3:.055 lamp-old*5:.12 garden-bench*3:.06 mailbox*2:.05 picket*3:.07 mushrooms*3:.032",
    movers:
      "someone=stroll*6:.09/snare fox=stroll*2:.08/hat sedan=way*2:.12/kick@car~lights shiba=stroll*2:.065/hat cloud=fly*3:.2/bass tractor=way*1:.12/bass",
    walk: { name: "ella-f", size: 0.19, pet: "shiba" },
    desk: ["Pumpkin", "Knit Sweater", "Old Books", "Coffee Mug", "Candle"],
    never: "Petals Snow Confetti Fireworks",
    finale: ["leaves", "lamps", "wind"],
    themes: "autumn nostalgia cozy home country",
    feel: [-0.25, 0.1],
  },
  "Rooftop Summer Night": {
    tall: "sky-a*2:.5 sky-e*2:.54 sky-c*1:.5 roof-tank*2:.17 block-i*2:.26",
    mid: "parasol*4:.12 sofa*2:.13 bar*2:.13 shop-c*2:.24 speaker*3:.1 palm-b*3:.16",
    small:
      "cocktail*4:.045 planter*4:.055 cushion*3:.045 stool*4:.045 soda*3:.034 hedge*4:.05 keg*1:.045",
    movers:
      "someone=dance*10:.1/kick someone=stroll*4:.09/snare taxi=way*2:.115/kick~lights cloud=fly*2:.2/bass bat=fly*2:.04/hat someone=sit*3:.09/voice",
    walk: { name: "max-a", size: 0.2 },
    desk: ["Cocktail", "Fairy Lights", "Speakers", "Sunglasses", "Phone"],
    never: "Snow Leaves Petals Embers",
    finale: ["beams", "city", "balloons"],
    themes: "summer night party city romance",
    feel: [0.5, 0.55],
  },
  "Underwater City": {
    tall: "column*4:.27 broken-column*3:.22 castle*1:.36@sea obelisk*2:.24",
    mid: "arch*2:.18 ruin*2:.15 rock-tall*3:.17@sea stone-head*2:.15 ship*1:.24 chest*3:.08",
    small:
      "fern*8:.07@sea crystal*4:.055 gem*4:.036 barrel*2:.032 coins*2:.045 stone-a*4:.045 anchor*2:.07",
    movers:
      "fish=fly*8:.09/hat jelly=fly*4:.1/voice crab=stroll*4:.055/snare fish=bob*5:.07/kick dragon=fly*1:.18/bass frog=stroll*2:.045/hat",
    walk: { name: "astronaut", size: 0.2, float: true, dry: true },
    desk: ["Message Bottle", "Shells", "Treasure", "Fish Bowl", "Lava Lamp"],
    never:
      "Snow Rain Storm Petals Leaves Embers Confetti Fireworks Fireflies Fog Dust",
    finale: ["flood", "bubbles", "lamps"],
    themes: "ocean dream sad quiet fantasy",
    feel: [-0.4, -0.05],
  },
  "Drive-In Cinema": {
    tall: "water-tower*1:.26 pine-b*4:.22 palm*3:.23 roof-tank*1:.13",
    mid: "sedan*3:.13@car suv*3:.13@car truck*2:.13 van*2:.13@car shop-a*1:.19 market*1:.17 road-sign*1:.16",
    small:
      "speaker*4:.05 soda*3:.036 burger*2:.045 hotdog*3:.05 cone*4:.026 lamp*5:.13 bin*2:.032 fries*2:.04",
    movers:
      "someone=sit*4:.09/voice someone=stroll*5:.09/snare hatch=way*2:.12/kick@car~lights bat=fly*2:.045/hat cloud=fly*3:.2/bass someone=wave*2:.09/kick",
    walk: { name: "sedan", size: 0.21, lights: true, dye: "#4fb3bf" },
    desk: ["Popcorn", "Soda Can", "Tickets", "Radio", "Polaroids"],
    never: "Snow Petals Embers Storm",
    finale: ["beams", "photos", "stars"],
    themes: "cinema nostalgia romance night",
    feel: [0, 0.3],
  },
  "Skate Park": {
    tall: "shop-e*2:.26 shop-f*2:.28 palm*3:.23 roof-tank*1:.14",
    mid: "container-a*3:.13 container-b*2:.13 stand*1:.15 picket*3:.08 barrier*5:.075 speaker*2:.09 yard-tree*3:.16",
    small:
      "cone*7:.03 bench*4:.06 bin*3:.034 hydrant*2:.034 soda*4:.034 pizza*2:.045 crate*3:.034",
    movers:
      "someone=dance*5:.095/kick max-a=ring*3:.1/snare someone=stroll*5:.09/hat shiba=stroll*2:.065/hat van=way*1:.125/bass@car~lights cloud-small=fly*3:.17/bass",
    walk: { name: "max-f", size: 0.2 },
    desk: ["Sneakers", "Boombox", "Soda Can", "Spray Paint", "Headphones"],
    never: "Snow Petals Fireflies",
    finale: ["hit", "confetti", "speed"],
    themes: "youth street summer energy",
    feel: [0.55, 0.35],
  },
  "Mountain Cabin Storm": {
    tall: "mountain*4:.34 pine-b*6:.26 pine-c*3:.22 rock-tall*2:.24",
    mid: "lumbermill*1:.22 cottage*1:.19 pine*5:.2 rock-b*3:.12 bridge*1:.14 bare-tree*3:.17",
    small:
      "logs*4:.06 stump*5:.045 lamp-post*3:.12 barrel*3:.034 stone-a*4:.05 fern*4:.05 road-post*2:.05",
    movers:
      "wolf=stroll*3:.1/bass deer=stroll*2:.11/snare cloud=fly*6:.28/bass truck=way*1:.125/kick~lights bat=fly*3:.05/hat someone=idle*2:.09/voice",
    walk: { name: "max-c", size: 0.2, with: ["torch", 0.07, 0.05, 0.05] },
    desk: ["Lantern", "Hiking Boots", "Whiskey", "Candle Trio", "Knit Sweater"],
    never: "Petals Confetti Fireworks Fireflies",
    finale: ["bolt", "storm", "fire"],
    themes: "storm mountain cold cozy forest",
    feel: [0.1, -0.4],
  },
  "Subway Late Night": {
    tall: "pillar*5:.22 sky-b*2:.42@night block-g*2:.24@night sky-d*1:.44@night",
    mid: "subway-car*2:.2 jukebox*3:.085 bench*5:.075 arch*2:.17 container-a*1:.11 tv*2:.09",
    small:
      "bin*5:.036 lamp-old*5:.12 crate*3:.034 cup*3:.026 cone*3:.026 clock*1:.12 barrier*3:.05",
    movers:
      "subway=ring*2:.22/bass someone=sit*3:.095/voice someone=stroll*6:.09/snare cat=stroll*2:.05/hat bat=fly*1:.04/hat someone=idle*3:.09/kick",
    walk: { name: "subway", size: 0.24, lights: true, trail: "#ffd98a" },
    desk: ["Headphones", "Phone", "Metro Card", "Cold Coffee", "Desk Lamp"],
    never: "Snow Petals Leaves Confetti Embers Storm",
    finale: ["headlights", "neon", "speed"],
    themes: "city night quiet street longing",
    feel: [-0.05, -0.3],
  },
  "Y2K Bedroom": {
    tall: "bunk*1:.22 bookcase*2:.2 floor-lamp*2:.19 coats*1:.17",
    mid: "computer*2:.12 tv*2:.11 dresser*2:.12 sofa*1:.14 speaker*3:.1 pouf*2:.06 washer*1:.09",
    small:
      "console*3:.05 teddy*3:.06 cushion*4:.05 radio*2:.055 donut*2:.04 soda*3:.034 duck*2:.036 alarm-clock*2:.04 book-pile*2:.04",
    movers:
      "ella-a=dance*2:.1/kick ella-b=sit*1:.1/voice cat=stroll*1:.065/hat robot=dance*1:.08/snare fan=fly*1:.13/hat~spin radio=spot*2:.06/bass",
    walk: { name: "ella-b", size: 0.2 },
    desk: ["Flip Phone", "Game Console", "Lava Lamp", "Lip Gloss", "CD Stack"],
    never: "Rain Storm Snow Fog Leaves Embers",
    finale: ["disco", "bubbles", "glitter"],
    themes: "youth nostalgia room happy party",
    feel: [0.4, 0.6],
  },
  "Cathedral of Light": {
    tall: "church*2:.34 column*5:.27 arch*3:.23 obelisk*2:.24",
    mid: "pillar*4:.18 candles*4:.08 banner*4:.13 stone-head*1:.13 broken-column*2:.13 bench*4:.075",
    small:
      "candles*6:.045 torch*4:.08 flower-r*4:.04 book-pile*2:.04 chest*1:.05 flower-p*3:.04 rubble*2:.04",
    movers:
      "someone=idle*6:.095/voice cloud=fly*4:.2/bass bee=fly*2:.035/hat someone=cheer*4:.095/kick deer=stroll*1:.1/snare horse=stroll*1:.1/bass",
    walk: { name: "ella-e", size: 0.2, dry: true },
    desk: [
      "Candle Trio",
      "Old Books",
      "Flower Vase",
      "Hourglass",
      "Angel Wings",
    ],
    never: "Rain Storm Fireflies Leaves Confetti Embers",
    finale: ["halo", "wings", "lamps"],
    themes: "faith hope quiet power",
    feel: [0, 0.35],
  },
  "Wasteland Embers": {
    tall: "sky-a*2:.4@ember ruin*3:.22 chimney*2:.26 bare-tree*4:.21@dead rock-spire*2:.24",
    mid: "works-m*1:.21 container-a*3:.13 broken-column*3:.13 generator*1:.13 gas-tank*2:.12 rubble*4:.1 barrier*3:.07",
    small:
      "campfire*4:.06 barrel*6:.04 rubble*5:.05 crate*3:.034 cone*2:.026 stone-a*4:.045 torch*3:.08",
    movers:
      "skeleton=stroll*3:.095/snare robot=stroll*2:.11/kick truck=way*2:.13/bass~lights@ember wolf=stroll*2:.09/hat bat=fly*4:.055/hat meteor=fly*3:.06/bass",
    walk: {
      name: "truck",
      size: 0.22,
      lights: true,
      dye: "#7a4a34",
      trail: "#ff6a2a",
    },
    desk: ["Lantern", "Gas Mask", "Radio", "Whiskey", "Skull"],
    never: "Petals Snow Confetti Fireflies Rain",
    finale: ["fire", "bolt", "embers"],
    themes: "fire anger dark desert power",
    feel: [0.65, -0.6],
  },
  "Cloud Kingdom": {
    tall: "castle*2:.4 watchtower*2:.3 windmill*1:.27 column*3:.23",
    mid: "cloud*7:.17 cottage*2:.17@pink hill*2:.18 bridge*2:.14 big-tree*3:.19@pink arch*1:.17",
    small:
      "cloud-small*8:.075 flower-p*4:.042 gem*4:.036 flag*4:.07 flower-y*4:.04 lamp-post*3:.12",
    movers:
      "dragon=fly*1:.18/bass cloud=fly*5:.2/bass horse=stroll*2:.1/snare bee=fly*3:.045/hat someone=stroll*4:.09/voice ship=fly*1:.2/kick",
    walk: { name: "ella-a", size: 0.19, float: true, dry: true },
    desk: [
      "Dream Journal",
      "Music Box",
      "Candle",
      "Angel Wings",
      "Flower Vase",
    ],
    never: "Rain Storm Embers Leaves Fog",
    finale: ["rainbow", "rise", "stars"],
    themes: "dream sky hope fantasy faith",
    feel: [-0.05, 0.6],
  },
  "Jersey Club Block Party": {
    tall: "shop-f*3:.3 shop-c*2:.29 block-k*2:.24 roof-tank*2:.13",
    mid: "shop-e*2:.23 speaker*6:.12 container-b*1:.11 picnic*3:.09 parasol*3:.11 yard-tree*2:.16",
    small:
      "hydrant*4:.036 burger*2:.045 hotdog*2:.05 keg*2:.045 soda*4:.034 barrier*4:.055 bin*3:.034 lamp*4:.13",
    movers:
      "someone=dance*18:.105/kick someone=cheer*5:.1/snare suv=way*2:.13/bass@car~lights shiba=stroll*1:.065/hat someone=stroll*4:.09/hat police=way*1:.12/hat~lights",
    walk: { name: "max-b", size: 0.21 },
    desk: ["Boombox", "Speakers", "Sneakers", "Soda Can", "Glow Drum"],
    never: "Snow Petals Leaves Fog",
    finale: ["disco", "rings", "confetti"],
    themes: "party dance street music energy",
    feel: [0.9, 0.55],
  },
  "House Warehouse Rave": {
    tall: "works-m*2:.28 works-f*1:.27 chimney*2:.28 container-a*2:.17",
    mid: "container-b*4:.14 speaker*7:.13 generator*2:.13 gas-tank*1:.12 bar*2:.12 works-a*1:.19",
    small:
      "crate*6:.04 barrel*5:.038 cone*4:.028 cup*4:.026 barrier*4:.055 keg*2:.045 pillar*2:.12",
    movers:
      "someone=dance*20:.105/kick robot=dance*1:.12/snare someone=cheer*4:.1/snare van=way*2:.12/bass~lights bat=fly*1:.04/hat speeder=fly*1:.1/hat",
    walk: { name: "ella-e", size: 0.2, dry: true },
    desk: ["Speakers", "Energy Drink", "Headphones", "Glow Drum", "Lava Lamp"],
    never: "Petals Snow Leaves Rain Storm",
    finale: ["beams", "disco", "rings"],
    themes: "party dance night energy neon",
    feel: [0.95, 0.3],
  },
  "Emo Basement Show": {
    tall: "speaker*5:.22 bookcase*1:.2 pillar*3:.2 coats*2:.17",
    mid: "sofa*2:.15 washer*2:.11 dresser*1:.12 container-a*1:.1 tv*2:.11 stool*3:.06 armchair*1:.12",
    small:
      "crate*5:.045 box*4:.055 soda*5:.034 pizza*3:.05 lamp-old*3:.12 cushion*3:.045 radio*1:.055 candles*2:.045",
    movers:
      "someone=dance*12:.105/snare someone=cheer*5:.1/kick skeleton=dance*1:.1/bass cat=stroll*1:.05/hat radio=spot*2:.05/bass bat=fly*2:.045/hat",
    walk: { name: "max-e", size: 0.21, dry: true },
    desk: ["Black Rose", "Sneakers", "Guitar Pick", "Phone", "Skull"],
    never: "Petals Snow Leaves Fireflies Rain Storm Fog Confetti",
    finale: ["hit", "redden", "flashes"],
    themes: "anger sad rock youth dark energy",
    feel: [0.65, -0.55],
  },
  "Anime Rooftop Sunset": {
    tall: "sky-e*2:.48 block-n*3:.28 roof-tank*3:.18 sky-a*1:.44",
    mid: "shop-h*2:.24 picket*6:.1 bench*3:.08 satellite*2:.12 block-e*2:.19 big-tree*2:.17@pink",
    small:
      "planter*4:.055 crate*3:.036 signal*3:.12 soda*2:.034 cactus-pot*3:.04 lamp*3:.13 book-pile*2:.04",
    movers:
      "someone=idle*3:.095/voice tram=ring*1:.2/bass cat=stroll*2:.06/hat cloud=fly*5:.26/bass someone=sit*2:.095/kick someone=stroll*3:.09/snare",
    walk: { name: "ella-d", size: 0.2 },
    desk: ["Letters", "Camera", "Soda Can", "Headphones", "Manga Stack"],
    never: "Snow Embers Fog",
    finale: ["sunset", "birds", "bloom"],
    themes: "sunset youth longing nostalgia dream city",
    feel: [0.05, 0.25],
  },
};
void night;
for (const w of Object.values(worlds)) {
  w.never = w.never.replace("Dust", "Dust Motes").split(" ");
  // "Dust Motes" and "Shooting Stars" are two words.
  w.never = w.never
    .filter((n) => n !== "Motes")
    .map((n) => (n === "Dust" ? "Dust Motes" : n));
  w.themes = w.themes.split(" ");
}
export const canHave = (set, sky) => !worlds[set]?.never.includes(sky);
