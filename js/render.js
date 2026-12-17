// Turns a parsed song into HTML.
// Bars and reference rows carry a data-bar key, as named in timeline.js.

const DRAWBAR_COLOURS = ['brown', 'brown', 'white', 'white', 'black', 'white', 'black', 'black', 'white'];
const BARS_PER_LINE = 4;

export function renderSong(song) {
  return `
    <header class="song-head">
      <h1>${esc(song.title)}</h1>
      ${renderMeta(song)}
      ${song.drawbars ? renderDrawbars(song.drawbars) : ''}
    </header>
    ${song.progressions.map(renderProgression).join('')}
    <div class="chart">${song.items.map((item, i) => renderItem(item, i)).join('')}</div>`;
}

function renderMeta({ meta }) {
  const parts = [];
  if (meta.key) parts.push(`<span class="chip">${esc(meta.key)}</span>`);
  if (meta.tempo) parts.push(`<span class="chip">♩ ${esc(meta.tempo)}</span>`);
  if (meta.time) parts.push(`<span class="chip">${esc(meta.time)}</span>`);
  if (meta.preset) parts.push(`<span class="chip">${esc(meta.preset)}</span>`);
  return parts.length ? `<div class="meta">${parts.join('')}</div>` : '';
}

function renderDrawbars(values) {
  const bars = values
    .map((v, i) => `<span class="db"><span class="stem db-${DRAWBAR_COLOURS[i]}" style="--v:${v}"></span>${v}</span>`)
    .join('');
  return `<div class="drawbars" title="Drawbars">${bars}</div>`;
}

function renderProgression(p) {
  return `
    <div class="progression">
      <div class="label">${esc(p.name)} =</div>
      <div class="body">${p.rows.map((row) => renderRow(row)).join('')}${clue(p.clue)}</div>
    </div>`;
}

function renderItem(item, i) {
  if (item.type === 'heading') return `<h2>${esc(item.text)}</h2>`;
  if (item.type === 'note') return `<p class="note">${linkify(item.text)}</p>`;
  const ref = item.ref
    ? `<div class="ref-row" data-bar="ref:${i}"><span class="ref">${esc(item.ref.name)}</span>${repeats(item.ref.repeats)}<span class="ref-now"></span></div>`
    : '';
  return `
    <section class="section${item.ref && !item.rows.length ? ' is-ref' : ''}">
      <div class="label">${esc(item.label)}</div>
      <div class="body">${ref}${item.rows.map((row, r) => renderRow(row, `${i}.${r}`)).join('')}${clue(item.clue)}</div>
    </section>`;
}

// Bars go in lines of 4, like a lead sheet. Repeats sit after the last bar.
// `key` is "item.row", for the bars' data-bar keys; progressions have none.
function renderRow(row, key) {
  const lines = [];
  for (let i = 0; i < row.bars.length; i += BARS_PER_LINE) lines.push(row.bars.slice(i, i + BARS_PER_LINE));
  return lines
    .map((bars, li) => {
      const last = li === lines.length - 1;
      const cells = bars
        .map((chords, bi) => {
          const cls = ['bar'];
          if (row.open && li === 0 && bi === 0) cls.push('open');
          if (row.close && last && bi === bars.length - 1) cls.push('close');
          const data = key ? ` data-bar="${key}.${li * BARS_PER_LINE + bi}"` : '';
          return `<span class="${cls.join(' ')}"${data}>${chords.map((c) => `<span class="chord">${esc(c)}</span>`).join('')}</span>`;
        })
        .join('');
      return `<div class="row">${cells}${last ? `<span class="end">${repeats(row.repeats)}</span>${clue(row.clue)}` : ''}</div>`;
    })
    .join('');
}

function repeats(list) {
  return list.length ? `<span class="badge">${list.map((n) => `x${n}`).join(' ')}</span>` : '';
}

function clue(text) {
  return text ? `<span class="clue">${esc(text)}</span>` : '';
}

function linkify(text) {
  return esc(text).replace(/https?:\/\/[^\s<]+/g, (url) => `<a href="${url}" target="_blank" rel="noopener">${url}</a>`);
}

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
