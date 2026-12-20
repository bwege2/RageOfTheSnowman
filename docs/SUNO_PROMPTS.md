# Suno-Prompts für die Musik von „Rage of the Snowman“

Dreizehn Stücke: zwölf für die festen Plätze im Spiel und ein Insider-Lied. Fünf davon sind Weihnachts-Hardstyle oder härter: **1, 5, 8, 9 und 10**.

## So geht's

1. In Suno **Custom Mode** einschalten und das neueste Modell wählen.
2. Pro Stück **Title**, **Style** und **Exclude** kopieren. **Instrumental einschalten**, außer bei Nr. 1 und Nr. 13. Dort kommt der Text ins Feld **Lyrics**.
3. Suno macht pro Durchgang mehrere Versionen. Auf der Webseite anhören und nur den Gewinner herunterladen.
4. Datei umbenennen (Name steht bei jedem Stück, z. B. `boss.mp3`) und hier ablegen:
   `/home/leo/proj/jamsAreMyJam/wintergenjam2026/.work/musik/`
   WAV ist am besten, MP3 geht auch.
5. Bescheid sagen. Schleife, Lautstärke und Einbau macht das Skript `tools/audio/music.mjs`.

**Daran erkennst du die gute Version:** Der Hauptteil kommt mindestens zweimal gleich vor (dann klingt die Schleife nahtlos), das Tempo bleibt gleich, und bei den Kampfstücken singt niemand. Ein langes Intro stört nicht, es läuft nur einmal.

**Wenn es schnell gehen soll:** Zuerst 1, 4, 8 und 2. Alle leeren Plätze leihen sich so lange ein vorhandenes Stück.

## Wichtig: Rechte

Das Spiel wird veröffentlicht, und beim Jam gibt es Preisgeld. Deshalb nur Songs verwenden, die mit einem **bezahlten Abo heruntergeladen** wurden (Stand Dezember 2026, laut Suno):

| Tarif | Downloads | Kommerzielle Nutzung |
|---|---|---|
| Free | höchstens 7 Probe-Downloads insgesamt | nein |
| Pro | 20 pro Monat | ja |
| Premier | 60 pro Monat | ja |

Jeder Song zählt einmal, auch wenn du ihn mehrfach oder in mehreren Formaten lädst. Es zählt der Download, nicht das Anhören.
Quellen: <https://help.suno.com/en/articles/13614785> und <https://suno.com/blog/suno-updates-tos>

Im Spiel, auf der itch.io-Seite und in `docs/ASSET_AUTHORS.md` steht dann, dass die Musik mit Suno entstanden ist.

---

## 1. `title` – Titelbild und Hauptmenü (Weihnachts-Hardstyle, mit Gesang)

Das Aushängeschild. Der Refrain soll nach einmal Hören hängen bleiben. Instrumental **aus**.

**Title**
```text
Rage My Little Snowman
```
**Style**
```text
Euphoric Christmas hardstyle anthem, 150 BPM, A minor with a triumphant major turn. Massive distorted hardstyle kick with rolling reverse bass, soaring supersaw lead with a simple melody you can sing after one listen, sleigh bells on the offbeat, tubular bells, bright children's-choir pads, big brass stabs. Grumpy deep male storyteller voice in intro and break, shouted festival crowd vocals in the drops. Funny, furious, larger than life. Constant tempo, modern loud festival mix, two drops with the same melody, hard ending, no fade-out
```
**Exclude**
```text
trap, lo-fi, acoustic ballad, autotune rap, fade out
```
**Lyrics**
```text
[Intro: howling wind, sleigh bells, one church bell]
[Spoken word: deep grumpy voice]
They gave me a carrot.
They gave me a scarf.
Then somebody... gave me a chainsaw.
Merry Christmas.

[Build-up: claps, snare roll, rising synth]
Roll it! Pack it! Stack it up high!
Roll it! Pack it! Snowballs in the sky!
Three! Two! One!

[Drop: hardstyle kick, euphoric lead, festival crowd sings along]
Rage, my little snowman!
Swing it while you're frozen!
Merry Christmas! (Hey! Hey!)
Rage, my little snowman!
You're the one they've chosen!
Merry Christmas! (Ho! Ho! Ho!)

[Break: music box, soft children's choir, no drums]
Silent night, broken light,
someone started a snowball fight.
Carrot nose and button eyes,
not one of us will apologize.
Merry Christmas...

[Build-up: snare roll, crowd clapping, rising synth]
Roll it! Pack it! Stack it up high!
Roll it! Pack it! Somebody's gonna fly!
Three! Two! One!

[Drop: hardstyle kick, euphoric lead, festival crowd sings along]
Rage, my little snowman!
Swing it while you're frozen!
Merry Christmas! (Hey! Hey!)
Rage, my little snowman!
You're the one they've chosen!
Merry Christmas! (Ho! Ho! Ho!)

[End: hard stop, one last sleigh bell]
[Spoken word: deep grumpy voice]
...and a happy new ice age.
```

