# The Portfolio Depot

Anastasija's one-page portfolio: a pile of 3D shipping containers and a robot claw that fetches them.

## Tech
- Plain **HTML + CSS + vanilla JavaScript**. No framework, no build step.
- 3D containers are real CSS cuboids (`transform-style: preserve-3d`), sized with registered `@property` lengths (`--w`, `--h`, `--d`) so they grow without `scale()` and text stays sharp.
- The pick sequence is a small promise-based state machine in `js/main.js` (queued clicks, Escape returns PORTFOLIO, auto-pick on load).
- Fonts: Bebas Neue + Montserrat from Google Fonts; **Pillish** is loaded from `fonts/` (add `Pillish.woff2` / `.otf` / `.ttf` there).

## Structure
```
index.html
css/style.css
js/main.js            container data (labels, colours, placeholder content) is at the top
assets/textures/1-7   container surface textures
fonts/                put Pillish here
```

## Run locally
Open `index.html` in a browser, or run `npx serve .` in this folder.

## Deploy
Push to GitHub and turn on **GitHub Pages** (Settings → Pages → Deploy from branch → `main` / root), or drag the folder into Netlify / Vercel.

## Editing content
Each container's inside text is in the `CONTAINERS` array at the top of `js/main.js` (`kicker`, `title`, `body`).
