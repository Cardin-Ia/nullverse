// Trigger words by feeling. The first list is the original one and wins when
// a word appears twice. Endings such as -s, -ed and -ing are handled below, so
// only the plain form is needed.
// Words for the more specific effects. These are looked up first.
const fresh = {
  Fire: `fire fires burn burning burned burnt flame flames flaming blaze blazing inferno ignite ember
    embers ash ashes heat hotter hottest scorch bonfire campfire lava volcano gasoline kerosene
    wildfire arson sizzle fever hellfire fuego quema`,
  Ice: `ice icy freeze freezing frozen froze frost frostbite cold colder coldest winter snow snowing
    snowflake snowfall blizzard glacier iceberg icicle chill chilly chills arctic polar december
    avalanche nieve invierno froid neige hiver`,
  Ocean: `ocean oceans sea seas wave waves tide tides tidal tsunami beach shore shoreline seaside
    bay harbor sailing sailor boat anchor lighthouse surf river rivers lake flood flooded
    undertow underwater seashell dolphin whale mermaid playa`,
  Wind: `wind winds windy breeze breezy hurricane tornado cyclone gust gale blowing drift
    drifting drifted sway swaying swept windmill viento`,
  Smoke: `smoke smoking smoky smoked cigarette cigarettes cigar fog foggy haze hazy mist misty vapor
    fumes tobacco exhale inhale steam humo fumee cloud clouds cloudy`,
  Quake: `quake earthquake shake shaking shook shaken tremor rumble rumbling collapse collapsed
    collapsing landslide stomp stomping crumble crumbling crumbled demolish`,
  Sun: `sun sunny sunlight sunshine sunrise sunset sunsets sunbeam summer summertime daylight
    solar july california verano soleil`,
  Moon: `moon moons moonlight moonlit lunar crescent werewolf luna lune`,
  Rainbow: `rainbow rainbows color colors colour colours colorful colourful kaleidoscope prism
    spectrum paint painted painting paintings canvas brush palette arcoiris`,
  Vines: `vine vines root roots rooted tree trees forest woods jungle ivy branch branches
    growing grown grew garden gardens harvest leaf wilderness evergreen willow oak
    bosque foret`,
  Butterflies: `butterfly butterflies flutter fluttering cocoon moth caterpillar metamorphosis
    mariposa mariposas papillon`,
  Falling: `fall falls falling fell fallen drop drops dropped dropping plunge plummet tumble tumbling
    descend descending sink sinking sank sunk slip slipping slipped stumble stumbling
    freefall cliff ledge gravity parachute caer caigo tomber`,
  Flying: `fly flies flying flew flown wing wings winged soar soaring bird birds eagle feather
    feathers airplane airplanes takeoff ascend ascending levitate dove sparrow phoenix volar`,
  Rush: `run runs running runaway race racing raced speed speeding faster fastest hurry rush rushing
    drive drives driving drove highway freeway engine motor wheels racecar ferrari porsche
    lamborghini motorcycle accelerate chase chasing chased adrenaline zoom sprint corre correr courir`,
  Spiral: `spin spins spinning spun spiral spiraling dizzy whirl whirling whirlwind whirlpool twirl
    twist twisted twisting swirl swirling vertigo carousel orbit revolve rotate hypnotize hypnotized
    hypnotic crazy insane lunatic maze labyrinth trance delirious loco loca folle`,
  Bubbles: `bubble bubbles float floats floating floated drink drinks drinking drank drunk champagne
    wine beer liquor whiskey vodka tequila bottle bottles bartender tipsy cheers soda fizz swim
    swimming swam dive diving balloon balloons borracho ivre`,
  Explosion: `explode explodes exploded exploding explosion boom bang bomb bombs bombing blast
    blasted detonate dynamite grenade nuclear burst bursting erupt eruption kaboom implode supernova`,
  Music: `music musical sing sings singing sang sung melody melodies harmony
    chorus rhythm bass drum drums guitar guitars piano violin saxophone trumpet dance dances dancing
    danced dancer dancefloor disco radio jukebox concert orchestra symphony lullaby karaoke speaker
    speakers headphones groove cancion musica bailar baila bailando danser danse chanson musique`,
  Echo: `echo echoes echoing echoed voice voices repeat repeating resound reverberate reverb voix`,
  Shout: `shout shouts shouting shouted yell yelling yelled loud louder loudest holler roar roaring
    howl howling howled megaphone siren sirens alarm grita gritar crier`,
  Whisper: `whisper whispers whispering whispered secret secrets secretly murmur mumble hush hushed
    quiet quietly shh rumor confess confession confessions unsaid unspoken susurro secreto`,
  Kisses: `kiss kisses kissing kissed lips lipstick mouth smooch flirt flirting mistletoe
    beso besos besar bisou labios`,
  Shadow: `dark darker darkest darkness shadow shadows shadowy black blackout blackness abyss evil
    wicked sinister midnight void demon demons devil villain nocturnal oscuro oscuridad sombra noir`,
  Ghost: `ghost ghosts ghosted ghostly spirit spirits phantom haunt haunted haunting haunts
    apparition seance poltergeist afterlife fantasma fantome`,
  Confetti: `happy happier happiest happiness happily joy joyful laugh laughs laughing laughed
    laughter smile smiles smiling smiled giggle fun party parties partying birthday
    delight delighted euphoria bliss yay hooray feliz alegria sonrisa heureux sourire`,
  Royal: `king kings queen queens crown crowns crowned throne royal royalty prince princess kingdom
    empire emperor castle palace majesty regal legend legends legendary glory glorious champion
    champions reina corona reine`,
  Money: `money cash dollar dollars rich richer wealth wealthy millionaire billionaire million
    millions billion bank banks wallet paycheck greed greedy expensive profit hustle hustling
    debt luxury gucci dinero`,
  Diamond: `diamond diamonds jewel jewels jewelry gem gems emerald sapphire pearl pearls ruby
    necklace bracelet gold golden silver platinum sparkle sparkles sparkling glitter glitters
    glittering glisten glistening treasure crystal crystals chandelier diamante`,
  Neon: `neon city cities downtown street streets nightclub nightlife vegas tokyo hollywood
    broadway billboard billboards skyscraper skyscrapers headlights streetlight streetlights
    spotlight limelight subway taxi ciudad`,
  Fireworks: `firework fireworks celebrate celebrates celebrating celebration celebrated countdown
    victory victorious triumph triumphant winning winner winners carnival festival parade encore
    fiesta`,
  Holy: `god gods goddess angel angels angelic heaven heavens heavenly holy pray prays praying prayed
    prayer prayers church cathedral saint saints soul souls bless blessed blessing blessings
    hallelujah amen jesus divine sacred gospel worship praise miracle miracles salvation
    redemption dios cielo alma dieu ange`,
  Clock: `clock clocks hour hours minute minutes hourglass deadline tick ticking calendar
    eternity eternal tiempo horas reloj temps heure`,
  Eyes: `eye eyes gaze gazing gazed glance watching watched watches blink blinking blind blinded
    wink eyelash pupils mirage ojos mirada yeux`,
  Chains: `chain chains chained trap traps trapped cage caged prison prisoner prisoners jail
    locked handcuffs shackles shackled captive captured rope leash imprisoned stuck hostage cadenas`,
  Toxic: `toxic poison poisoned poisonous venom venomous drug drugs drugged pill pills
    addict addicted addiction addictive cocaine heroin acid radioactive snake snakes serpent
    infected virus veneno droga`,
  Glitch: `glitch glitches glitching error errors fake fakes faking faked lie lies lied liar liars
    lying malfunction simulation illusion illusions robot robots machine machines mask masks
    pretend pretending pretended deceive deception mentira mentiras mensonge`,
  Binary: `computer computers code codes coded coding digital internet online offline phone phones
    telephone cellphone text texts texting texted message messages email screen screens
    password data matrix hacker hacked algorithm wifi instagram twitter tiktok facebook
    selfie selfies video videos camera cameras television pixel pixels keyboard`,
};
const core = {
  Tears:
    "tear tears tearful rain cry cries crying cried sad sadness sorrow drown drowning goodbye blue weep weeping miss missed missing",
  Blood:
    "blood bloody bleeding bleed bled cut scar scars wound wounded pain hurts hurt knife crimson red",
  Fracture:
    "break breaks breaking broke broken heartbreak shattered shatter glass crack cracks falling lost loss crash apart",
  Heartbeat:
    "heart heartbeat hearts love loved loving kiss kisses pulse breathe breathing alive forever",
  Lightning: "lightning electric shock thunder storm burn burning fire explode",
  Petals:
    "rose roses flower flowers blossom bloom spring beautiful beauty tender soft gentle",
  Stars:
    "stars star sky dream dreams dreaming moon night heaven shine sparkle light lights",
  Anger:
    "anger angry rage raging hate hated fury furious fight fighting scream screams screaming war destroy",
  Loneliness:
    "lonely alone loneliness lonesome empty nobody abandoned silence silent isolated",
  Fear: "afraid scared fear fears scary terrified nightmare nightmares haunt haunted haunting ghost ghosts shadows darkness trembling",
  Hope: "hope hopes hoping believe rise rising faith dawn sunrise tomorrow heal healing",
  Nostalgia:
    "remember remembered remembering memory memories yesterday childhood photograph photographs polaroid nostalgia reminisce",
  Glow: "never gone die dead stay home warmth",
};
const more = {
  Tears: `sob whimper wail mourn mourning grief grieve grieving regret regretful sorry apologize
    apology melancholy misery miserable unhappy gloom gloomy downpour drizzle raindrop teardrop
    rainy puddle flood drench soaked wept weepy heartache heartsick despair desperate hopeless
    helpless blues bittersweet farewell depressed depression sink sinking sunk ocean tide wave
    river sea sadder saddest sigh funeral bury buried grave tombstone cemetery hearse casket coffin
    widow tissue mascara monsoon dreary sullen somber teary downhearted disappoint disappointed
    disappointment unloved undone lagrima lagrimas llorar lloro llorando triste tristeza lluvia
    larmes pleure pleurer chagrin adios`,
  Blood: `bruise bruised stab stabbed razor blade dagger sword bullet gun trigger shot gunshot
    wounds gash slit slice carve vein veins artery thorn thorns barbed sting stung ache aching sore
    injury injured suffer suffering agony torture torment torn flesh bone bones skull vampire fang
    fangs bite bitten bitter poison venom toxic sharp needle murder murdered murderer kill killed
    killer killing slaughter massacre butcher sacrifice scarlet ruby wine maroon scarred scab
    stitches bandage crucify cross nail nails sangre dolor herida sang rouge`,
  Fracture: `broke breakup breakdown heartbroken heartbreaker smash smashed fracture fragile
    fragment fragments split splinter snap snapped collapse collapsed crumble crumbling crush
    crushed ruin ruins ruined wreck wrecked wreckage rip ripped shard shards pieces mirror porcelain
    china divide divided divorce separate separated separation leave leaving left letting betray
    betrayed betrayal cheat cheated cheater liar lie lied lies lying deceive fake fallen fell fall
    fade fading faded unravel tangled damage damaged ending ended over demolish topple avalanche
    earthquake quake rupture sever severed erase erased delete unfix worthless useless roto rota
    adieu brise`,
  Heartbeat: `lover lovers beloved darling dear baby babe honey sweetheart sweetie sugar valentine
    romance romantic passion passionate desire crave craving want wanting need yearn yearning longing
    adore adored devotion devoted infatuated crush embrace hug hugged cuddle hold holding touch
    touching touched caress lips skin chest breath breaths heartstrings soulmate soul together
    marry married wedding bride groom vow promise always eternal eternity endless always faithful
    intimate affection cherish cherished treasure obsessed obsession addicted addiction beat beats
    beating flutter butterflies blush amor amore amour corazon coeur beso besos bisou querida
    querido mine`,
  Lightning: `bolt flash flashes spark sparks strike struck struck hurricane tornado cyclone tempest
    voltage volt electricity electrify electrified surge power powerful blast blasted boom bang
    explosion exploding erupt eruption volcano lava flame flames blaze blazing ignite ignited
    inferno burned burnt scorch scorched ember embers ash ashes smoke wildfire dynamite bomb bombs
    detonate rocket laser neon static wire wired live adrenaline rush speed racing thrill thrilling
    wild insane crazy madness rebel riot loud louder bass drop lit fireworks thunderstorm charged
    overload fuego rayo tormenta feu foudre`,
  Petals: `petal petals blossoms lily lilies daisy daisies tulip tulips orchid lavender violet violets
    sunflower sunflowers jasmine garden gardens meadow bouquet honeysuckle magnolia cherry peach
    sweet sweetest sweeter sweetness lovely pretty gorgeous graceful grace delicate silk satin
    velvet lace feather feathers perfume fragrance scent butterfly bird birds songbird nightingale
    dove doves breeze whisper whispered whispering lullaby calm peace peaceful serene serenity ease
    pure purity innocent innocence angel angels angelic charm charming elegant grow growing blooming
    summer sunshine orchard vine ivy leaf leaves flor flores rosa fleur bella hermosa hermoso
    belle`,
  Stars: `starry starlight stardust starlit constellation constellations galaxy galaxies cosmic
    cosmos universe universal space astronaut orbit planet planets saturn venus jupiter mars comet
    meteor nebula eclipse lunar moonlight moonlit moonlight midnight twilight dusk nighttime nights
    tonight evening skies heavens heavenly celestial infinite infinity dreamer dreamt dreamy
    daydream asleep sleep sleeping sleepless shining shiny glow glowing glitter glittering glisten
    glimmer shimmer shimmering twinkle dazzle dazzling brilliant bright brighter brightest diamond
    diamonds gold golden silver crystal crystals jewel magic magical wish wishes wishing miracle
    wonder wonderland aurora beam lantern candle candles satellite noche luna estrella estrellas
    cielo sueno suenos nuit etoile etoiles lune ciel`,
  Anger: `mad rageful enraged outrage wrath hatred hating despise loathe resent resentment spite
    spiteful vengeance revenge avenge violent violence brutal savage vicious cruel cruelty monster
    beast demon demons devil devils satan hell hellish damn damned curse cursed punch punched kick
    kicked hit hitting slap slapped slam slammed beaten attack attacked battle battles battlefield
    enemy enemies army soldier soldiers weapon weapons yell yelling yelled shout shouting shouted
    roar roaring growl snarl fist fists choke choked strangle jealous jealousy envy greed greedy
    betrayer traitor villain chaos destruction destroyed destroyer obliterate annihilate crushed
    hostile fierce odio rabia guerra colere haine`,
  Loneliness: `solitude solitary lone loner isolate isolation emptiness hollow void vacant vacuum
    vacancy desert deserted desolate barren cold colder coldest freeze freezing frozen froze ice icy
    winter snow frost numb numbness stranger strangers stranded forgotten forsaken forsake unwanted
    unseen unheard invisible ignored neglected rejected rejection outcast exile exiled orphan
    distant distance faraway away without none nowhere noone nothing nothingness quiet stillness
    hush mute muted echo echoes echoing absence absent gray grey island bare solo sola soledad vacio
    silencio seul seule solitude silence`,
  Fear: `frightened frighten fright frightening terror terrify terrifying horror horrible horrifying
    horrified panic panicking anxiety anxious nervous worry worried worries dread dreadful creep
    creeping creepy eerie spooky spirit spirits phantom shadow shadowy dark darker darkest dim
    blackness black abyss danger dangerous threat threaten threatened hide hiding hidden escape run
    running chase chased chasing hunted hunter prey trap trapped cage caged prison prisoner chains
    chained locked suffocate suffocating paranoid paranoia insomnia tremble shiver shivering shiver
    shaking shake shook quiver shudder scare scares whispers stalker lurking witch curse zombie
    grim reaper doom doomed miedo oscuro oscuridad sombra peur ombre`,
  Hope: `hopeful optimism believe believer believed believing belief trust trusted trusting pray
    prayer prayers praying prayed blessed blessing blessings bless salvation saved savior saviour
    save saving rescue rescued redeem redemption free freedom freely liberty fly flying flew soar
    soaring wings wing climb climbing risen ascend ascending higher highest reach reaching morning
    daybreak sunlight sun sunny daylight horizon rainbow rainbows light brand renew renewed rebirth
    reborn begin beginning new future someday strong stronger strongest strength brave bravery
    courage courageous fearless overcome overcame survive survived survivor surviving victory
    victorious win winning winner winners won champion champions triumph hallelujah amen healed recover recovery
    recovering mend mended better guide guided shelter safe safely safety joy joyful happy happiness
    happily smile smiling laugh laughing laughter celebrate dance dancing esperanza esperar libre
    libertad espoir`,
  Nostalgia: `nostalgic reminiscing recall recollect recollection forget forgetting forgot
    childish child children kid kids youth young younger youngest innocence photo photos picture
    pictures portrait album letter letters postcard diary journal scrapbook vinyl record records
    cassette tape tapes radio jukebox vintage antique retro old older oldest past history ago once
    before back backwards rewind return returning returned anniversary reunion hometown homesick
    neighborhood playground schoolyard school classroom graduation grandma grandpa grandmother
    grandfather mama papa mother father mom dad sister brother family souvenir souvenirs heirloom
    attic faded dust dusty sepia autumn september october november december time timeless clock hourglass
    seasons recuerdo recuerdos recordar ayer souvenir hier`,
  Glow: `gone death dying dies died goodnight last final finally only everything everybody everyone
    nothing ever world truth true real secret secrets king queen crown throne fame famous legend
    legendary glory glorious perfect perfection beast now yes no god goddess lord holy sacred
    sinner sinners sin sins saint saints money rich cash power high highs drunk drugs drug whiskey
    wasted fast faster stop wait listen look watch believe begging beg please hot heat fever sweat
    sexy seduce temptation tempted tempt paradise body mind truth young vida muerte mort vie`,
};
const extra = {
  Grief: `grief grieving grieve grieved bereavement funeral funerals graveside headstone cemetery
    obituary elegy requiem goodbye farewell widow widower widowed memorial mourn mourner
    mournful mourning sorrowful casket tombstone gravestone ashes loss losses eulogy
    condolences burial buried bury orphan orphaned lifeless lifeline departed passing lament
    lamentation irreparable inconsolable tragedia duelo luto deuil adieu`,
  Regret: `regret remorse remorseful guilt guilty guiltless shame ashamed apologize apologise apology
    apologies sorry unsaid undo undone forgive forgiveness unforgiven unforgivable mistake
    mistaken misstep fault blame blamed rewind hindsight repent repentance atone redemption
    coward squander confess confession dishonest betrayal regrets regrettable renounce
    backtrack pardon regretful culpa perdon perdoname disculpa arrepentido desole`,
  Devotion: `devotion devoted devote altar vows vow promise promises promised loyal loyalty faithful
    faithfulness soulmate lifetimes eternity eternal always forever sweetheart darling protect
    shelter sanctuary guardian cradle treasure cherish cling clingy commitment commit
    committed dedicate dedication sacred precious beloved wed wedding marriage married marry
    fiance amorcito carino prometo contigo toujours fidelite`,
  Euphoria: `euphoria euphoric ecstatic ecstasy rapture elated elation euphorie paradise bliss blissful
    delight delightful jubilant jubilation exhilaration overjoyed joyous joyride breathless
    weightless untouchable unstoppable invincible happiness happy thrilled excitement smiling
    grin laughter giggling celebration delirious blissfully exultant exalted thrill rejoice
    radiant vibrance alegria felicidad feliz bonheur ivresse`,
  Panic: `panic panicked panicking anxiety anxious hyperventilate suffocate suffocating suffocation
    breathless breathlessness claustrophobic agitated alarm alarms sirens siren overwhelmed
    overthinking overthink restless sleepless insomnia dizzy disoriented nervous nerves nausea
    nauseous racing paranoia paranoid nightmare frantic hysterical uneasy worry worried
    worries terror terrified sweating dread flinch shiver tremors meltdown manic ansiedad
    panico miedo angoisse`,
  Rebirth: `rebirth reborn newborn renewal renewed revive revival revived resurrect resurrection phoenix
    dawn sunrise awaken awakening awake restart reboot reset rebuild rebuilt blossom bloom
    emerge heal healed recovery recover restore restored regenerate return comeback survive
    survival survivor breathe exhale inhale begin anew change transform transformation
    butterfly metamorphosis arise mend mended repair renacer despertar amanecer renaitre
    renaissance`,
  Defiance: `defiance defy defiant rebel rebellion revolution revolutionary resist resistance refuse
    refusal fight fighter fearless fearlessly brave bravery courage courageously battle
    conquer warrior soldier unstoppable unbreakable unshaken undefeated unafraid untamed
    unchained riot protest rise overthrow never surrender challenge dare daring roar victor
    victory champion conqueror strength stronger resilient resilience outcast renegade freedom
    libertad guerrero victoire`,
  Void: `void numb numbness empty emptiness hollow hollowness absent absence vanish disappear invisible
    invisibility erase erased nowhere oblivion distant distance silent silence lost
    disconnected disconnect disassociate dissociate detached detachment meaningless sink
    sinking abandon abandoned isolation isolate isolated space vacuum abyss mute muted
    voiceless unseen soulless lonely blank faded blur blurry forgotten ghosted shadowless
    vacant vacancy desolate deserted drained lifeless vacio silencio vide oublier`,
  Collision: `collision collide colliding wreck wreckage crash smash slam smack bang bangbang boom kick
    punch explode explosive clap thunder impact struck strike pounding pound thump thud bass
    drum drums snare kickdrum drop bassline dubstep stomp blast cannon gunshot shotgun bullets
    shot bomb detonate demolition shockwave ram knockout uppercut ricochet slamming hammer
    slay clatter rumble dynamite detonation choque golpe impacto fracas`,
  Rupture: `rupture rip tear sever separate separation parting split breakup breakups divorce shattered
    shatter snap splinter divide destroy destruction collapse fracture cracked break breaking
    betray betrayal abandon departure end ending final finished ruined ruin damage damaged
    disconnect severed unravel disintegrate disintegration crumble dissolve undone dismantle
    demolished torn apart cutoff cuttings fallout closure explode dismantled wrecked goodbye
    adios ruptura romper rompu`,
  Longing: `longing longed yearn yearning crave craving desire want wish missing miss missed wait waiting
    hoping ache aching need hunger hungry homesick homesickness wistful wistfulness
    sentimental nostalgia reminisce memories remembered daydream daydreaming sleepless
    distance endless unsent unread unreachable unanswered unrequited someday somewhere somehow
    wishing desperate desperately return lonely lonelyheart doorstep impatient patience
    impatiently searching seeking lost madrugada extrano saudade manque souvenir`,
  Gravity: `gravity gravitational weight heavy heavier heaviest weigh weighty burden pressure stressed
    stress strain crushing crush sinking drown drownings dragging anchor chains chained prison
    trapped cage falling fall downwards downward downfall bottom depths beneath underground
    underwater rockbottom burdened unbearable carrying carry carried responsibility load
    overloaded overload exhausted exhaustion weary tired drained breathless shoulder shoulders
    mountain mountains endure endurance pull pulling earth ground grounded cement stone
    concrete hierro pesado poids lourd`,
};
const lookup = new Map();
for (const list of [fresh, core, more, extra])
  for (const [effect, words] of Object.entries(list))
    for (const word of words.trim().split(/\s+/))
      if (!lookup.has(word)) lookup.set(word, effect);