## 2. `shop` – Knecht Ruprechts Tools for Destruction

Schmieriger Baumarkt-Verkäufer, Dauerrabatt, alles leicht illegal. Läuft lange, darf nicht nerven.

**Title**
```text
Everything Must Go
```
**Style**
```text
Sleazy comedy lounge polka, 112 BPM, swung. Accordion and muted trumpet share a catchy sly melody, upright bass oom-pah, brushed drums, vibraphone, cheap bossa nova organ, cash-register bells and dropping coins as percussion, a few sleigh bells. Sounds like a shady discount hardware store at Christmas run by a charming crook. Relaxed, winking, warm. Instrumental, constant tempo and loudness, repeating 16-bar main theme, no fade-out
```
**Exclude**
```text
vocals, singing, EDM drop, heavy guitars, fade out
```

## 3. `training` – Training und Combo-Schule

Man ist in einer Tiefkühltruhe und übt. Muss auch nach zwanzig Minuten noch angenehm sein.

**Title**
```text
Freezer Beats
```
**Style**
```text
Cold lo-fi hip hop, 84 BPM. Dusty boom-bap drums, warm round sub bass, music box and glassy celesta melody, soft electric piano chords, vinyl crackle, low freezer hum, tiny ice clinks as hi-hats, sparse sleigh bells. Calm, cosy, slightly sad and slightly silly, very unobtrusive, made for long practice sessions. Instrumental, constant tempo and loudness, short repeating loop structure, no build-ups, no fade-out
```
**Exclude**
```text
vocals, singing, rap, loud drums, EDM drop, fade out
```

## 4. `yard` – Arena 1: Vorgarten

Nachbarschaftskrieg mit Lichterketten. Das erste Kampfstück, das jeder hört: flott, frech, gute Laune.

**Title**
```text
Get Off My Lawn
```
**Style**
```text
Fast Christmas surf punk, 168 BPM. Twangy tremolo-picked surf guitar with spring reverb playing a catchy minor melody with a cheeky happy turn, crunchy power chords, driving picked bass, energetic live drums with surf snare rolls, sleigh bells, a few gang shouts of "Hey!". Suburban neighbourhood war with too many fairy lights. Instrumental, constant tempo, verse and chorus repeat, punchy garage mix, hard ending, no fade-out
```
**Exclude**
```text
lead vocals, sung lyrics, ballad, synth pop, fade out
```

## 5. `market` – Arena 2: Weihnachtsmarkt (Blasmusik-Hardstyle)

Neun Euro für eine Bratwurst, alle betrunken. Blaskapelle trifft Hardstyle-Kick.

**Title**
```text
Nine Euros for a Sausage
```
**Style**
```text
Drunken Christmas market hardstyle, 150 BPM. Oompah brass band with tuba, clarinet, trombone and accordion plays a swaying beer-hall melody that crashes into a massive hardstyle kick with reverse bass and the same melody on a supersaw lead. Sleigh bells, clinking mugs, whistles, rowdy crowd shouting "Hey! Hey!". Slightly out of tune on purpose, silly, loud, unstoppable. Instrumental apart from crowd shouts, constant tempo, two equal drops, hard ending, no fade-out
```
**Exclude**
```text
lead vocals, sung lyrics, rap, ballad, fade out
```

