import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Beat, beatsPerBar, TICKS_PER_BEAT } from '../js/beat.js';

// Sends n clock ticks at the given tempo, from time t. Returns the next time.
function ticks(beat, n, bpm = 120, t = 0) {
  const step = 60000 / bpm / TICKS_PER_BEAT;
  for (let i = 0; i < n; i++) beat.clock(t + i * step);
  return t + n * step;
}

test('button mode: a tap sets the downbeat, then clock moves the beat', () => {
  const beat = new Beat();
  ticks(beat, 30);
  assert.equal(beat.beat, -1);
  beat.tap();
  assert.equal(beat.beat, 0);
  ticks(beat, TICKS_PER_BEAT);
  assert.equal(beat.beat, 1);
});

test('the position wraps after 4 bars', () => {
  const beat = new Beat({ beatsPerBar: 3 });
  beat.tap();
  assert.equal(beat.cells, 12);
  ticks(beat, 12 * TICKS_PER_BEAT - 1);
  assert.equal(beat.beat, 11);
  ticks(beat, 1);
  assert.equal(beat.beat, 0);
});

test('bars and beats are counted from the downbeat', () => {
  const beat = new Beat({ beatsPerBar: 3 });
  assert.equal(beat.bar, -1);
  beat.tap();
  ticks(beat, 13 * TICKS_PER_BEAT + 2);
  assert.equal(beat.bar, 4);
  assert.equal(beat.beatInBar, 1);
  assert.equal(beat.beat, 1);
  assert.equal(beat.lateInBar, false);
  ticks(beat, TICKS_PER_BEAT);
  assert.equal(beat.lateInBar, true);
});

test('clock reports a change only on a new beat', () => {
  const beat = new Beat();
  beat.tap();
  const changes = [];
  for (let i = 0; i < 2 * TICKS_PER_BEAT; i++) if (beat.clock(i * 20)) changes.push(i);
  assert.deepEqual(changes, [TICKS_PER_BEAT - 1, 2 * TICKS_PER_BEAT - 1]);
});

test('first-note mode: a tap arms, the next note sets the downbeat', () => {
  const beat = new Beat({ mode: 'first-note' });
  assert.equal(beat.armed, true);
  assert.equal(beat.noteOn(), true);
  assert.equal(beat.beat, 0);
  assert.equal(beat.armed, false);
  ticks(beat, TICKS_PER_BEAT);
  assert.equal(beat.noteOn(), false);
  assert.equal(beat.beat, 1);
  beat.tap();
  assert.equal(beat.beat, -1);
  assert.equal(beat.armed, true);
});

test('toggleMode switches modes and clears the position', () => {
  const beat = new Beat();
  beat.tap();
  beat.toggleMode();
  assert.equal(beat.mode, 'first-note');
  assert.equal(beat.beat, -1);
  assert.equal(beat.armed, true);
  beat.toggleMode();
  assert.equal(beat.mode, 'button');
  assert.equal(beat.armed, false);
});

test('Start sets the downbeat, Stop clears it', () => {
  const beat = new Beat();
  beat.start();
  assert.equal(beat.beat, 0);
  beat.stop();
  assert.equal(beat.beat, -1);
});

test('tempo is measured from the clock', () => {
  const beat = new Beat();
  assert.equal(beat.bpm, null);
  const t = ticks(beat, 100, 112);
  assert.equal(beat.bpm, 112);
  assert.equal(beat.hasClock(t), true);
  assert.equal(beat.hasClock(t + 1000), false);
  // After a pause, the tempo restarts from the new ticks only.
  ticks(beat, 100, 90, t + 5000);
  assert.equal(beat.bpm, 90);
});

test('beatsPerBar reads the song time signature', () => {
  assert.equal(beatsPerBar('3/4'), 3);
  assert.equal(beatsPerBar('6/8'), 6);
  assert.equal(beatsPerBar(undefined), 4);
  assert.equal(beatsPerBar('free'), 4);
});
