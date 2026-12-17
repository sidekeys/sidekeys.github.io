// The beat bar: a strip of beat cells driven by MIDI clock, with the measured tempo.
// Tap it to set the downbeat (or to arm, in first-note mode). Hold it 1 s to switch modes.
// The Space key acts as the bar, for Bluetooth pedals: press it, or hold it 1 s.
//
// The chart follows: the current chord is highlighted, bar by bar from the downbeat.
// Click a bar to start from it: now in tap mode, at the next note in note mode.

import { Beat, beatsPerBar } from './beat.js';
import { songTimeline } from './timeline.js';
import { connectMidi } from './midi.js';
import * as store from './store.js';

const LONG_PRESS_MS = 1000;
const MODE_LABELS = { button: 'tap', 'first-note': 'note' };

const bar = document.getElementById('beatbar');
const cellsEl = bar.querySelector('.cells');
const modeEl = bar.querySelector('.mode');
const tempoEl = bar.querySelector('.tempo');
const view = document.getElementById('view');
const beat = new Beat({ mode: store.getMidi().mode });
let songTempo = null;
let connected = false;
let timeline = [];
let chartStart = 0; // timeline index of the bar played at the downbeat
let shown = null; // element highlighted last

// Starts listening to MIDI. Resolves with the names of the inputs.
export function enableMidi(onInputs) {
  if (connected) return Promise.resolve();
  return connectMidi({
    clock: (t) => beat.clock(t) && draw(),
    start: () => {
      chartStart = 0;
      beat.start();
      draw();
    },
    stop: () => {
      chartStart = 0;
      beat.stop();
      draw();
    },
    noteOn: () => beat.noteOn() && draw(),
    inputs: onInputs,
  }).then(() => {
    connected = true;
    setInterval(update, 250);
  });
}

// Follows the song's time signature, tempo and bars. Call after the song is rendered.
export function setSong(song) {
  songTempo = Number(song?.meta.tempo) || null;
  beat.setBeatsPerBar(beatsPerBar(song?.meta.time));
  beat.reset();
  timeline = song ? songTimeline(song) : [];
  chartStart = 0;
  shown = null;
  draw();
}

function update() {
  bar.hidden = !beat.hasClock(performance.now());
  const bpm = beat.bpm;
  const off = bpm && songTempo && Math.abs(bpm - songTempo) > 1;
  tempoEl.textContent = bpm ? `♩ ${bpm}${off ? ` ≠ ${songTempo}` : ''}` : '';
  tempoEl.classList.toggle('off', Boolean(off));
}

function draw() {
  drawCells();
  drawChart();
}

function drawCells() {
  if (cellsEl.children.length !== beat.cells) {
    cellsEl.innerHTML = Array.from({ length: beat.cells }, (_, i) => {
      const down = i % beat.beatsPerBar === 0;
      return `<span class="cell${down ? ' down' : ''}${down && i ? ' bar-start' : ''}"></span>`;
    }).join('');
  }
  const now = beat.beat;
  [...cellsEl.children].forEach((cell, i) => {
    cell.classList.toggle('now', i === now);
    cell.classList.toggle('armed', i === 0 && now < 0 && beat.armed);
  });
  modeEl.textContent = MODE_LABELS[beat.mode];
}

function drawChart() {
  for (const el of view.querySelectorAll('.now-bar, .cue, .chord.now')) el.classList.remove('now-bar', 'cue', 'now');
  for (const el of view.querySelectorAll('.ref-now')) el.textContent = '';
  if (beat.bar < 0) {
    if (beat.armed) barElement(chartStart)?.classList.add('cue');
    return;
  }
  const index = chartStart + beat.bar;
  const entry = timeline[index];
  const el = barElement(index);
  if (!entry || !el) return;
  el.classList.add('now-bar');
  const chord = Math.floor((beat.beatInBar * entry.chords.length) / beat.beatsPerBar);
  if (entry.ref) {
    const { bar: b, bars, pass, passes } = entry.ref;
    const chords = entry.chords.map((c, i) => (i === chord ? `<b>${esc(c)}</b>` : esc(c))).join(' ');
    el.querySelector('.ref-now').innerHTML = `${chords} · ${b}/${bars}${passes > 1 ? ` · pass ${pass}/${passes}` : ''}`;
  } else {
    el.children[chord]?.classList.add('now');
  }
  if (el !== shown) keepInView(el);
  shown = el;
}

// Keeps the highlighted line a quarter down the chart, so the next lines show.
function keepInView(el) {
  const box = view.getBoundingClientRect();
  const top = el.getBoundingClientRect().top - box.top;
  if (top < box.height * 0.1 || top > box.height * 0.5) {
    view.scrollBy({ top: top - box.height * 0.25, behavior: 'smooth' });
  }
}

function barElement(index) {
  const key = timeline[index]?.key;
  return key ? view.querySelector(`[data-bar="${key}"]`) : null;
}

// The current timeline index, or where the next downbeat will start.
function currentIndex() {
  return chartStart + Math.max(beat.bar, 0);
}

// A click on a bar: start from it. A bar played several times starts at the
// time nearest to the current position; a reference starts at its first bar.
view.addEventListener('click', (event) => {
  const el = event.target.closest('[data-bar]');
  if (!el) return;
  const key = el.dataset.bar;
  const now = currentIndex();
  let best = -1;
  timeline.forEach((entry, i) => {
    if (entry.key !== key) return;
    if (key.startsWith('ref:') && timeline[i - 1]?.key === key) return;
    if (best < 0 || Math.abs(i - now) < Math.abs(best - now)) best = i;
  });
  if (best < 0) return;
  chartStart = best;
  beat.tap();
  draw();
});

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

let pressTimer = null;

// Acts on press, not release: the timing of the tap matters.
// Holding for 1 s switches modes.
// In tap mode, a tap during a bar's first half restarts that bar, during its
// second half the next one. In note mode, a tap arms the start of the song.
function press() {
  if (beat.mode === 'first-note') chartStart = 0;
  else if (beat.bar >= 0) chartStart += beat.bar + (beat.lateInBar ? 1 : 0);
  beat.tap();
  draw();
  clearTimeout(pressTimer);
  pressTimer = setTimeout(() => {
    chartStart = 0;
    beat.toggleMode();
    store.saveMidi({ ...store.getMidi(), mode: beat.mode });
    draw();
  }, LONG_PRESS_MS);
}

function release() {
  clearTimeout(pressTimer);
}

bar.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  press();
});

for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
  bar.addEventListener(type, release);
}

const isSpace = (event) => event.code === 'Space' && connected && !document.querySelector('dialog[open]');

document.addEventListener('keydown', (event) => {
  if (!isSpace(event)) return;
  event.preventDefault();
  if (!event.repeat) press();
});

document.addEventListener('keyup', (event) => {
  if (isSpace(event)) release();
});

draw();