for (const effect of Object.keys(extra))
  lookup.set(effect.toLowerCase(), effect);
// Too common to deserve an effect each time, or a false friend of a stem.
for (const word of `time old only no yes now new before back look once run left over want need
  everyone everybody world ever nothing away without none live wait stop baby better last hit cross
  dear staring stared stare stares starring winding numbed timed newly hiding liked`.split(
  /\s+/,
))
  if (!Object.values(core).some((w) => w.split(" ").includes(word)))
    lookup.delete(word);
const skip = new Set(
  "staring stared stares starring bested rested wander wandered lighter winder nailed wining bared baring wares caring cared careful waved waving waver spaced spacing timing times iced shorts crossing".split(
    " ",
  ),
);

export const plainWord = (raw) =>
  raw
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
// "burnin’", "whispers" and "cherishing" all lead to their plain form.
function* roots(raw, w) {
  yield w;
  if (/['’]s$/i.test(raw.replace(/[^\p{L}\p{N}'’]+$/u, "")))
    yield w.slice(0, -1);
  if (w.length < 5 || skip.has(w)) return;
  if (w.endsWith("ies") || w.endsWith("ied")) yield w.slice(0, -3) + "y";
  for (const end of ["s", "es", "ed", "ing", "in", "ly", "ness", "ful", "less"])
    if (w.endsWith(end)) {
      const stem = w.slice(0, -end.length);
      // Without its apostrophe, "in" ends too many ordinary short words.
      const short = end === "in" && !/in['’]/i.test(raw);
      if (stem.length < (short ? 4 : 3)) continue;
      yield stem;
      if (/^(ed|ing|in)$/.test(end)) {
        yield stem + "e";
        if (stem.at(-1) === stem.at(-2)) yield stem.slice(0, -1);
      }
    }
}
// The plain word and every form it may come from.
export function formsOf(raw) {
  const w = plainWord(raw);
  return w ? [...roots(raw, w)] : [];
}
export function feelingOf(raw) {
  const w = plainWord(raw);
  if (!w) return undefined;
  for (const root of roots(raw, w))
    if (lookup.has(root)) return lookup.get(root);
}
export const triggerWords = lookup.size;
export const allWords = [...lookup.keys()];
