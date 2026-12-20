# itch.io page

Everything that has to be typed into the project page. Nothing here is uploaded automatically.

## Checklist

1. `tools/pack.sh` builds `release/rage-of-the-snowman.zip` (type check, build, checks for size, paths, addresses).
2. itch.io → *Upload new project*
   - Title **Rage of the Snowman**, kind of project **HTML**
   - Upload the ZIP, tick **This file will be played in the browser**
   - Embed options: **Click to launch in fullscreen** is the best choice for a fighting game (keys never scroll the page).
     If it should run inside the page: 1280 × 720, *Fullscreen button* on, *Mobile friendly* off.
   - *SharedArrayBuffer support* stays off, the game does not need it.
   - Pricing: free, donations as you like
   - Cover image 630 × 500 and five screenshots: `docs/page/` (also copied to `release/`)
   - Genre **Fighting**, tags below
   - AI disclosure (asked on the form): **yes**, for graphics, sound, text and code. Text below.
   - Visibility **Public** (drafts cannot be entered)
3. Play the uploaded version once, in the window and in fullscreen, with keyboard and gamepad, and one online duel with
   two browsers.
4. Jam page → *Submit your project*. Deadline: **24 December 2026, 15:00 UTC = 16:00 in Germany**. Submit a day earlier,
   updates of the files stay possible as long as the jam allows them.
5. Prize money needs the repository to be recorded with pylon. Look through what goes out **before** the first `pylon push`.

## Short description

> You are an angry snowman. Bolt on a chainsaw. Fight your way to the sun.

Deutsch: *Du bist ein wütender Schneemann. Schraub dir eine Kettensäge an. Prügel dich hoch bis zur Sonne.*

## Page text (English)

**Your body is three snowballs, and that snow is your life. Everything else is bolted on.**

Baseball bat, icicle katana, frozen trout, an entire Christmas tree. Laser eyes, a nose that shoots baby carrots, an
office chair instead of legs. Put together the dumbest snowman you can think of and punch your way up the arena. When you
melt, you take your coal to **Knecht Ruprecht's Tools for Destruction**, buy something worse and go again.

**What is in the box**

- A real fighting game underneath the nonsense: frame data, hit-stop, counter hits and punishes, perfect parries, drive
  style Frost gauge, juggles, wall splats, three levels of Rage
- 10 weapons for two arms, 5 heads, 6 lower bodies, 6 backpacks: every combination has its own moves
- Snow is life: every hit knocks snow off you. It lies on the floor, and whoever dashes through it first gets it
- Roguelite arena: 10 opponents with bad habits, 6 bosses, 29 presents, and the sun
- A tutorial with an unpaid intern, and a **combo school** that finds combos for exactly the parts you are wearing
- Two players on one keyboard, gamepads, and **online duels** with rollback netcode: no server, no account, send a friend
  four letters

**Controls** (everything can be changed in the options)

| | Keyboard | Gamepad |
|---|---|---|
| Move, jump, crouch, block (hold back) | WASD | Stick |
| Left arm, quick | J | X |
| Right arm, heavy | K | Y |
| Lower body | L | A |
| Special (with a direction: another one) | I | B |
| Throw | U | LB |
| Snow Impact | O | RB |
| Parry (hold) | Shift | LT |
| Rage | P | RT |
| Dash | Space, or tap twice | L3 |
| Taunt | T | Back |
| Pause | Esc | Start |

Second player on the same keyboard: arrow keys and number pad.

Needs a computer with a keyboard or a gamepad and a browser with WebGL 2. English and German.

**Online duels** connect both browsers directly. The public PeerJS server only introduces them to each other. Your
opponent could find out your IP address, as in every direct connection. There is no chat, only a list of insults.

**Content:** cartoon violence against snowmen. Snow, coal and carrots fly, never blood. Yellow snow occurs.

## Seitentext (Deutsch)

**Dein Körper besteht aus drei Schneekugeln, und dieser Schnee ist dein Leben. Alles andere ist angeschraubt.**

Baseballschläger, Eiszapfen-Katana, Tiefkühl-Forelle, ein kompletter Weihnachtsbaum. Laseraugen, eine Nase, die
Babykarotten verschießt, ein Bürostuhl statt Beinen. Bau dir den dümmsten Schneemann, der dir einfällt, und prügel dich
in der Arena nach oben. Wenn du schmilzt, trägst du deine Kohle zu **Knecht Ruprechts Tools for Destruction**, kaufst
etwas noch Schlimmeres und versuchst es noch mal.

- Unter dem Blödsinn steckt ein echtes Prügelspiel: Frame-Daten, Trefferstopp, Konter, perfekte Paraden, Frostbalken,
  Jonglieren, Wandtreffer, drei Stufen Wut
- 10 Waffen für zwei Arme, 5 Köpfe, 6 Unterteile, 6 Rucksäcke, jede Kombination mit eigenen Angriffen
- Schnee ist Leben: Jeder Treffer schlägt Schnee von dir ab. Er bleibt liegen, und wer zuerst hindurchrutscht, hat ihn
- Roguelite-Arena: 10 Gegner mit schlechten Angewohnheiten, 6 Bosse, 29 Geschenke und die Sonne
- Ein Tutorial mit einem unbezahlten Praktikanten und eine **Combo-Schule**, die Combos für genau deine Teile findet
- Zu zweit an einer Tastatur, mit Gamepads oder **online**: ohne Server, ohne Konto, schick einfach vier Buchstaben

## Tags

`fighting` `3d` `funny` `roguelite` `local-multiplayer` `multiplayer` `christmas` `winter` `snow` `beat-em-up`

## AI disclosure

> The game was made for the WinterGenJam. Idea and direction come from a human. Claude Opus 5.5 wrote the code, the
> fighting system and the jokes and made stages, bosses, voices and most sounds. Claude Fable 5.2 made the fighters,
> weapons, animations, effects, interface and impact sounds. The music was generated with Suno (prompts by Claude, chosen
> by the human). Everything else was made as code: no image or sound generator
> was used and nothing was downloaded. (Details: `docs/ASSET_AUTHORS.md`)

## Facts to check before submitting

- The number of opponents, bosses, presents and parts in the text above must match the game (`tools/pack.sh` does not check it).
- The license of the game and the license texts of all foreign parts lie in the ZIP (`tools/pack.sh` checks it).
- `release/` contains the ZIP, the cover and the screenshots. Take them again if the look has changed: `docs/page/README.md`.
- Credits screen: shows "A human (real one)". Replace it with a name if you want one (`src/ui/screens/credits.ts`).
