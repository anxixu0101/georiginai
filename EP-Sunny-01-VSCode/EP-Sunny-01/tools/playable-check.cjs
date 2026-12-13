'use strict';
// Run with Node.js 18+. Checks the four demos without a browser or a server.
// It records Canvas commands. Run the browser checks separately for visuals and input.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..', 'dist');
const scripts = {alto: 'stroll.js', acid: 'acid.js', camera: 'camera.js', block: 'block.js'};

// Read only the dimensions needed to catch missing assets and invalid sprite crops.
function image(name) {
  const data = fs.readFileSync(path.join(root, name));
  const tag = data.toString('ascii', 12, 16);
  let width, height;
  if (data.toString('ascii', 1, 4) === 'PNG' && tag === 'IHDR') {
    width = data.readUInt32BE(16);
    height = data.readUInt32BE(20);
  } else if (data.toString('ascii', 8, 12) === 'WEBP' && tag === 'VP8L') {
    const size = data.readUInt32LE(21);
    width = 1 + (size & 16383);
    height = 1 + ((size >>> 14) & 16383);
  } else {
    assert.fail('Expected PNG or lossless WebP in ' + name);
  }
  assert(width && height, 'Empty image ' + name);
  return {name, width, height};
}

function recorder() {
  const calls = [];
  let depth = 0;
  return {
    drawImage(src, ...args) {
      assert(src?.width && src?.height, 'Missing or empty image');
      assert([2, 4, 8].includes(args.length) && args.every(Number.isFinite), 'Invalid drawImage arguments');
      if (args.length === 8) {
        const [x, y, w, h] = args;
        assert(x >= 0 && y >= 0 && w > 0 && h > 0 &&
          x + w <= src.width && y + h <= src.height, 'Crop outside ' + src.name);
      }
      calls.push([src.name, ...args]);
    },
    fillText(text, x, y) { calls.push([text, x, y]); },
    measureText(text) { return {width: text.length * 8}; },
    save() { depth++; },
    restore() { assert(depth > 0, 'Unmatched restore'); depth--; },
    fillRect() {}, beginPath() {}, rect() {}, clip() {}, translate() {}, rotate() {},
    capture(game) {
      calls.length = 0;
      game.draw(this);
      assert(calls.length > 0, 'Empty frame');
      assert.equal(depth, 0, 'Unmatched save');
      return JSON.stringify(calls);
    }
  };
}

const games = {};
const context = vm.createContext({
  window: {EPGames: games},
  document: {createElement(type) {
    assert.equal(type, 'canvas');
    return {name: 'offscreen', getContext: () => recorder()};
  }}
});

for (const [id, filename] of Object.entries(scripts)) {
  vm.runInContext(fs.readFileSync(path.join(root, filename), 'utf8'), context, {filename});
  const make = games[id];
  assert.equal(typeof make, 'function', filename + ' did not register ' + id);
  const art = {};
  for (const [key, url] of Object.entries(make.files)) art[key] = image(url);
  const game = make(art);
  const screen = recorder();
  const frame = () => screen.capture(game);
  function advance(count, auto, direction = 0) {
    for (let i = 0; i < count; i++) {
      game.update(1 / 60, auto, direction);
      if (i % 10 === 0) frame();
    }
    return frame();
  }
  const start = frame();
  assert(advance(52, true) !== start, id + ' has no automatic animation');
  game.move(-1);
  const left = advance(15, false, -1);
  game.move(1);
  const right = advance(15, false, 1);
  assert(left !== right, id + ' did not respond to a direction change');
  game.top();
  assert(frame() !== right, id + ' did not respond to TOP');
  if (id === 'block') game.drop();
  const beforeResume = frame();
  assert(advance(240, true) !== beforeResume, id + ' did not resume');
  advance(1200, true);
  console.log('PASS', id, '—', Object.keys(art).length, 'assets, direction, TOP, autoplay');
}
