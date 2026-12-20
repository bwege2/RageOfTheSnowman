# Asset guide

Everything that can be seen or heard is made in code: models from Three.js geometry, textures from canvas or shaders,
sounds rendered offline by scripts. No downloads, no external assets, no copyrighted melodies or samples. The only
exception is the music: the human generates it with Suno from `docs/SUNO_PROMPTS.md`, `tools/audio/music.mjs` builds it in.
Read `docs/DESIGN.md` first (tone, characters, art direction), then `src/assets/contracts.ts` (interfaces and
conventions: metres, +Y up, characters face +X, +Z is the camera side).

## Quality bar

This must look and sound like a finished indie game, not like a programmer's placeholder.

- **Silhouette first.** In the game a fighter is 300 to 400 px tall and moves fast. Every part must be recognisable as a
  black shape. Exaggerate proportions: big heads on tools, thick handles, chunky bevels.
- **Break up primitives.** No bare box, cylinder or sphere that looks like one: bevel edges, taper, bend, dent, add
  screws, stickers, straps, scratches, labels with jokes. Use `LatheGeometry`, `ExtrudeGeometry` with bevels,
  `TubeGeometry`, displaced spheres, merged geometry with vertex colours.
- **Materials tell the story**: roughness contrast, metal vs. plastic vs. wood, small emissive accents that bloom
  (the bloom threshold is 1.0, so emissive x intensity above 1 glows).
- **Jokes live in the details**: labels, price tags, warning stickers. Text in English, legible or not at all.
- **Cheap to draw**: merge static geometry (`mergeGeometries` from `three/examples/jsm/utils/BufferGeometryUtils.js`),
  share materials, use `InstancedMesh` for repeated things, keep textures at 512 px or less unless it is a hero surface.
- Work in rounds: build, take screenshots, look at them critically, fix. At least three rounds per asset, and check the
  result at game distance as well as close up. Compare with the art direction, not with your last version.

## Tools

The dev server already runs at `http://127.0.0.1:5199` (do not start another one).

```bash
node tools/shot.mjs --url '/dev/NAME.html?yaw=30&dist=3' --out .work/NAME.png --size 900x700
```
`tools/shot.mjs` is the **only** allowed way to open a browser (memory on this machine is tight, it queues for a slot).
One call with a good overview is better than ten single calls. Then look at the PNG with the Read tool. Page errors are
printed. Make your own preview page: `dev/NAME.html` plus `src/dev/NAME.ts`, based on `src/dev/viewer.ts` (same
renderer, tone mapping and lights as the game; URL parameters for camera and time). `src/dev/rig.ts` shows how a body is
posed. Type check with `npx tsc --noEmit` and only care about errors in your own files.

## Rules

- Only create and edit the files in your scope. Other agents work in the same folder at the same time. If you need a
  change elsewhere, say so in your final report.
- Do not commit, do not push, do not install packages unless your task says so. No network requests at runtime.
- Put temporary files into `.work/YOURNAME/` (ignored by git), not into `/tmp`.
- Models must be deterministic (use `rng(seed)` from `mat.ts`, not `Math.random`), allocate nothing per frame in
  `update`, and free geometries and materials in `dispose`.
- Plain TypeScript with erasable types only (no enums, no parameter properties). Imports of local files end in `.ts`.
- Comments in English, and only where they help.
- Final report: at most 20 lines. What exists (exported names), what is special, known weaknesses. No praise.
