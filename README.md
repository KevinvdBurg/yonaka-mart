<p align="center"><a href="docs/yonaka-mart-trailer.mp4"><img src="docs/images/festival.jpg" alt="The Yonaka Mart storefront on festival night: a crooked wooden tower above the lit shop sign, paper lanterns across the street"></a></p>

<h1 align="center">Yonaka Mart 夜中マート</h1>

<p align="center">You run a small Japanese corner shop at night. At two o'clock the yokai come in.</p>

<p align="center">
<b><a href="https://github.com/KevinvdBurg/yonaka-mart/releases/latest/download/yonaka-mart.zip">Download the game</a></b> (173 MB, free)
 · <a href="docs/yonaka-mart-trailer.mp4">Watch the trailer</a> (1:52)
</p>

## Play

1. [Download the zip](https://github.com/KevinvdBurg/yonaka-mart/releases/latest/download/yonaka-mart.zip) and unzip all of it.
2. Double-click `Yonaka Mart.html`.

The game opens in your browser. Use Chrome or Edge on a computer; if another browser opens, drag the file onto a Chrome window. There is nothing to install, and it works without internet.

| | |
|---|---|
| Walk | `W` `A` `S` `D` |
| Look | mouse |
| Use, talk, serve | `E` or click |
| Journal | `Tab` |
| Pause and settings | `Esc` |

You can change the keys and the size of the text, and play with a controller. Your progress is saved in the browser you play in.

## The game

The last clerk left you a kettle, a lease and half a scroll. An office worker comes for an egg he has missed since last winter. A tanuki orders eleven of something and pays in leaves. The umbrella by the door has an eye and hopes you won't mention it.

You ladle oden, pour coffee, sweep snow off the step and find out who everybody is. There are fourteen nights, about an hour and a half in all. You can't lose, and nobody minds how long you take.

| | |
|---|---|
| ![Lifting an egg out of the oden pot](docs/images/oden.jpg) | ![The tanuki orders at the counter, the umbrella waits by the door](docs/images/tanuki.jpg) |
| ![The lantern ghost at the counter](docs/images/lantern.jpg) | ![The fox lady at the festival stall](docs/images/night-market.jpg) |

## Run it from the source

You need [Node](https://nodejs.org) 22.12 or newer.

```sh
git clone https://github.com/KevinvdBurg/yonaka-mart.git
cd yonaka-mart
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | plays the story many times without a browser and checks the rules and hints |
| `npm run build` | checks the types and builds the site into `dist/` |
| `npm run download` | makes the zip in `release/` |
| `npm run pack` | needed after changing a model, or using characters the fonts don't have yet |

| Folder | What is in it |
|---|---|
| `src/game` | the game |
| `src/game/story` | the fourteen nights, in a [small script language](src/game/story/README.md) (spoilers) |
| `src/engine` | loading and drawing the painted models |
| `public` | models and pictures, made by the scripts in `tools` |
| `tools` | Blender scenes, character drawings and the checks |

The browser checks in `tools/game` need `npx playwright install chromium` once. `node tools/game/play-all.mjs` plays every night with real keys. While `npm run dev` runs, `P` stops the game and saves a picture with your note in `captures/notes`.

It is built with TypeScript, [three.js](https://threejs.org) and Vite. The music and sounds are made in code while you play.

## Made with AI

I came up with the game, directed it and played it over and over. AI models, mostly Claude, wrote the code, the story and the music, and the scripts that draw the art.

## Licence

Use what you like, and credit me.

- Code: [MIT](LICENSE). Keep the copyright notice with it.
- Art, story and music: [CC BY 4.0](LICENSE-ART.md). Name Yonaka Mart and Kevin van der Burg, and link back here.
- Fonts and three.js: see the [credits](CREDITS.md).
