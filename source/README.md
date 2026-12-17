# Pod Coach source

The app is one `index.html` at the top of the repo. Don't edit that file by
hand: edit the files here, then rebuild it:

```
node source/build.js
```

| File | What it is |
| --- | --- |
| `page.html` | The page itself: the head, and the markup for every screen |
| `css/` | The styles, by screen |
| `js/` | The code, in the order it runs |

The js files:

| File | What it does |
| --- | --- |
| `01-drills-and-tests.js` | Colours, drill types, built-in drills and tests (data) |
| `02-saved-data.js` | Loading and saving, colorblind helpers, favourites, pop-ups |
| `03-navigation-and-help.js` | Moving between screens, help text |
| `04-bluetooth.js` | Talking to the BlazePods |
| `05-pods-panel.js` | The Pods page, the pod panel, "Find my pods" |
| `06-arena-and-sound.js` | Training screen, beeps, voice, screen awake |
| `07-training-engine.js` | Running a drill |
| `08-scoring-and-results.js` | Taps, stats, result screens |
| `09-drill-screens.js` | Drills list, drill page, settings |
| `10-drill-editor.js` | Creating and editing drills |
| `11-test-screens.js` | Tests list and test page |
| `12-pod-placement.js` | Which pod goes on which spot |
| `13-moving-pictures.js` | The animations of each game on drill and test pages and cards |
| `14-clients-and-startup.js` | Clients, preferences, install, start-up |

Why one file in the end: the app has to work offline in a gym, the
"Download" button saves it as a single file, and it installs on phones as an
app. Keeping the source split up just makes it easier to read and change.

The code is formatted with [Prettier](https://prettier.io)
(`npx prettier --write --print-width 100 --single-quote "source/**/*.{js,css}"`).
