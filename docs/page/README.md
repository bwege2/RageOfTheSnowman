# Pictures for the itch.io page

| File | What it shows |
|---|---|
| `description.html` | the text of the page, to paste into the HTML view of the editor |
| `cover.png` | 630 x 500, posed scene: `/dev/poster.html?pose=cover` at 1260 x 1000, then halved |
| `screenshot-1.jpg` | front yard, baseball bat against Delivery Dennis |
| `screenshot-2.jpg` | Christmas market, a whole Christmas tree against the unemployed Easter Bunny |
| `screenshot-3.jpg` | finishing film of the rubber chicken |
| `screenshot-4.jpg` | climate summit: the sun has just painted himself green |
| `screenshot-5.jpg` | the shop |

Everything is the running game, nothing is painted over. Take them again (dev server on port 5199, computer players fight, the
fight is frozen at exact ticks, so the speed of the computer does not matter):

    node tools/shot.mjs --url '/?go=menu' --steps tools/pagepics.mjs --size 1920x1080 --out .work/x.png --timeout 120000

This writes many candidates `.work/p_*.png`. Pick the best ones by hand. With `--arg green` it only takes the one of the sun.
