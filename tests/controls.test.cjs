'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const vm = require('node:vm');

const read = name => readFileSync(resolve(__dirname, '..', name), 'utf8');
const html = read('index.html');
const controls = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const viewer = vm.runInNewContext(read('woodland.js') + '\nWoodland', {}, {timeout: 1000});

// Exercise the page's actual controls without drawing on a canvas or waiting on real timers.
function openViewer(search = '', reduced = false, extras = {}) {
  const events = {};
  const elements = {};
  for (const [,id] of html.matchAll(/\bid="([^"]+)"/g)) {
    elements[id] = {setAttribute(key, value) { this[key] = value; }};
  }
  elements.scene.add = () => {};
  elements.hide.focus = () => { elements.hide.focused = true; };
  const frame = {};
  const timers = new Map();
  const document = {
    hidden: false,
    body: {classList: {toggle() {}}},
    getElementById: id => elements[id],
    querySelector: () => frame,
    addEventListener(name, fn) { events[name] = fn; }
  };
  vm.runInNewContext(controls, {
    ...extras, document, URLSearchParams, location: {search}, Option: class {},
    matchMedia: () => ({matches: reduced, addEventListener() {}}),
    setTimeout(fn, ms) { timers.set(fn, ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    Woodland: {...viewer, showScene(layer, scene, paused) {
      layer.scene = scene.id;
      layer.paused = paused;
      return () => {};
    }}
  }, {timeout: 1000});
  return {
    elements, frame, timers,
    key(key) { events.keydown({key, target: document.body, preventDefault() {}}); },
    hidePage(hidden) { document.hidden = hidden; events.visibilitychange(); },
    advance() {
      assert.deepEqual([...timers.values()], [8000]);
      const [fn] = timers.keys();
      timers.delete(fn);
      fn();
    }
  };
}

test('A still scene link overrides the tour and Space resumes playback', () => {
  const {frame, timers, key} = openViewer('?scene=snow&still=1&tour=1');
  assert.equal(frame.scene, 'snow');
  assert.equal(frame.paused, true);
  assert.equal(timers.size, 0);
  key(' ');
  assert.equal(frame.paused, false);
});

test('Escape restores hidden controls and arrow keys wrap in both directions', () => {
  const {elements, key, frame} = openViewer('?clean=1');
  assert.equal(elements.ui.hidden, true);
  key('Escape');
  assert.equal(elements.ui.hidden, false);
  assert.equal(elements.hide.focused, true);
  key('ArrowLeft');
  assert.equal(frame.scene, viewer.scenes.at(-1).id);
  key('ArrowRight');
  assert.equal(frame.scene, viewer.scenes[0].id);
});

test('The tour suspends in a hidden tab and ends on manual navigation', () => {
  const {elements, timers, hidePage, advance, frame} = openViewer('?tour=1');
  hidePage(true);
  assert.equal(timers.size, 0);
  hidePage(false);
  advance();
  assert.equal(frame.scene, viewer.scenes[1].id);
  assert.equal(timers.size, 1);
  elements.prev.onclick();
  assert.equal(frame.scene, viewer.scenes[0].id);
  assert.equal(timers.size, 0);
  assert.equal(elements.tour['aria-pressed'], 'false');
});

test('Reduced motion keeps scenes still even after a keyboard shortcut', () => {
  const {elements, key, frame} = openViewer('?scene=rain', true);
  assert.equal(elements.motion.disabled, true);
  key(' ');
  key('ArrowRight');
  assert.equal(frame.paused, true);
});

test('Copy scene link only shares the public ID of the selected scene', async () => {
  let url;
  const navigator = {clipboard: {writeText(value) { url = value; }}};
  const {elements, key} = openViewer('?scene=storm&extra=omit-this', false, {navigator});
  assert.equal(url, undefined);
  key('ArrowRight');
  await elements.copy.onclick();
  assert.equal(url, 'https://mesoohonie.github.io/woodland/?scene=snow');
  assert.match(elements.feedback.textContent, /Snowfall/);
});

test('A browser without clipboard access offers a manual link', async () => {
  let offered;
  const window = {prompt(_, value) { offered = value; }};
  const {elements} = openViewer('?scene=unknown', false, {window});
  await elements.copy.onclick();
  assert.equal(offered, 'https://mesoohonie.github.io/woodland/?scene=golden');
});
