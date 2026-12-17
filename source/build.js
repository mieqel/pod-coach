// Builds the app: puts page.html, the css/ files and the js/ files together
// into one index.html (one file so it works offline, can be downloaded, and
// installs as an app).
//
//   node source/build.js
//
// No packages needed, just Node.

const fs = require('fs');
const path = require('path');

const here = __dirname;
const read = (file) => fs.readFileSync(path.join(here, file), 'utf8');
const filesIn = (dir) =>
  fs
    .readdirSync(path.join(here, dir))
    .filter((name) => !name.startsWith('.'))
    .sort()
    .map((name) => read(path.join(dir, name)).trimEnd())
    .join('\n\n');

let page = read('page.html');
page = page.replace('/* @styles: build.js puts the css/ files here */', () => filesIn('css'));
page = page.replace('/* @scripts: build.js puts the js/ files here */', () => filesIn('js'));

// Quick check that the code still parses before writing anything.
const code = page.match(/<script>([\s\S]*?)<\/script>/)[1];
new Function(code);

const out = path.join(here, '..', 'index.html');
fs.writeFileSync(out, page);
console.log(`Built index.html (${Math.round(page.length / 1024)} KB)`);
