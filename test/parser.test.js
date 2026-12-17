import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { docToSetlists, parseRow, parseDrawbars } from '../js/parser.js';

const doc = JSON.parse(readFileSync(new URL('../sample/sample-doc.json', import.meta.url)));
const setlists = docToSetlists(doc);
const song = (title) => setlists.flatMap((s) => s.songs).find((s) => s.title === title);
const labels = (s) => s.items.filter((i) => i.type === 'section').map((i) => i.label);

test('tabs become setlists and Heading 1 becomes songs', () => {
  assert.deepEqual(setlists.map((s) => s.title), ['Sample setlist', 'Demo']);
  assert.deepEqual(setlists[0].songs.map((s) => s.title), ['When the Saints Go Marching In', 'Amazing Grace']);
});

test('When the Saints: sections, continuation rows, repeats, refs and clues', () => {
  const s = song('When the Saints Go Marching In');
  assert.deepEqual(s.meta, { key: 'C', tempo: '110' });
  assert.deepEqual(labels(s), ['Intro', 'Verse', 'Chorus', 'Break', 'Verse', 'Chorus', 'Outro']);
  const [intro, verse, chorus, brk, verse2] = s.items;
  assert.equal(intro.rows[0].clue, 'piano pickup');
  assert.equal(verse.rows.length, 4);
  assert.deepEqual(verse.rows[2].bars, [['C'], ['C7'], ['F'], ['Fm']]);
  assert.deepEqual(chorus.ref, { name: 'Verse', repeats: [2] });
  assert.equal(brk.rows[0].open, true);
  assert.equal(brk.rows[0].close, true);
  assert.deepEqual(brk.rows[0].repeats, [2]);
  assert.equal(brk.rows[0].clue, 'drums only');
  assert.deepEqual(verse2.ref, { name: 'Verse', repeats: [] });
  assert.deepEqual(s.items.at(-1).rows[0].bars, [['C'], ['G7'], ['C'], ['x']]);
});

test('Amazing Grace: multi-line named progression and references to it', () => {
  const s = song('Amazing Grace');
  assert.deepEqual(s.meta, { time: '3/4', tempo: '72', drawbars: '688600000' });
  assert.equal(s.progressions.length, 1);
  const [hymn] = s.progressions;
  assert.equal(hymn.name, 'Hymn');
  assert.equal(hymn.clue, 'three beats per bar');
  assert.equal(hymn.rows.length, 4);
  assert.deepEqual(hymn.rows[3].bars, [['Em'], ['D'], ['G'], ['G']]);
  assert.deepEqual(labels(s), ['Intro', 'Verse 1', 'Verse 2', 'Verse 3', 'End']);
  assert.deepEqual(s.items[1].ref, { name: 'Hymn', repeats: [] });
  assert.equal(s.items[1].clue, 'piano only');
  assert.deepEqual(s.items[3].ref, { name: 'Hymn', repeats: [2] });
});

test('Demo Blues: meta, drawbars, headings, multi-line repeat, notes', () => {
  const s = song('Demo Blues');
  assert.deepEqual(s.meta, {
    key: 'A', tempo: '96', time: '4/4', drawbars: '888000000', preset: 'Jazz organ, percussion 3rd',
  });
  assert.deepEqual(s.drawbars, [8, 8, 8, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(s.items[0], { type: 'heading', text: 'Organ version' });
  const verse = s.items.find((i) => i.label === 'Verse');
  assert.equal(verse.rows.length, 3);
  assert.equal(verse.rows[0].open, true);
  assert.equal(verse.rows[2].close, true);
  assert.deepEqual(verse.rows[2].repeats, [3]);
  const notes = s.items.filter((i) => i.type === 'note').map((i) => i.text);
  assert.deepEqual(notes, [
    'This line is a free note: anything the parser does not know shows as written.',
    'Reference: https://example.com/demo-blues',
  ]);
  assert.deepEqual(s.items.at(-1).rows[0].bars, [['E'], ['D'], ['A'], ['x']]);
});

test('parseRow keeps parentheses that are part of a bar', () => {
  const row = parseRow('E | E (DA) x4');
  assert.deepEqual(row.bars, [['E'], ['E', '(DA)']]);
  assert.equal(row.close, false);
  assert.deepEqual(row.repeats, [4]);
});

test('parseRow handles several repeat counts and edge pipes', () => {
  const row = parseRow('| AAGA | x4 x2');
  assert.deepEqual(row.bars, [['AAGA']]);
  assert.deepEqual(row.repeats, [4, 2]);
});

test('parseDrawbars rejects values outside 0-8', () => {
  assert.deepEqual(parseDrawbars('88 8000 000'), [8, 8, 8, 0, 0, 0, 0, 0, 0]);
  assert.equal(parseDrawbars('889000000'), null);
  assert.equal(parseDrawbars('12345'), null);
});

test('parseDocId accepts a Docs link or a bare ID', async () => {
  const { parseDocId } = await import('../js/google.js');
  const id = 'abcdefghijklmnopqrstuvwxyz_-0123';
  assert.equal(parseDocId(`https://docs.google.com/document/d/${id}/edit?tab=t.0`), id);
  assert.equal(parseDocId(id), id);
  assert.equal(parseDocId('https://example.com/'), null);
  assert.equal(parseDocId(''), null);
});

test('text before the first Heading 1 becomes a song named after the tab', () => {
  const para = (text, style = 'NORMAL_TEXT') => ({
    paragraph: { paragraphStyle: { namedStyleType: style }, elements: [{ textRun: { content: `${text}\n` } }] },
  });
  const tab = (title, content) => ({ tabProperties: { title }, documentTab: { body: { content } } });
  const result = docToSetlists({
    tabs: [
      tab('No heading', [para('Some song'), para('Intro: D | F')]),
      tab('Blank lead', [para(''), para('', 'HEADING_1'), para(''), para('Song', 'HEADING_1'), para('Intro: A')]),
    ],
  });
  assert.deepEqual(result.map((s) => s.songs.map((g) => g.title)), [['No heading'], ['Song']]);
  assert.equal(result[0].songs[0].items.length, 2);
});
