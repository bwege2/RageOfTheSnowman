# Who made which asset

The plan was: Claude Fable 5.2 makes every asset, Claude Opus 5.5 does code, fighting system, balancing and texts.
On 20 December 2026 at 07:20 the Fable limit for the week was used up. Since then Opus 5.5 makes the missing assets.
This file lists **everything that does not come from Fable**, so that it can be redone later if wanted.

## Not from Fable (made by Opus 5.5)

| Asset | Files | State |
|---|---|---|
| Seven stages (yard, market, shop, training, factory, summit, basement) | `src/assets/stages/<id>.ts`, `src/assets/stages/kit.ts` (the toolbox `common-b.ts` is from Fable, with small additions) | done |
| Sounds: whooshes, snow, movement, system, parts, comedy, bosses, crowd, menu | `tools/audio/sfx/blocks/*.js` except `hits.js`, `tools/audio/sfx/lib/{kit2,voice,throat}.js`, `tools/audio/sfx/check.js`, `public/audio/sfx/` | done |
| Voices and announcer | `tools/audio/sfx/blocks/{voices,announcer}.js`, `public/audio/{voice,ann}/` | done |
| Music, 12 tracks: **generated with Suno**, prompts by Opus 5.5, chosen by the human | `docs/SUNO_PROMPTS.md`, `tools/audio/music.mjs`, `public/audio/music/` | waiting for the files |
| Six boss models with their twelve weapons | `src/assets/bosses/` | done |
| Animation clips of the bosses (plain swings are borrowed from Fable's weapon clips) | `src/assets/anim/bosses.clips.ts` | done |
| Ten finishing films (Rage level 3) | `src/render/cine/scripts/*.ts` (`default.ts` is from Opus since the beginning) | open |
| Cover picture and screenshots | `release/` | open |
| Layout of all screens, combo school, loading snowball | `src/ui/base.css`, `index.html` | done |
| Small corrections in Fable's files | `src/ui/skin/skin.css` (shop tabs, arrow and row of the presents), `src/assets/snow/face.ts` (bushy eyebrows), `src/assets/costumes.ts` and `src/assets/snowman.ts` (opened up for the boss bodies) | done |

## From Fable 5.2

Snowman body, faces, scarf (`src/assets/snowman.ts`, `src/assets/snow/`), costumes of the ten opponents, hats, all weapons,
heads, lower bodies and backpacks (`src/assets/parts/`), projectiles, all animation clips of the normal fighters
(`src/assets/anim/`), visual effects and comic words (`src/assets/vfx/`), logo, icons and interface skin (`src/ui/skin/`),
the stage toolbox (`src/assets/stages/common-b.ts`), the sound toolbox (`tools/audio/sfx/lib/`, render, encode, analyse) and
the 25 impact sounds (`tools/audio/sfx/blocks/hits.js`).