## 6. `factory` – Arena 3: Santas Werkstatt™

Dunkle Fabrikhalle, Fließbänder, streikende Elfen. Stumpf, maschinell, mit Spielzeug.

**Title**
```text
Unpaid Overtime
```
**Style**
```text
Dark industrial hard techno in a toy factory, 140 BPM. Pounding distorted kick, hammers on metal, hissing steam, ratchets and conveyor belts as percussion, ominous analog bass sequence, creepy celesta and music box with a sneaky melody in the spirit of Dance of the Sugar Plum Fairy, squeaky toys as accents. Mechanical, menacing, funny. Instrumental, constant tempo, main groove repeats, no fade-out
```
**Exclude**
```text
vocals, singing, happy pop, acoustic guitar, fade out
```

## 7. `summit` – Arena 4: Klimagipfel

Wichtigtuerei auf einem schmelzenden Berg, 900 Privatjets. Ganz großes Orchester, leicht peinlich.

**Title**
```text
Non-Binding Resolution
```
**Style**
```text
Pompous cinematic orchestra over fast drum and bass, 174 BPM. Heroic brass fanfares, marching snare, epic wordless choir, alpine horns, timpani, rolling reese bass and sharp breakbeats, sleigh bells. Sounds like a self-important conference on a mountain that is falling apart. Grand, urgent, ironic. Instrumental, constant tempo, strong repeating main theme, no fade-out
```
**Exclude**
```text
lead vocals, sung lyrics, rap, lo-fi, fade out
```

## 8. `boss` – Bosskämpfe (Weihnachts-Rawstyle)

Wer das hört, weiß: jetzt wird es ernst. Das härteste Hardstyle-Stück mit einem bösen Glockenmotiv.

**Title**
```text
Naughty List
```
**Style**
```text
Aggressive Christmas rawstyle, dark hardstyle, 155 BPM. Brutal distorted kick rolls, screeching leads, dark reverse bass, fast hypnotic minor ostinato on tubular bells and glockenspiel like an evil carol, church bells, sleigh bells, hateful choir stabs, short cinematic break with a massive build-up. Relentless boss-fight energy, evil but fun. Instrumental, constant tempo, two equal drops, tight loud festival mix, hard ending, no fade-out
```
**Exclude**
```text
lead vocals, sung lyrics, happy pop, acoustic, fade out
```

## 9. `sun` – Endboss: die Sonne (Italowestern trifft Hardstyle)

Das Duell am Ende: Schneemann gegen Sonne. Erst Hitzeflimmern, dann volle Wut.

**Title**
```text
Two Degrees Over
```
**Style**
```text
Epic final boss music, 150 BPM, spaghetti western meets symphonic metal and hardstyle. Whistled desert melody, twangy baritone guitar, lonely trumpet and shimmering heat-haze strings in the intro, then heavy distorted guitars, double-bass drums, giant hardstyle kicks, epic wordless choir and burning brass with the same melody. Scorching, threatening, heroic. Instrumental, constant tempo, the full-power main section repeats, no fade-out
```
**Exclude**
```text
lead vocals, sung lyrics, country pop, ballad, fade out
```

## 10. `ruprecht` – Geheimboss: Knecht Ruprecht (Krampus-Hardcore)

Keller, Ketten, Ofenglut. Das dunkelste und schnellste Stück im Spiel.

**Title**
```text
Have You Been Good
```
**Style**
```text
Dark Krampus hardcore, 200 BPM with half-time doom sections. Gothic pipe organ plays a twisted minor version of an old German St. Nicholas children's song, rattling chains, whip cracks, deep growling wordless male choir, crushing doom metal guitars, then pounding frenchcore kicks with the same organ melody. Cold cellar, furnace glow, menacing, grimly funny. Instrumental, the fast main section repeats, no fade-out
```
**Exclude**
```text
lead vocals, sung lyrics, rap, happy pop, fade out
```

