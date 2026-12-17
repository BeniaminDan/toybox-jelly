<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="">

# Jelly

Little jelly creatures that drop, squash, wobble and pile up. Grab one and fling it at the others.

[![Play it now](https://img.shields.io/badge/Play_it_now-jelly.beniamindan.com-ff6f91?style=for-the-badge&labelColor=1b1030)](https://jelly.beniamindan.com)
[![More toys](https://img.shields.io/badge/More_toys-Playground-f4efe6?style=for-the-badge&labelColor=1b1030)](https://beniamindan.com/playground)

<a href="https://jelly.beniamindan.com"><img src=".github/demo.webp" width="800" alt="A pile of round, glossy jelly creatures with little faces, squashing and wobbling as a new one lands on top"></a>

</div>

## How to play

- **Tap** to drop in a jelly. They come in four shapes and a few sizes, and pile up on the shelf. A bigger screen holds more of them.
- **Grab** one to pick it up, and **let go while moving** to throw it. Hit one hard enough and it gets dizzy.
- **Poke** one for a giggle. Hold **two fingers** on the same jelly to stretch it (with a mouse, hold **Shift** and drag). Pull too far and it slips out.
- **Jump** makes everyone hop. Leave them alone for a while and they nod off.
- Pick how they feel: **bouncy**, **wobbly** or **firm**. **Look** picks the place (a night shelf, a kitchen, a glass jar you can lift them in and out of, or squared paper) and whether the jellies are glossy, flat or drawn in coloured pencil. **Clear** sends them all away.
- Work through the things to try at the bottom, one by one.

## How it works

Each jelly is a ring of points. Every step the ring is pulled back towards its own shape, keeps the same area inside, and its edges keep their length, so it squashes and springs back, and if a hard squeeze folds it over it pulls itself smooth again. Jellies push each other out wherever their outlines cross and rub with a little friction, which is what lets them stack. The physics runs at a steady 240 steps a second whatever the screen does, and the faces just read what the body is doing: squashed, stretched, flying or still.

## Run it on your computer

You need [Node.js](https://nodejs.org). There's no build step. `npm install` only copies the shared toolbar into `public/`.

```sh
npm install
npm start   # serves public/ at http://localhost:3000
npm test
```

## License

[MIT](LICENSE). Feel free to fork it.
