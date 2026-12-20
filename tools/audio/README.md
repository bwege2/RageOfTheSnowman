# Sounds, voices, announcer

Voices and announcer are left out of the game since 20 Dec, because they sounded bad. `SPEECH=1 node encode.js` brings them back.

Everything here is synthesised offline by plain Node scripts: no samples, nothing from the internet. Needs Node 22.18+,
`ffmpeg`, `flite` and `espeak-ng`. Every sound has its own random seed (its name), so a rebuild gives the same masters.
Music is not made here, `music.mjs` imports finished tracks.

## Render

    tools/audio/build.sh                     # render, encode and check everything, about one minute
    tools/audio/build.sh parts ui            # only these blocks
    cd tools/audio/sfx
    node render.js voices "^tiny/"           # only matching names; WAV masters go to .work/sfx/wav
    node encode.js [--all]                   # new (or all) masters -> public/audio/{sfx,voice,ann} and sfx.json
    node check.js                            # names, files, size, true peak, DC, clicks, loop seams
    node analyze.js "ui_"                    # level and spectrum in numbers
    node sheet.js out.png 1.5 "^sfx/ui_" 8   # spectrograms: seconds, names, columns

Never render the same block twice at once and never run two encoders at once, they share a manifest.

## Where what is

- `src/audio/names.ts`: all names the game knows. A new sound needs its name there and an entry in a block.
- `sfx/blocks/*.js`: the sounds, `name: { n: takes, gain, pitch: random detune, loop, make(r, take) }`.
  `announcer.js`: `LINES` holds text, melody (Hz per vowel) and roughness. `voices.js`: 11 characters x 9 lines,
  the `..End` function of a character and `PROPS` give it its sound.
- `sfx/lib/dsp.js`: filters, effects, envelopes. `kit.js`, `kit2.js`: hits, metal, fire, engines, bells, levels.
- `sfx/lib/voice.js`: takes speech of flite / espeak-ng apart and gives it new pitch, timing and throat, plus a formant
  voice. `throat.js`: shouts, gibberish, burps, hiccups, chains, whispering.
- Loops are stored as [last 150 ms][loop][first 150 ms]; `loopStart` and `loopEnd` are in `public/audio/sfx.json`.

## Levels (RMS of the loudest 150 ms in dBFS, manifest gain included)

Hits -24 (light block) to -11 (super), mostly -17; the perfect parry sticks out with -8. System sounds -17 (K.O. -10),
parts and comedy -19, whooshes -21, movement -22, voices -18, announcer -14 (K.O. with its explosion -10), menu -24
(start -14). Loops peak at -13. True peak of every MP3 at most -1 dBFS, all files together below 5 MB (now 4.7).
