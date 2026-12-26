// What a sung word does to the record. One line each:
//   name | words and phrases | how it shows | themes it speaks for | pull
// How it shows: !name is a change of the whole scene (see shows.js). An emoji or
// a #model is only the word's picture on buttons. What it builds on the record
// is listed in things.js. Themes steer the Auto Director. pull says how much one
// mention tells about a song: common words like love or night tell very little.
import { answers, built } from "./things.js";
const table = `
Sweater | sweater sweaters hoodie hoodies jumper cardigan pullover | !knit 🧥 | cold autumn cozy | 1.6
Scarf | scarf scarves mittens beanie | 🧣 | cold autumn cozy | 1.4
Sleeves | sleeve sleeves | !knit 🧤 | cold cozy | 1.2
Coat | coat coats jacket jackets | 🧥 | cold autumn city | .8
Shirt | shirt shirts tee t-shirt collar | 👕 | cozy | .5
Dress | dress dresses gown skirt silk satin lace | 👗 | romance | .7
Jeans | jeans denim pants pocket pockets | 👖 | street | .5
Shoes | shoe shoes sneakers kicks jordans laces boots boot | 👟 | street | .8
Heels | heel heels stiletto stilettos louboutins | 👠 | party luxury | .8
Hat | hat hats cap caps snapback | 🧢 | street | .5
Glasses | glasses shades sunglasses | 🕶️ | summer luxury | .8
Ring | ring rings diamond diamonds ice jewelry carat | 💍 !glitter | luxury romance | .9
Chain | chain chains necklace pendant gold-chain | 📿 !glitter | luxury street | .8
Crown | crown crowns king kings queen queens throne royal royalty kingdom | 👑 !crown | luxury power | .9
Watch | rolex wristwatch wrist my-watch a-watch gold-watch | ⌚ | luxury street | .5
Bag | bag bags purse birkin backpack | 👜 | luxury | .5
Lipstick | lipstick makeup mascara lip-gloss | 💄 | romance party | .8
Perfume | perfume cologne scent | 🧴 | romance | .6
Umbrella | umbrella umbrellas | ☂️ !rain | rain city | 1.4
Mask | mask masks masquerade disguise | 🎭 | dark | .8

Hands | hand hands palm palms fingertips finger fingers | !hands | touch | .3
Hands Up | hands-up put-your-hands-up hands-in-the-air | !hands !beams | party | 1.4
Holding | hold holding held hug hugs hugging embrace arms arm | 🫂 | touch longing | .3
Touch | touch touching touched feel-you caress | 👆 !ripple | touch romance | .4
Kiss | kiss kisses kissing kissed | 💋 !kiss | romance | .7
Lips | lip lips mouth mouths tongue | 👄 !kiss | romance | .5
Neck | neck necks nape throat | !shiver 🦢 | touch romance | .7
Breath | breath breathe breathing breaths lungs lung inhale exhale | 🫁 !breath | cold quiet | .6
Goosebumps | goosebumps goosebump shiver shivers shivering chills tremble trembling | !shiver ❄️ | cold touch | 1.2
Skin | skin bare naked body bodies waist hips | !ripple 🔥 | touch romance | .4
Eyes | eye eyes stare staring gaze blue-eyes | 👁️ !eyes | romance | .3
Tears | tear tears cry crying cried cries weep weeping sob sobbing | 😢 !tears | sad | 1
Heart | heart hearts heartbeat heartbeats pulse | ❤️ !heartbeat | romance | .2
Heartbreak | broken-heart heartbreak heartbroken heartache break-my-heart broke-my-heart breaking-my-heart hearts-break | 💔 !shatter | sad longing | 1.3
Blood | blood bleed bleeding bled veins vein | 🩸 !redden | dark anger | .8
Bones | bone bones skeleton skeletons skull ribs spine | 💀 | dark | .9
Brain | brain brains mind minds head thoughts thought | 🧠 | thought | .2
Hair | hair curls braids ponytail | 💇 | touch | .3
Face | face faces cheek cheeks | 🙂 | touch | .2
Smile | smile smiles smiling grin laugh laughing laughter | 😊 !warm | happy | .5
Teeth | teeth tooth bite biting bites fangs | 🦷 | dark | .6
Voice | voice voices sing singing sang song songs melody choir | 🎤 !notes | music | .3
Ears | ear ears hear listening listen | 👂 !ripple | music | .2
Feet | feet foot footsteps footstep steps step stepping | 👣 !steps | road | .4
Knees | knee knees kneel kneeling begging | 🧎 | faith longing | .7
Fist | fist fists punch punches punching knuckles | 👊 !hit | anger power | .9
Muscle | strong stronger strength muscle power powerful | 💪 | power | .5
Sweat | sweat sweating sweaty | 💦 | party summer | .5
Tattoo | tattoo tattoos ink inked | 🖋️ !ink | dark | .7
Scars | scar scars scarred wound wounds wounded stitches bruise bruises | 🩹 | sad dark | .9
Sick | sick fever medicine doctor hospital cure | 🌡️ | dark sad | .6
Pills | pill pills drug drugs dose xans | 💊 !blur | dark | .8

Beach | beach beaches seaside coast coastline boardwalk | !tide 🏖️ | ocean summer coast | 1.5
Sand | sand sands dunes dune sandy | !sand 🏖️ | ocean summer desert | 1.1
Ocean | ocean oceans sea seas deep-blue | !tide 🌊 | ocean | 1.4
Waves | wave waves tide tides surf current undertow | !tide 🌊 | ocean | 1.1
Drown | drown drowning drowned sink sinking underwater | !flood 🫧 | ocean sad dark | 1.3
Swim | swim swimming swam pool dive diving dived | !flood 🏊 | ocean summer | 1
Water | water waters wet | !tide 💧 | ocean | .5
River | river rivers stream creek flow flowing | !tide 🏞️ | nature | .9
Lake | lake lakes pond | !tide 🛶 | nature quiet | .9
Island | island islands paradise tropical tropics | 🏝️ !tide | summer ocean | 1.3
Ship | ship ships boat boats sail sailing sailor captain anchor | #ship !tide | ocean | 1.2
Lighthouse | lighthouse beacon harbor harbour shore shores | !lighthouse | ocean coast | 1.4
Mermaid | mermaid mermaids siren sirens | 🧜 !tide | ocean fantasy | 1
Shell | shell shells seashell seashells pearl pearls | 🐚 | ocean summer | .9
Fish | fish fishes shark sharks whale whales dolphin dolphins | 🐋 !flood | ocean | 1
Desert | desert deserts mirage cactus | #cactus !sand | desert | 1.5
Forest | forest forests woods jungle trees tree wood | #big-tree #pine | forest nature | 1
Mountain | mountain mountains hill hills climb climbing cliff cliffs peak summit | #mountain | mountain nature | 1.1
Valley | valley canyon canyons | ⛰️ | nature desert | .9
Garden | garden gardens meadow field fields grass | #flower-r #flower-y !bloom | nature spring | .9
Flowers | flower flowers bloom blooming blossom blossoms daisy daisies petals petal | 🌸 !bloom | spring romance | .9
Rose | rose roses thorn thorns bouquet | 🌹 !bloom | romance | .9
Sunflower | sunflower sunflowers | 🌻 !sun | summer spring | 1.2
Leaves | leaves leaf autumn october november september falling-leaves | 🍂 !leaves | autumn | 1.3
Roots | root roots seed seeds grow growing grew | 🌱 !bloom | nature hope | .5
Earth | earth world globe planet | 🌍 | space | .2
City | city cities downtown skyline skyscraper skyscrapers metropolis | !city | city | .9
Street | street streets avenue alley sidewalk corner pavement block blocks | #lamp #signal !city | city street | .4
Hood | hood ghetto projects trenches | #shop-c #shop-f | street | .9
Neon | neon neons fluorescent billboard billboards | !neon | neon city | 1.4
Tokyo | tokyo japan osaka anime | 🗼 !neon | city neon | 1.4
Paris | paris france eiffel | 🗼 | romance city | 1.1
New York | new-york brooklyn manhattan harlem times-square | 🗽 !city | city | 1
Hollywood | hollywood l.a los-angeles california cali malibu | #palm #palm-b !sun | summer city | .9
Vegas | vegas casino gamble gambling jackpot poker dice bet | 🎰 !glitter | luxury party | 1
Road | road roads highway highways freeway lane lanes route | #road-sign !road | road | .9
Bridge | bridge bridges crossing | #bridge | road | .7
Home | home house houses homes hometown | #home-c !warm | home | .15
Room | room rooms bedroom hallway attic basement ceiling floor wall walls | #bed | room | .4
Window | window windows windowpane pane | 🪟 | room rain | .8
Door | door doors doorway doorstep knock knocking | 🚪 | room | .5
Key | key keys unlock lock locked | 🗝️ | room | .5
Bed | bed beds sheets blanket blankets mattress | #bed | room cozy | .7
Pillow | pillow pillows | #cushion 🛏️ | room | .7
Bathtub | bath bathtub shower | #bathtub | room | .7
Couch | couch sofa armchair chair chairs | #sofa | room cozy | .6
Kitchen | kitchen dishes oven stove table dinner | #kitchen-table #stove | home | .6
Stairs | stairs stairway staircase ladder elevator | 🪜 | room | .5
Church | church cathedral chapel altar steeple | #church !halo | faith | 1.4
School | school class teacher homework college | 🏫 | youth nostalgia | .9
Prison | prison jail cell cage caged bars handcuffs trapped | ⛓️ !dark | dark street | .9
Graveyard | grave graves graveyard cemetery coffin funeral buried bury tomb | 🪦 !fog | dark sad | 1.4
Castle | castle castles tower towers palace fortress | #castle | fantasy | 1.1
Hotel | hotel motel lobby penthouse | 🏨 | city luxury | .8
Bar | bar bars-tonight club clubs nightclub | 🪩 !disco | party night | .8
Circus | circus carnival clown clowns carousel ferris-wheel fair | 🎪 !disco | carnival | 1.5
Theater | theater theatre movie movies cinema screen film films scene popcorn | 🎬 !beams | cinema nostalgia | 1
Stage | stage spotlight spotlights curtain encore audience crowd | !beams 🎤 | party music | .8
Farm | farm barn country cowboy cowboys tractor | #tractor #haybale 🤠 | country | 1.3

Rain | rain rains raining rainy rainfall raindrops raindrop pouring drizzle puddle puddles | !rain 🌧️ | rain | 1.3
Storm | storm storms stormy thunder thunderstorm hurricane tornado | !storm ⛈️ | storm rain | 1.4
Lightning | lightning electric electricity shock voltage spark sparks | !bolt ⚡ | storm energy | 1
Snow | snow snowing snowy snowflake snowflakes blizzard snowfall | !snow ☃️ | cold winter | 1.6
Winter | winter december january frost frosty | !snow ❄️ | cold winter | 1.5
Cold | cold colder coldest freezing freeze frozen chilly chill-in-the-air cold-as-ice | !frost ❄️ | cold | 1.3
Ice | icy icicle icicles iceberg glacier | !frost 🧊 | cold | 1.2
Wind | wind winds breeze breezy blow blowing blew | !wind 🍃 | wind | .8
Fog | fog foggy mist misty haze hazy | !fog 🌫️ | cold coast dream | 1.4
Clouds | cloud clouds cloudy overcast grey gray gloomy | !clouds #cloud | cold dream | 1
Sky | sky skies horizon heaven-above | !clouds 🌤️ | sky | .5
Sun | sun sunny sunshine sunlight sunlit sun-kissed | !sun ☀️ | summer happy | 1
Sunset | sunset sunsets dusk twilight golden-hour | !sunset 🌇 | sunset | 1.3
Sunrise | sunrise dawn morning daylight daybreak | !sunset 🌅 | hope morning | .8
Summer | summer july august june summertime | !sun 🏖️ | summer | 1.5
Spring | spring april may-flowers | !bloom 🌷 | spring | .8
Rainbow | rainbow rainbows | 🌈 !rainbow | happy | 1.1
Heat | heat hot hotter burning-up warm warmth warmer | !warm 🔥 | summer | .5
Fire | fire fires flame flames burn burning burned burnt burns ablaze lit | !fire 🔥 | fire anger | .7
Ash | ash ashes ember embers cinders | !embers 🌋 | fire dark | 1.1
Smoke | smoke smoking smoked cigarette cigarettes ashtray vape blunt weed joint | 🚬 !smoke | dark night | .8

Moon | moon moonlight moonlit moons full-moon | !moon 🌙 | night dream | .9
Stars | star stars starlight starry constellation constellations galaxy galaxies | !stars ⭐ | space night dream | .8
Space | space astronaut orbit cosmos cosmic universe gravity satellite satellites mars saturn jupiter venus | #rocket !stars 🪐 | space | 1.4
Rocket | rocket rockets spaceship launch blast-off | #rocket !rise | space energy | 1.3
Comet | comet comets meteor meteors shooting-star shooting-stars | ☄️ !comet | space dream | 1.3
Alien | alien aliens ufo | 👽 | space | 1.3
Night | night nights midnight tonight evening | !night 🌃 | night | .12
Dark | dark darkness darker shadows shadow black | !dark | dark | .4
Light | light lights glow glowing shine shining bright brighter lamp lantern | !lamps 💡 | hope | .25
Candle | candle candles candlelight | #candles !lamps | quiet romance | 1
Dream | dream dreams dreaming dreamed dreamer sleepwalking nightmare | 💭 !dream | dream | .4
Sleep | sleep sleeping asleep awake insomnia wake waking tired lullaby | 😴 !dream | quiet night | .6

Car | car cars whip ride rides riding coupe sedan backseat passenger | #sport | road night | .7
Drive | drive driving drove driver wheel steering gas pedal headlights taillights | #sedan !headlights | road | .8
Supercar | porsche ferrari lambo lamborghini bugatti maserati benz mercedes bentley audi maybach | #racer !headlights | luxury road | 1
Taxi | taxi cab uber | #taxi | city | .9
Truck | truck trucks pickup | #truck | country road | .8
Bike | bike bikes bicycle motorcycle | 🏍️ | road youth | .8
Bus | bus buses bus-stop | 🚌 | city | .8
Train | train trains railroad subway station platform tracks | #engine #carriage | road city | 1
Plane | plane planes airplane flight airport jet jets pilot | ✈️ !clouds | sky | .9
Bags Packed | suitcase suitcases luggage packed packing | 🧳 | road longing | .9
Map | map maps compass atlas lost-my-way direction | 🗺️ | road | .7
Fly | fly flying flew float floating levitate levitating soar | 🕊️ !rise | dream sky | .7
Wings | wing wings feather feathers angel-wings | 🪽 !wings | faith dream | 1
Fall | fall falling fell fallen crash-down | !fall 🍂 | sad | .4
Run | run running ran runaway runner chase chasing chased | 🏃 !speed | road energy | .4
Walk | walk walking walked wander wandering | 🚶 !steps | road | .3
Dance | dance dancing danced dancer dancers dancefloor groove twerk | 💃 !disco | party dance | 1
Jump | jump jumping jumped jumps bounce bouncing leap | 🦘 !hit | party energy | .8
Spin | spin spinning spun twirl dizzy round-and-round turning | 🌀 !whirl | dance | .5
Fight | fight fighting fought war wars battle soldier soldiers army | ⚔️ !hit | anger power | .9
Scream | scream screaming screams shout shouting yell yelling loud louder | 📢 !shout | anger energy | .8
Silence | silence silent quiet hush shh whisper whispers whispering quietly | 🤫 !hush | quiet sad | 1
Stop | stop pause wait waiting standing-still | ✋ !hush | quiet | .2
Break | break breaking broke broken cracked crack shatter shattered shattering pieces | !shatter 🔨 | sad anger | .5
Explode | explode explosion bomb bombs boom blow-up detonate dynamite nuclear | 💣 !boom | energy anger | 1
Lost | lost losing lose lost-you | 🧭 !fog | longing sad | .4
Leave | leave leaving goodbye goodbyes bye farewell gone going-away left-me | 👋 !fade | longing sad | .5
Alone | alone lonely loneliness lonesome solitude by-myself on-my-own | 🪑 !spot | sad quiet | 1.1
Miss You | miss-you missing-you miss-me i-miss come-back | 💌 !fade | longing sad | 1.2
Together | together us-two you-and-i both-of-us | 👫 !warm | romance | .4
Remember | remember memory memories memorize nostalgia nostalgic yesterday used-to back-then the-old-days | 📷 !photos | nostalgia | .9
Forget | forget forgot forgotten erase erased | 🧽 !fade | longing | .6
Lie | lie lies liar lying lied secret secrets | 🤥 | dark | .5
Work | work working job grind hustle hustling office boss | 💼 | street city | .5
Play | play playing game games player players controller arcade | 🎮 | arcade youth | .5
Win | win winner winning won champion champions trophy victory | 🏆 !confetti | power happy | .9
Party | party parties partying celebrate celebration tonight's-the-night | 🎉 !confetti | party | 1.1
Birthday | birthday cake | #cake !confetti | party youth | 1.1
Christmas | christmas santa reindeer mistletoe jingle xmas sleigh | 🎄 !snow | christmas winter | 3
Halloween | halloween trick-or-treat haunted spooky | 🎃 !fog | halloween dark | 2.6
Wedding | wedding marry married bride groom aisle wife husband forever-and-ever | 💒 !bloom | romance | 1
Prayer | pray praying prayer prayers prayed amen bless blessed blessing | 🙏 !halo | faith | 1.2
God | god lord jesus holy hallelujah savior divine gospel soul souls | ✨ !halo | faith | .9
Heaven | heaven heavens heavenly paradise-above gates | ☁️ !halo | faith dream | .9
Hell | hell inferno sin sins sinner sinners damned | 😈 !fire | dark fire | .8
Angel | angel angels halo | 👼 !wings | faith | .9
Devil | devil devils demon demons evil lucifer | 👹 !redden | dark | 1
Ghost | ghost ghosts haunt haunting phantom | 👻 !fog | dark halloween | 1.2
Monster | monster monsters beast vampire vampires zombie zombies werewolf | 🧟 | dark halloween | 1.1
Witch | witch spell spells magic magical wizard potion wand | 🪄 !glitter | fantasy | .9
Dragon | dragon dragons knight knights sword swords | 🐉 !fire | fantasy | 1.2
Superhero | hero heroes superman batman superhero cape | 🦸 | power | .8
Robot | robot robots machine machines cyborg android | 🤖 !glitch | neon future | 1.1
Glitch | glitch static error computer digital hacker matrix code | 💻 !glitch | neon future | 1.1

Phone | phone phones telephone call calls calling called voicemail ringing dial | 📱 !ripple | longing city | .5
Text | text texts texting message messages dm typing | 💬 | city | .5
Photo | photo photos photograph photographs picture pictures polaroid camera portrait | 🖼️ !photos | nostalgia | 1
Letter | letter letters envelope postcard note mail stamp | ✉️ !paper | longing nostalgia | 1
Book | book books page pages story stories chapter novel read reading | 📖 !paper | thought | .6
Pen | pen pencil write writing wrote written words | ✍️ !paper | thought | .3
Newspaper | newspaper headlines magazine news | 📰 | city | .6
Mirror | mirror mirrors reflection reflections | 🪞 !shine | thought | .9
Clock | clock clocks time o'clock hour hours minute minutes seconds tick ticking alarm late | 🕰️ !clock | nostalgia | .3
Money | money cash dollar dollars bands racks bank rich wealth millions million billion paper-chase bag-secured | 💵 !money | luxury street | .9
Gold | gold golden treasure bars-of-gold | 🪙 !glitter | luxury | .7
Coin | coin coins penny pennies quarter change-in-my-pocket | 🪙 | luxury | .5
Gift | gift gifts present ribbon bow | 🎁 | happy | .7
Gun | gun guns pistol glock trigger bullet bullets shoot shooting shot shots nine | 🔫 !hit | street dark | .9
Knife | knife knives blade blades razor dagger stab stabbed | 🔪 | dark anger | .8
Rope | rope string strings thread tied knot | 🪢 | dark | .4
Balloon | balloon balloons | 🎈 !balloons | happy youth | 1.2
Kite | kite kites | 🪁 !wind | youth summer | 1.1
Bubble | bubble bubbles champagne-bubbles bubblegum | 🫧 !bubbles | happy | .9
Toy | toy toys doll dolls teddy puppet puppets | 🧸 | youth nostalgia | 1
Puzzle | puzzle puzzles riddle maze | 🧩 | thought | .8
Tv | tv television channel channels remote cartoons | 📺 !scan | nostalgia room | .9
Radio | radio stereo frequency station-to-station boombox | 📻 !notes | nostalgia music | 1
Vinyl | record records vinyl tape cassette cassettes mixtape dj turntable | 📀 !scratch | music nostalgia | .9
Guitar | guitar guitars bass-guitar riff amp | 🎸 !notes | music rock | 1
Piano | piano keys-of-ivory ivory chord chords | 🎹 !notes | music quiet | 1
Drums | drum drums drummer beat beats 808 808s bassline | 🥁 !rings | music energy | .5
Violin | violin symphony orchestra cello | 🎻 !notes | music | 1
Speaker | speaker speakers subwoofer bass turn-it-up volume | 🔊 !rings | party music | .8
Headphones | headphones earphones airpods | 🎧 | music cozy | 1
Lights Camera | famous fame superstar celebrity paparazzi red-carpet | 🌟 !flashes | luxury | .9
Battery | battery charge plug recharge | 🔋 !bolt | energy | .7
Fence | fence gate gates yard backyard | #picket #gate | home nostalgia | .7
Swing | swing swings playground slide | #swing #slide | youth nostalgia | 1.1

Coffee | coffee tea cup mug cafe espresso latte | ☕ !steam | cozy morning | 1
Wine | wine merlot chardonnay cabernet bottle bottles | 🍷 | romance night | .8
Drink | drink drinks drinking drunk whiskey tequila vodka henny liquor sober shot-glass beer beers | 🥃 !blur | party night | .7
Champagne | champagne toast rose-champagne | 🍾 !bubbles | luxury party | 1
Cocktail | cocktail cocktails margarita mojito pina-colada | #cocktail | summer party | 1
Sugar | sugar candy candies sweet sweets honey syrup lollipop caramel | 🍭 | happy romance | .5
Ice Cream | ice-cream sundae popsicle gelato | #cone_ice | summer happy | 1.2
Chocolate | chocolate cookie cookies brownie | 🍫 | cozy romance | .7
Pizza | pizza burger fries food hungry eat eating lunch breakfast | #pizza #burger | youth | .6
Cherry | cherry cherries strawberry strawberries berry berries | 🍒 | summer romance | .9
Peach | peach peaches mango papaya lemon lemons lemonade orange oranges watermelon | 🍑 | summer | .9
Apple | apple apples eden | 🍎 | nature | .7
Pumpkin | pumpkin pumpkins spice | 🎃 | autumn halloween | 1.4

Bird | bird birds crow crows raven ravens dove doves swan nightingale | 🐦 !birds | sky nature | .8
Butterfly | butterfly butterflies | 🦋 !butterflies | romance spring | 1
Bee | bee bees honeybee buzzing sting | 🐝 | spring nature | .9
Cat | cat cats kitten kitty panther | 🐈 | cozy | .8
Dog | dog dogs puppy hound hounds dawg | 🐕 | home | .5
Wolf | wolf wolves howl howling pack-of-wolves | 🐺 !moon | forest dark | 1.2
Lion | lion lions tiger tigers jaguar roar | 🦁 !shout | power | 1
Snake | snake snakes serpent venom viper | 🐍 | dark | .9
Horse | horse horses stallion unicorn unicorns pony | 🐎 | country fantasy | 1
Fox | fox foxes | 🦊 | forest | 1
Deer | deer doe stag antlers | #stag | forest | 1
Spider | spider spiders web webs spiderweb | 🕷️ | dark halloween | 1
Bear | bear bears | 🐻 | forest | .5
Firefly | firefly fireflies lightning-bug | !fireflies ✨ | summer forest | 1.3

Love | love loves loving loved lover lovers baby babe darling honey-bunny sweetheart | 💗 | romance | .1
Fall In Love | fall-in-love falling-in-love fell-in-love in-love-with | 💘 !kiss | romance | 1.1
Hate | hate hates hated hating despise | 😠 !redden | anger | .8
Anger | angry anger rage furious mad fury violent | 😡 !redden | anger | 1.2
Fear | fear fears afraid scared terrified terror panic anxiety anxious paranoid | 😨 !dark | dark | 1
Sad | sad sadness sorrow blue depressed depression misery miserable tragic | 😞 !rain | sad | 1
Pain | pain painful hurt hurts hurting ache aching agony suffer suffering | 🥀 !redden | sad dark | .8
Numb | numb empty emptiness hollow void nothing-left | 🕳️ !drain | sad quiet | 1.1
Happy | happy happiness joy joyful smile-again glad delighted | 😄 !sun | happy | 1
Crazy | crazy insane psycho wild lunatic mental | 🤪 !whirl | energy | .5
High | high higher highest sky-high cloud-nine | 🎈 !rise | dream | .3
Free | free freedom liberty escape escaped escaping | 🕊️ !birds | hope sky | .6
Hope | hope hopes hopeful believe believing faith wish wishes wishing | 🌠 !stars | hope | .5
Lucky | lucky luck clover fortune seven | 🍀 !glitter | happy | .8
Peace | peace peaceful calm serenity gentle | ☮️ !hush | quiet hope | .8
Young | young youth teenage teenager teenagers kids kid children childhood seventeen sixteen | 🧒 !photos | youth nostalgia | .8
Old | old older elderly grandma grandpa ancient | 🧓 | nostalgia | .3
Death | die dies dying died dead death kill killing killed killer murder | ☠️ !drain | dark sad | .8
Alive | alive living live born rebirth reborn survive survivor survived | 🌱 !bloom | hope power | .5
Forever | forever always eternity eternal infinite infinity endless | ♾️ !stars | romance dream | .4
Beautiful | beautiful beauty gorgeous pretty perfect angelic | 💐 !glitter | romance | .3
Baby Child | newborn cradle infant | 👶 | home | .8
Mother | mama mother mom momma father dad daddy brother sister family | 👪 !warm | home nostalgia | .6
Friend | friend friends homie homies crew squad gang | 🧑‍🤝‍🧑 | youth street | .4
Stranger | stranger strangers nobody no-one nobody-knows | 🕴️ !dark | city sad | .7
Truth | truth true honest honesty promise promises promised swear | 🤝 | thought | .3
Color Red | red crimson scarlet | 🟥 !redden | anger romance | .4
Color Blue | blues indigo cobalt | 🟦 !frost | sad cold | .4
Color Pink | pink rosy magenta | 🩷 | romance | .7
Color Green | green emerald jade | 🟩 | nature | .4
Color Purple | purple violet lavender lilac | 💜 !dream | dream | .7
Color White | white ivory-white snow-white pale | 🤍 | cold | .3
`;
export const library = {};
for (const line of table.trim().split("\n")) {
  if (!line.trim()) continue;
  const [name, words, art, themes, pull] = line.split("|").map((s) => s.trim());
  const shows = art.split(/\s+/);
  library[name] = {
    name,
    words: words.split(/\s+/).map((w) => w.replace(/-/g, " ")),
    pictures: shows.filter((s) => !/^[#!]/.test(s)),
    models: shows.filter((s) => s[0] === "#").map((s) => s.slice(1)),
    wonders: shows.filter((s) => s[0] === "!").map((s) => s.slice(1)),
    things: built[name] ?? [],
    themes: themes.split(/\s+/),
    pull: +pull,
  };
  if (answers[name] && !library[name].wonders.length)
    library[name].wonders.push(answers[name]);
}
export const entryNames = Object.keys(library);

// ---- Finding them in a line
const plain = (w) =>
  w
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’`]/g, "'")
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .replace(/'s$/, "")
    .replace(/in'$/, "ing");
// "t-shirt" was cut into two words above, and so are such words in a lyric.
const single = new Map(),
  phrases = new Map();
for (const e of Object.values(library))
  for (const w of e.words) {
    const parts = w.split(" ").map(plain);
    if (parts.length === 1) {
      if (!single.has(parts[0])) single.set(parts[0], e.name);
    } else {
      const list = phrases.get(parts[0]) ?? [];
      list.push([parts, e.name]);
      phrases.set(
        parts[0],
        list.sort((a, b) => b[0].length - a[0].length),
      );
    }
  }
const slang = {
  tryna: "trying",
  luv: "love",
  nite: "night",
  lite: "light",
  bae: "baby",
  bby: "baby",
  moola: "money",
  guap: "money",
  dough: "money",
  fam: "family",
  ma: "mama",
  frens: "friends",
  heartless: "heartbreak",
  cigs: "cigarettes",
  sis: "sister",
  bro: "brother",
  tix: "ticket",
  thangs: "things",
  runnin: "running",
};
// "ride" and "riding", "hoodie" and "hoodies": try the word, then its stems.
function lookup(w) {
  if (!w) return null;
  const forms = [w, slang[w]];
  if (w.length > 3) {
    if (w.endsWith("in")) forms.push(w + "g");
    if (w.endsWith("ies")) forms.push(w.slice(0, -3) + "y");
    if (w.endsWith("es")) forms.push(w.slice(0, -2));
    if (w.endsWith("s")) forms.push(w.slice(0, -1));
    if (w.endsWith("ed")) forms.push(w.slice(0, -2), w.slice(0, -1));
    if (w.endsWith("ing"))
      forms.push(w.slice(0, -3), w.slice(0, -3) + "e", w.slice(0, -4));
    if (w.endsWith("y")) forms.push(w.slice(0, -1));
  }
  for (const f of forms) if (f && single.has(f)) return single.get(f);
  return null;
}
const nope =
  /^(no|not|never|without|don't|dont|won't|wont|can't|cant|cannot|ain't|aint|isn't|isnt|wasn't|wasnt|didn't|didnt|doesn't|doesnt|wouldn't|shouldn't|couldn't|hate|hated|hates|nobody|nothing|neither|nor|stop|lost|less|quit|enough)$/;
const turns = /^(but|and|then|so|because|cause|'cause|cuz|until|till|when|if)$/;
// Every find in a line: { word (index of its first word), span, name, negated }.
// pins may replace or silence a word: { [index]: entry name, or "None" }.
export function finds(text, pins) {
  const words = text.match(/\S+/gu) ?? [],
    bits = [];
  words.forEach((w, i) => {
    for (const part of w.split(/[-–—/]+/)) {
      const p = plain(part);
      if (p) bits.push([p, i]);
    }
  });
  const out = [],
    taken = new Set();
  for (let b = 0; b < bits.length; b++) {
    const [w, i] = bits[b];
    if (taken.has(b)) continue;
    let name = null,
      span = 1;
    for (const [parts, to] of phrases.get(w) ?? [])
      if (parts.every((p, j) => bits[b + j]?.[0] === p)) {
        name = to;
        span = parts.length;
        break;
      }
    name ??= lookup(w);
    if (!name) continue;
    for (let j = 0; j < span; j++) taken.add(b + j);
    let negated = false;
    for (let j = b - 1; j >= Math.max(0, b - 4); j--) {
      if (turns.test(bits[j][0]) || /[,.;!?]$/.test(words[bits[j][1]])) break;
      if (nope.test(bits[j][0])) {
        // "No, no" and "can't stop loving" keep their meaning.
        negated = !(
          j > 0 &&
          nope.test(bits[j - 1][0]) &&
          bits[j][0] === "stop"
        );
        break;
      }
    }
    // "Can't stop" is no stop at all.
    if (negated && name === "Stop") continue;
    out.push({ word: i, last: bits[b + span - 1][1], name, negated });
  }
  if (pins)
    for (const [k, name] of Object.entries(pins)) {
      const word = +k;
      if (!(word >= 0 && word < words.length)) continue;
      const at = out.findIndex((f) => word >= f.word && word <= f.last),
        was = out[at];
      if (at >= 0) out.splice(at, 1);
      if (name !== "None" && library[name])
        out.push({ word, last: word, name, negated: was?.negated ?? false });
    }
  return out.sort((a, b) => a.word - b.word);
}
