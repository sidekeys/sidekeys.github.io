import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { docToSetlists, parseSong } from '../js/parser.js';
import { songTimeline } from '../js/timeline.js';

const doc = JSON.parse(readFileSync(new URL('../sample/sample-doc.json', import.meta.url)));
const songs = docToSetlists(doc).flatMap((s) => s.songs);
const song = (title) => songs.find((s) => s.title === title);
const lines = (text) => text.split('\n').map((t) => ({ style: 'NORMAL_TEXT', text: t }));

test('When the Saints: repeats, groups and references unroll in playing order', () => {
  const t = songTimeline(song('When the Saints Go Marching In'));
  // Intro 4, Verse 16, Chorus = Verse x2 32, Break 4 x2, Verse 16, Chorus 32, Outro 4.
  assert.equal(t.length, 112);
  assert.deepEqual(t.slice(0, 5).map((x) => x.key), ['0.0.0', '0.0.1', '0.0.2', '0.0.3', '1.0.0']);
  assert.deepEqual(t[4].chords, ['C']);
  const chorus = t.slice(20, 52);
  assert.ok(chorus.every((x) => x.key === 'ref:2'));
  assert.deepEqual(chorus[0].ref, { bar: 1, bars: 16, pass: 1, passes: 2 });
  assert.deepEqual(chorus[31].ref, { bar: 16, bars: 16, pass: 2, passes: 2 });
  assert.deepEqual(chorus[9].chords, ['C7']);
  const brk = t.slice(52, 60).map((x) => x.key);
  assert.deepEqual(brk, ['3.0.0', '3.0.1', '3.0.2', '3.0.3', '3.0.0', '3.0.1', '3.0.2', '3.0.3']);
  // The bare "Chorus" repeats the last Chorus, itself Verse x2.
  const chorus2 = t.slice(76, 108);
  assert.ok(chorus2.every((x) => x.key === 'ref:5'));
  assert.deepEqual(chorus2[0].ref, { bar: 1, bars: 32, pass: 1, passes: 1 });
  assert.deepEqual(t[111].chords, ['x']);
});

test('Demo Blues: a group across lines repeats as a whole', () => {
  const t = songTimeline(song('Demo Blues'));
  assert.equal(t.length, 4 + 36 + 72 + 4);
  const verse = t.slice(4, 40).map((x) => x.key);
  assert.deepEqual(verse.slice(0, 12), verse.slice(12, 24));
  assert.equal(verse[4], '2.1.0');
  assert.equal(verse[8], '2.2.0');
});

test('Amazing Grace: references to a named progression', () => {
  const t = songTimeline(song('Amazing Grace'));
  assert.equal(t.length, 4 + 16 + 16 + 32 + 4);
  assert.deepEqual(t[4].ref, { bar: 1, bars: 16, pass: 1, passes: 1 });
  assert.deepEqual(t[36].ref, { bar: 1, bars: 16, pass: 1, passes: 2 });
  assert.deepEqual(t[52].ref, { bar: 1, bars: 16, pass: 2, passes: 2 });
});

test('a row repeat inside a section', () => {
  const s = parseSong('Test', lines('A: C | F x2\n   G | G'));
  assert.deepEqual(songTimeline(s).map((x) => x.key), ['0.0.0', '0.0.1', '0.0.0', '0.0.1', '0.1.0', '0.1.1']);
});
