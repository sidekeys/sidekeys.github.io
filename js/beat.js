// Beat and bar position from MIDI clock, ported from the former ESP32 firmware.
// Pure logic, no browser APIs: the caller passes times in milliseconds.
//
// The downbeat (bar 1, beat 1) is set in one of two modes:
//   button:     tap the beat bar on a downbeat.
//   first-note: tap to arm; the next note played is the downbeat.
// MIDI Start and Continue also set the downbeat. Stop resets the position.

export const TICKS_PER_BEAT = 24;
export const BARS = 4;
const TEMPO_TICKS = 2 * TICKS_PER_BEAT; // ticks averaged for the tempo
const CLOCK_TIMEOUT_MS = 500;

export class Beat {
  constructor({ mode = 'button', beatsPerBar = 4 } = {}) {
    this.mode = mode;
    this.beatsPerBar = beatsPerBar;
    this.pos = -1; // ticks since the downbeat, -1 = no downbeat yet
    this.armed = mode === 'first-note';
    this.tickTimes = [];
  }

  get cells() {
    return this.beatsPerBar * BARS;
  }

  get ticksPerBar() {
    return this.beatsPerBar * TICKS_PER_BEAT;
  }

  // Index of the current beat cell, or -1.
  get beat() {
    return this.pos < 0 ? -1 : Math.floor(this.pos / TICKS_PER_BEAT) % this.cells;
  }

  // Bars since the downbeat, from 0, or -1.
  get bar() {
    return this.pos < 0 ? -1 : Math.floor(this.pos / this.ticksPerBar);
  }

  // Beat within the current bar, from 0, or -1.
  get beatInBar() {
    return this.pos < 0 ? -1 : Math.floor(this.pos / TICKS_PER_BEAT) % this.beatsPerBar;
  }

  // True in the second half of the current bar.
  get lateInBar() {
    return this.pos >= 0 && (this.pos % this.ticksPerBar) * 2 >= this.ticksPerBar;
  }

  // Tempo in beats per minute, measured from the last ticks, or null.
  get bpm() {
    const t = this.tickTimes;
    if (t.length < TEMPO_TICKS + 1) return null;
    const msPerTick = (t[t.length - 1] - t[0]) / (t.length - 1);
    return Math.round(60000 / (msPerTick * TICKS_PER_BEAT));
  }

  // True while clock ticks arrive.
  hasClock(now) {
    const last = this.tickTimes[this.tickTimes.length - 1];
    return last !== undefined && now - last < CLOCK_TIMEOUT_MS;
  }

  // Each handler returns true when the display must change.

  clock(now) {
    if (!this.hasClock(now)) this.tickTimes = [];
    this.tickTimes.push(now);
    if (this.tickTimes.length > TEMPO_TICKS + 1) this.tickTimes.shift();
    if (this.pos < 0) return false;
    this.pos++;
    return this.pos % TICKS_PER_BEAT === 0;
  }

  noteOn() {
    if (!this.armed) return false;
    this.downbeat();
    return true;
  }

  start() {
    this.downbeat();
    return true;
  }

  stop() {
    this.reset();
    return true;
  }

  // Clears the position, as for a new song.
  reset() {
    this.pos = -1;
    this.armed = this.mode === 'first-note';
  }

  // A tap on the beat bar.
  tap() {
    if (this.mode === 'button') {
      this.downbeat();
    } else {
      this.pos = -1;
      this.armed = true;
    }
    return true;
  }

  toggleMode() {
    this.mode = this.mode === 'button' ? 'first-note' : 'button';
    this.reset();
    return true;
  }

  setBeatsPerBar(n) {
    if (n === this.beatsPerBar) return false;
    this.beatsPerBar = n;
    this.reset();
    return true;
  }

  downbeat() {
    this.pos = 0;
    this.armed = false;
  }
}

// Beats per bar from a song's `time:` value, such as "3/4". Defaults to 4.
export function beatsPerBar(time) {
  const n = Number(String(time ?? '').split('/')[0]);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : 4;
}
