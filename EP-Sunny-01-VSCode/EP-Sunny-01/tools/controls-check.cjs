'use strict';
// Run the actual event handlers on a virtual clock. playable-check.cjs tests the games.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class Element {
  nodes = new Map();
  events = new Map();
  attrs = new Map();
  dataset = {};
  style = {removeProperty() {}, setProperty() {}};
  classList = {
    toggle: (key, on) => this.attrs.set(key, on),
    contains: key => this.attrs.get(key)
  };
  querySelector(key) {
    if (!this.nodes.has(key)) this.nodes.set(key, new Element());
    return this.nodes.get(key);
  }
  querySelectorAll(key) { return this.nodes.get(key) || []; }
  addEventListener(type, fn) { this.events.set(type, fn); }
  emit(type, data) { this.events.get(type)({type, target: this, preventDefault() {}, ...data}); }
  setAttribute(key, value) { this.attrs.set(key, value); }
  getAttribute(key) { return this.attrs.get(key); }
  removeAttribute(key) { this.attrs.delete(key); }
  getContext() { return {save() {}, restore() {}, fillRect() {}, fillText() {}}; }
  getBoundingClientRect() { return {left: 0, width: 100}; }
  setPointerCapture() {}
  closest() { return null; }
  showModal() { this.open = true; }
  focus() {}
}

const window = new Element(), document = new Element(), reduced = new Element();
const hero = document.querySelector('.hero'), dialog = document.querySelector('#screening');
const timers = new Map(), errors = [], actions = [];
let now = 0, frame, failOnce = true, updates = 0;
const context = vm.createContext({
  window, document, location: {search: ''}, navigator: {}, URLSearchParams,
  matchMedia: () => reduced, IntersectionObserver: class { observe() {} },
  Image: class {
    async decode() {
      if (this.src === 'alto' && failOnce) {
        failOnce = false;
        throw new Error('Simulated decode failure');
      }
    }
  },
  console: {error: message => errors.push(message)},
  performance: {now: () => now},
  setTimeout(fn, ms) { timers.set(fn, now + ms); return fn; },
  clearTimeout: fn => timers.delete(fn),
  requestAnimationFrame(fn) { frame = fn; return 1; },
  cancelAnimationFrame() { frame = null; }
});
function advance(ms) {
  while (ms > 0) {
    const step = Math.min(ms, 20);
    now += step;
    ms -= step;
    for (const [fn, time] of timers) if (now >= time) { timers.delete(fn); fn(); }
    frame?.(now);
  }
}
const flush = () => new Promise(resolve => setImmediate(resolve));
const run = name => vm.runInContext(fs.readFileSync(path.join(__dirname, '../dist', name), 'utf8'), context, {filename: name});
const controlled = root => root.classList.contains('in-control');

async function check() {
  run('page.js');
  const {games, lineup} = window.EPshelf;
  document.nodes.set('.pick', games.map((_, game) => ({dataset: {game}})));
  for (const {id} of lineup) {
    window.EPGames[id] = () => ({
      draw() {}, update() { updates++; }, move() {},
      top() { actions.push('top'); }, drop() { actions.push('drop'); }
    });
    window.EPGames[id].files = {art: id};
  }
  run('previews.js');
  await flush();
  assert.deepEqual(errors, ['Could not start Alto']);
  const top = hero.querySelector('.device').querySelector('.top-key');
  top.emit('pointerdown', {button: 0, pointerId: 1});
  top.emit('pointerup', {pointerId: 1});
  await flush();
  assert.deepEqual(actions, ['top']);
  advance(3000);
  assert.equal(controlled(hero), false, 'Retry must not leave TOP pressed');

  for (const id of ['alto', 'acid', 'camera', 'block']) {
    assert.equal(hero.dataset.preview, id);
    advance(lineup.find(game => game.id === id).seconds * 1000 + 100);
    await flush();
  }
  document.emit('keydown', {code: 'Space', target: {closest: () => true}});
  assert.equal(controlled(hero), false, 'Typing in a form must not start a game');
  document.emit('keydown', {code: 'ArrowLeft'});
  document.emit('keydown', {code: 'Space'});
  document.emit('keyup', {code: 'ArrowLeft'});
  advance(15000);
  assert.equal(hero.dataset.preview, 'alto');
  document.emit('keyup', {code: 'Space'});
  advance(2999);
  assert.equal(controlled(hero), true);
  advance(1);
  assert.equal(controlled(hero), false);

  const mode = dialog.querySelector('.mode span');
  for (const button of document.querySelectorAll('.pick')) {
    button.onclick();
    await flush();
    reduced.matches = true;
    reduced.emit('change');
    assert.equal(mode.textContent, 'Ready to play');
    updates = 0;
    advance(100);
    assert.equal(updates, 0, 'Reduced motion disables autoplay');
    actions.length = 0;
    document.emit('keydown', {code: 'Space'});
    advance(100);
    assert(updates > 0, 'Reduced motion allows manual play');
    document.emit('keyup', {code: 'Space'});
    assert.deepEqual(actions, ['top']);
    actions.length = 0;
    document.emit('keydown', {code: 'Space'});
    advance(3300);
    assert.equal(controlled(dialog), true);
    document.emit('keyup', {code: 'Space'});
    if (dialog.dataset.preview === 'acid') assert(actions.length > 10);
    else assert.deepEqual(actions, [dialog.dataset.preview === 'block' ? 'drop' : 'top']);
    advance(3000);
    assert.equal(mode.textContent, 'Ready to play');
    reduced.matches = false;
    reduced.emit('change');
    assert.equal(mode.textContent, 'Auto demo');
    dialog.open = false;
    dialog.emit('close');
  }
  assert.equal(errors.length, 1);
  console.log('PASS controls — retry, rotation, hold, 3 s hand-back, reduced motion and keyboard focus');
}
check().catch(error => { console.error(error); process.exitCode = 1; });
