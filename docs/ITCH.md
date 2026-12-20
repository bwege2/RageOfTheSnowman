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

## Short description (tagline)

> You are three angry snowballs with a chainsaw. Punch your way up to the sun.

Deutsch: *Du bist drei wütende Schneebälle mit einer Kettensäge. Prügel dich hoch bis zur Sonne.*

## Page text

`docs/page/description.html`: in the editor of itch.io press the HTML button (`<>`) and paste the whole file. The editor does
not understand Markdown.

## Tags

`fighting` `3d` `funny` `roguelite` `local-multiplayer` `multiplayer` `christmas` `winter` `snow` `beat-em-up`

## AI disclosure

> The game was made for the WinterGenJam. Idea and direction come from a human. Claude Opus 5.5 wrote the code, the
> fighting system and the jokes and made stages, bosses and most sounds. Claude Fable 5.2 made the fighters,
> weapons, animations, effects, interface and impact sounds. The music was generated with Suno (prompts by Claude, chosen
> by the human). Everything else was made as code: no image or sound generator
> was used and nothing was downloaded. (Details: `docs/ASSET_AUTHORS.md`)

## Facts to check before submitting

- The number of opponents, bosses, presents and parts in `docs/page/description.html` must match the game (`tools/pack.sh` does not check it).
- The license of the game and the license texts of all foreign parts lie in the ZIP (`tools/pack.sh` checks it).
- `release/` contains the ZIP, the cover and the screenshots. Take them again if the look has changed: `docs/page/README.md`.
- Credits screen: names bwege2 (`src/ui/screens/credits.ts`).