## 11. `victory` – Sieg (Jingle)

Ich brauche nur 5–10 Sekunden. Suno macht meist mehr daraus, ich schneide den besten Anfang heraus. Wichtig ist, dass es **sofort** losgeht.

**Title**
```text
Winner Winner Frozen Dinner
```
**Style**
```text
Very short victory jingle, about 10 seconds, 150 BPM. Starts immediately with a triumphant brass fanfare, sleigh bells, timpani roll, one huge hardstyle kick and a cheering crowd on the final chord, the very last trumpet note is comically wrong. Instrumental, no intro, hard ending
```
**Exclude**
```text
vocals, singing, long intro, fade out
```

## 12. `gameover` – Niederlage (Jingle)

Vom Schneemann bleibt eine Pfütze. Auch hier reichen 5–10 Sekunden ab dem ersten Ton.

**Title**
```text
Puddle
```
**Style**
```text
Very short sad comedy jingle, about 10 seconds, 70 BPM. Starts immediately with a lonely kazoo and a muted trombone playing a drooping melody, an out-of-tune music box slows down like a dying toy, dripping water, one last sad sleigh bell. Pathetic and funny. Instrumental, no intro, hard ending
```
**Exclude**
```text
vocals, singing, drums, long intro, fade out
```

## 13. `pylon` – Das Pylon-Lied (Eurodance-Trash, mit Gesang)

Insider für alle, die beim Jam mitmachen: Ohne Pylon kein Preis. Klingt zweideutig, meint aber die ganze Zeit einen Verkehrskegel. `record`, `commit` und `push` sind die Befehle des Programms. Läuft im Abspann und immer dann, wenn man den Verkehrskegel als Hut trägt. Instrumental **aus**.

**Title**
```text
Look at My Pylon
```
**Style**
```text
Trashy 2000s hands-up eurodance party track, 142 BPM, gloriously cheap and silly. Plastic synth brass hook everybody can shout along to, bouncy offbeat bass, claps, four-on-the-floor kick, reversing truck beeps, airhorn, sleigh bells. Deadpan serious male speaking voice with a thick German accent in the verses, unimpressed female voice in verse two, big drunk party crowd in the chorus, robot voice in the bridge. Tongue-in-cheek, innocent, very catchy. Constant tempo, hard ending, no fade-out
```
**Exclude**
```text
explicit lyrics, rap, trap, ballad, heavy metal, fade out
```
**Lyrics**
```text
[Intro: traffic noise, reversing truck beeps, cheap synth brass]
[Spoken word: very serious male voice]
Excuse me.
Do you like... my pylon?

[Verse 1: deadpan male voice, bouncy bass]
It is orange. It is tall.
It is standing in the hall.
It has stripes, and how they shine!
You can look, but it is mine.

[Pre-Chorus: rising synth, crowd claps]
Don't be nervous, don't be shy,
everybody slows right by!

[Chorus: party crowd, synth brass hook]
Look at my pylon! (Oh!)
Do you like my pylon? (Oh, oh!)
Look at my pylon! (Oh!)
It's regulation size!
Look at my pylon! (Oh!)
Do you like my pylon? (Oh, oh!)
No pylon, no party!
No pylon, no prize!

[Verse 2: unimpressed female voice]
Now he wears it on his head.
"It's for safety," so he said.
Stands out there in snow and sleet.
He is blocking the whole street.

[Bridge: robot voice, drums drop out]
First I record it.
Then I commit.
And then...
I push it.
[Crowd]
Push it! Push it! Push it! Push it!

[Chorus: party crowd, synth brass hook, airhorn]
Look at my pylon! (Oh!)
Do you like my pylon? (Oh, oh!)
Look at my pylon! (Oh!)
It's regulation size!
Look at my pylon! (Oh!)
Do you like my pylon? (Oh, oh!)
No pylon, no party!
No pylon, no prize!

[Music stops suddenly]
[Spoken word: very serious male voice]
It is a traffic cone.
```
