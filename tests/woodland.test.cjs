'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const vm = require('node:vm');

const file = (name, format) => readFileSync(resolve(__dirname, '..', name), format);
const html = file('index.html', 'utf8');
const bundle = file('woodland.js', 'utf8');
const presets = JSON.parse(file('presets.json', 'utf8'));
const woodland = vm.runInNewContext(bundle + '\nWoodland', {}, {timeout:1000});

test('The viewer and the reusable export have the same 15 distinct scenes', () => {
  assert.equal(presets.length, 15);
  assert.deepEqual(JSON.parse(JSON.stringify(woodland.scenes)), presets);
  assert.equal(new Set(presets.map(p => p.id)).size, presets.length);
  for (const p of presets) {
    assert.ok(woodland.weatherNames[p.weather], p.id);
    assert.ok(woodland.phaseNames[p.phase], p.id);
    assert.ok(p.intensity >= 0 && p.intensity <= 1, p.id);
    assert.ok(p.direction >= 0 && p.direction < 360 && p.wind >= 0, p.id);
  }
});

test('Each landscape and the branch overlay have complete WebP containers', () => {
  const plates = new Set(presets.map(p => woodland.landscape(p)));
  plates.add('branches');
  assert.equal(plates.size, 7);
  for (const name of plates) {
    const image = file('images/' + name + '.webp');
    assert.equal(image.toString('ascii', 0, 4), 'RIFF', name);
    assert.equal(image.toString('ascii', 8, 12), 'WEBP', name);
    assert.equal(image.readUInt32LE(4) + 8, image.length, name);
  }
});

test('The offline entry point has working local references and valid inline JavaScript', () => {
  const links = [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map(m => m[1]);
  assert.ok(links.includes('woodland.js') && links.includes('surface.css'));
  assert.equal(links.filter(link => link === 'https://github.com/MeSooHonie').length, 1);
  for (const path of links) {
    if (path === 'https://github.com/MeSooHonie') continue; // Optional creator link
    assert.match(path, /^[a-zA-Z0-9_\-./]+$/);
    assert.ok(!path.startsWith('/') && !path.includes('..'));
    assert.ok(file(path).length > 0, path);
  }
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(inline.length, 1);
  new vm.Script(inline[0][1]);
});

test('Ontario morning, midday, sunset and night resolve across the UTC date boundary', () => {
  for (const [date, expected] of [
    ['2026-06-21T09:15Z', 'dawn'], ['2026-06-21T17:00Z', 'day'],
    ['2026-06-22T00:45Z', 'dusk'], ['2026-06-22T05:00Z', 'night']
  ]) {
    const light = woodland.daylight(new Date(date), 45, -75);
    assert.equal(light.phase, expected, date);
    assert.equal(light.season, 'summer');
  }
  assert.equal(woodland.daylight(new Date('2026-12-21T17:00Z'),45,-75).season, 'winter');
});

test('An unavailable location falls back to the local clock', () => {
  const noon = new Date(2026, 5, 1, 12, 0);
  assert.equal(woodland.grid(91, 1), null);
  assert.deepEqual(woodland.daylight(noon, NaN, NaN), woodland.clockLight(noon));
  assert.equal(woodland.clockLight(noon).phase, 'day');
});
