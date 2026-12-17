# Pod Coach

Reaction drills and fitness tests for light pods, in the browser.

Open https://mieqel.github.io/pod-coach/ in **Chrome on Android** and connect your pods from the **Pods** tab. Chrome on Android is needed because the app uses Web Bluetooth.

- Install it: open **Settings**, then **Install Pod Coach on this phone**, or use Chrome's menu, then **Add to Home screen**.
- Each phone keeps its own pods, clients and results. Nothing is sent online.
- Updates arrive automatically the next time the app is opened.

## The code

The code lives in [`source/`](source/), split into small files by what they do
(Bluetooth, the training engine, each screen...). `index.html` is built from
those files with `node source/build.js`; see [`source/README.md`](source/README.md).
