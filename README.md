# Holo Harbor

A first-person card shop simulator set on a gravity ring orbiting a ringed planet. Order stock, fill shelves, set prices, run the checkout, rip booster packs and collect Far Survey, an original creature card game that only exists here.

![Inside the shop](docs/screenshots/shop.jpg)

**Play it: https://willskiyt.github.io/holo-harbor/**

You need a mouse and keyboard, and a browser with WebGL 2. The first load is about 13 MB. If it runs slowly, lower the graphics quality under Esc, Settings.

## Building

```
npm install
npm run build
```

That writes `index.html`. The people and surface textures load from `assets/`, so serve the folder over HTTP instead of opening the file directly.

## Tests

```
npm test
node test/e2e/play.cjs OUTDIR
```

The second command plays the built game in a real browser and needs Playwright.

`CONTRACT.md` describes how the parts fit together. The shop, names, creatures, cards, sound and writing are original to this project. The people come from the Microsoft Rocketbox library (MIT) and the surface textures are CC0; see `assets/LICENSES.md`.
