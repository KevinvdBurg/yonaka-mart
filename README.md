<p align="center"><a href="https://youtu.be/RkDD5G2WSj8"><img src="docs/images/festival.jpg" alt="The Yonaka Mart storefront on festival night: a crooked wooden tower above the lit shop sign, paper lanterns across the street"></a></p>

<h1 align="center">Yonaka Mart 夜中マート</h1>

<p align="center">A game about working the night shift in a small Japanese corner shop. Some of the customers are yokai.</p>

<p align="center">
<b><a href="https://github.com/KevinvdBurg/yonaka-mart/releases/latest/download/yonaka-mart.zip">Download the game</a></b> (173 MB, free)
 · <a href="https://youtu.be/RkDD5G2WSj8">Watch the trailer</a> (1:52)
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

You take over the night shift from a clerk who left. You make coffee, serve oden, sweep snow off the step and get to know the customers. One is an office worker who comes in for an egg. Another is a tanuki who tries to pay with leaves.

There are fourteen nights and it takes about an hour and a half. You can't lose and there are no timers.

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
