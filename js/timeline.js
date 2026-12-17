// Expands a parsed song into the bars in the order they are played.
// Row repeats, groups "( … ) xN" and references "Chorus: Verse x2" are unrolled.
//
// Each entry: { key, chords, ref }. `key` names the element to highlight, as
// written by render.js: "i.r.b" for bar b of row r of item i, "ref:i" for a
// reference row. For bars played through a reference, `ref` holds
// { bar, bars, pass, passes }: the bar within one pass and the pass number, from 1.

const MAX_DEPTH = 8;

export function songTimeline(song) {
  const out = [];
  song.items.forEach((item, i) => {
    if (item.type !== 'section') return;
    if (item.ref) {
      const once = resolve(song, item.ref.name, i, 0);
      const passes = item.ref.repeats[0] ?? 1;
      for (let pass = 1; pass <= passes; pass++) {
        once.forEach((chords, b) => {
          out.push({ key: `ref:${i}`, chords, ref: { bar: b + 1, bars: once.length, pass, passes } });
        });
      }
    }
    for (const { r, b, chords } of unrollRows(item.rows)) out.push({ key: `${i}.${r}.${b}`, chords, ref: null });
  });
  return out;
}

// Bars of the section or progression `name`, as chord lists. A section name
// means the last section with that name before item `before`.
function resolve(song, name, before, depth) {
  if (depth > MAX_DEPTH) return [];
  const lower = name.toLowerCase();
  for (let i = before - 1; i >= 0; i--) {
    const item = song.items[i];
    if (item.type !== 'section' || item.label.toLowerCase() !== lower) continue;
    const bars = [];
    if (item.ref) {
      const once = resolve(song, item.ref.name, i, depth + 1);
      for (let p = 0; p < (item.ref.repeats[0] ?? 1); p++) bars.push(...once);
    }
    bars.push(...unrollRows(item.rows).map((x) => x.chords));
    return bars;
  }
  const prog = song.progressions.find((p) => p.name.toLowerCase() === lower);
  return prog ? unrollRows(prog.rows).map((x) => x.chords) : [];
}

// Rows in playing order: a row with "xN" plays N times; a group from an
// opening "(" row to its closing ")" row plays as many times as the closing row says.
function unrollRows(rows) {
  const out = [];
  const emit = (r) => rows[r].bars.forEach((chords, b) => out.push({ r, b, chords }));
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    let end = r;
    if (row.open && !row.close) {
      while (end < rows.length - 1 && !rows[end].close) end++;
    }
    const times = rows[end].repeats[0] ?? 1;
    for (let t = 0; t < times; t++) {
      for (let k = r; k <= end; k++) {
        const inner = k < end ? (rows[k].repeats[0] ?? 1) : 1;
        for (let n = 0; n < inner; n++) emit(k);
      }
    }
    r = end;
  }
  return out;
}
