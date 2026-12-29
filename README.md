# Holo Harbor

A first-person card shop simulator set on a gravity ring orbiting a ringed planet. Order stock, fill shelves, set prices, run the checkout, rip booster packs and collect Far Survey, an original creature card game that only exists here.

![Inside the shop](docs/screenshots/shop.jpg)

**Play it: https://willskiyt.github.io/holo-harbor/**

You need a mouse and keyboard, and a browser with WebGL 2. The first load is about 13 MB. If it runs slowly, lower the graphics quality under Esc, Settings.

## Controls

| | |
|---|---|
| Move, sprint, jump, crouch | WASD or arrows, Shift, Space, Ctrl or C |
| Pick up, place, stock, use | Left click, hold to keep stocking |
| Take from a shelf, open a box, take change back | Right click, hold for up to 8 packs |
| Open or close a box, put it down, throw it | R, Q, F |
| Rip a pack | E |
| Furniture: move, turn, box up and sell | Q, R, C and C again |
| Phone | Tab |
| Card album | R; A and D turn a page, Q and E ten |
| Checkout: next step, complete the sale | Space |
| Menu, full screen | Esc, Alt+Enter |

Crouch with C, or play in full screen: in a normal window the browser itself uses Ctrl+W to close the tab. The game asks first.

![The phone](docs/screenshots/phone.jpg)

## Building B

From rank 3 you can rent the unit to the right of the shop for $1,000: a stock room 4 metres wide and 12 long, with its own street door and a second door at the back of the wall behind your counter.

![Building B, right of the shop](docs/screenshots/building-b.jpg)

## Playing with friends

Up to four people can run one shop. Press Esc, choose Play with friends, make an invite link and send it. Everyone shares the money and the stock, and everyone rips packs into their own album. The host decides per friend who may spend money, change prices or move furniture.

![Two friends at work in the shop](docs/screenshots/coop.jpg)

The shop runs in the host's browser, so it is open while the host plays. Browsers are introduced by the free public PeerJS service, which can see players' internet addresses, as can the others in the shop. Some strict networks block this kind of connection.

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
node test/e2e/coop.cjs OUTDIR
```

The second command plays the built game in a real browser, and the third puts two browsers in one shop. Both need Playwright.

`CONTRACT.md` describes how the parts fit together. The shop, names, creatures, cards, sound and writing are original to this project. The people come from the Microsoft Rocketbox library (MIT) and the surface textures are CC0; see `assets/LICENSES.md`.
